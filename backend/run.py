
import os
import uuid
import time
import mimetypes

from flask import Flask, jsonify, request, send_from_directory, redirect
from flask_cors import CORS
from werkzeug.utils import secure_filename
from PIL import Image as PILImage, ImageOps

from app import db
from app.config import Config
from app.models import Image as ImageRecord
from app.s3_config import s3_client, S3_BUCKET_NAME


# --------------------------------------------------
# 1. FLASK APPLICATION CONFIGURATION
# --------------------------------------------------

app = Flask(__name__)
app.config.from_object(Config)

CORS(app)
db.init_app(app)


# --------------------------------------------------
# 2. IMAGE STORAGE CONFIGURATION
# --------------------------------------------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
PROCESSED_FOLDER = os.path.join(BASE_DIR, "processed")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(PROCESSED_FOLDER, exist_ok=True)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["PROCESSED_FOLDER"] = PROCESSED_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}

PRESIGNED_URL_EXPIRY = 3600


# --------------------------------------------------
# 3. DATABASE INITIALIZATION
# --------------------------------------------------

with app.app_context():
    db.create_all()


# --------------------------------------------------
# 4. HELPER FUNCTIONS
# --------------------------------------------------

def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


def image_to_dict(image):
    """Convert a database image record into the API response format."""

    return {
        "id": image.id,
        "filename": image.filename,
        "original_filename": image.original_filename,
        "processed_filename": image.processed_filename,
        "status": image.status,
        "original_size": image.original_size,
        "processed_size": image.processed_size,
        "size_reduction": image.size_reduction,
        "original_dimensions": {
            "width": image.original_width,
            "height": image.original_height
        },
        "processed_dimensions": {
            "width": image.processed_width,
            "height": image.processed_height
        },
        "original_format": image.original_format,
        "processed_format": image.processed_format,
        "processing_time": image.processing_time,
        "original_url": image.original_url,
        "processed_url": image.processed_url,
        "original_s3_key": image.original_s3_key,
        "processed_s3_key": image.processed_s3_key
    }


def generate_s3_url(s3_key):
    """Generate a temporary download URL for a private S3 object."""

    if not s3_key:
        return None

    return s3_client.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": S3_BUCKET_NAME,
            "Key": s3_key
        },
        ExpiresIn=PRESIGNED_URL_EXPIRY
    )


def upload_to_s3(file_path, s3_key, content_type):
    """Upload a local file to the private S3 bucket."""

    s3_client.upload_file(
        file_path,
        S3_BUCKET_NAME,
        s3_key,
        ExtraArgs={
            "ContentType": content_type
        }
    )


# --------------------------------------------------
# 5. HOME API
# --------------------------------------------------

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to ImageFlow API",
        "status": "running",
        "mode": "development"
    })


# --------------------------------------------------
# 6. HEALTH API
# --------------------------------------------------

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "application": "ImageFlow",
        "backend": "online",
        "storage": "AWS S3",
        "status": "healthy"
    })


# --------------------------------------------------
# 7. IMAGE UPLOAD AND PROCESSING API
# --------------------------------------------------

@app.route("/images/upload", methods=["POST"])
def upload_image():

    if "file" not in request.files:
        return jsonify({
            "error": "No image file provided"
        }), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({
            "error": "No file selected"
        }), 400

    filename = secure_filename(file.filename)

    if not allowed_file(filename):
        return jsonify({
            "error": "Only JPG, JPEG and PNG files are allowed"
        }), 400

    unique_id = uuid.uuid4().hex

    original_filename = f"{unique_id}_{filename}"
    processed_filename = f"{unique_id}_optimized.jpg"

    original_path = os.path.join(
        app.config["UPLOAD_FOLDER"],
        original_filename
    )

    processed_path = os.path.join(
        app.config["PROCESSED_FOLDER"],
        processed_filename
    )

    # S3 object keys
    original_s3_key = f"original/{unique_id}/{original_filename}"
    processed_s3_key = f"processed/{unique_id}/{processed_filename}"

    original_uploaded = False
    processed_uploaded = False

    try:

        # ------------------------------------------
        # A. SAVE ORIGINAL IMAGE LOCALLY
        # ------------------------------------------

        file.save(original_path)

        start_time = time.time()

        original_size = os.path.getsize(original_path)

        # ------------------------------------------
        # B. VALIDATE AND PROCESS IMAGE
        # ------------------------------------------

        with PILImage.open(original_path) as image:

            original_format = image.format

            image = ImageOps.exif_transpose(image)
            image.load()

            original_width, original_height = image.size

            image.thumbnail(
                (1920, 1920),
                PILImage.Resampling.LANCZOS
            )

            if image.mode != "RGB":
                image = image.convert("RGB")

            image.save(
                processed_path,
                format="JPEG",
                quality=80,
                optimize=True
            )

            processed_width, processed_height = image.size

        # ------------------------------------------
        # C. GET PROCESSED IMAGE INFORMATION
        # ------------------------------------------

        processed_size = os.path.getsize(processed_path)

        processing_time = round(time.time() - start_time, 3)

        if original_size > 0:
            size_reduction = round(
                ((original_size - processed_size) / original_size) * 100,
                2
            )
        else:
            size_reduction = 0

        # ------------------------------------------
        # D. UPLOAD ORIGINAL IMAGE TO S3
        # ------------------------------------------

        original_content_type = (
            mimetypes.guess_type(original_filename)[0]
            or "application/octet-stream"
        )

        upload_to_s3(
            original_path,
            original_s3_key,
            original_content_type
        )

        original_uploaded = True

        app.logger.info(
            "Original image uploaded to S3: %s",
            original_s3_key
        )

        # ------------------------------------------
        # E. UPLOAD PROCESSED IMAGE TO S3
        # ------------------------------------------

        upload_to_s3(
            processed_path,
            processed_s3_key,
            "image/jpeg"
        )

        processed_uploaded = True

        app.logger.info(
            "Processed image uploaded to S3: %s",
            processed_s3_key
        )

        # ------------------------------------------
        # F. CREATE MYSQL DATABASE RECORD
        # ------------------------------------------

        image_record = ImageRecord(
            id=unique_id,
            filename=filename,
            original_filename=original_filename,
            processed_filename=processed_filename,

            status="processed",

            original_size=original_size,
            processed_size=processed_size,
            size_reduction=size_reduction,

            original_width=original_width,
            original_height=original_height,

            processed_width=processed_width,
            processed_height=processed_height,

            original_format=original_format,
            processed_format="JPEG",

            processing_time=processing_time,

            original_url=f"/uploads/{original_filename}",
            processed_url=f"/processed/{processed_filename}",

            original_s3_key=original_s3_key,
            processed_s3_key=processed_s3_key
        )

        db.session.add(image_record)
        db.session.commit()

        record = image_to_dict(image_record)

        return jsonify({
            "message": "Image processed and uploaded to S3 successfully",
            "storage": "AWS S3",
            "image": record
        }), 201

    except Exception as error:

        app.logger.exception(
            "Image upload or processing failed"
        )

        db.session.rollback()

        # ------------------------------------------
        # G. CLEAN UP INCOMPLETE S3 UPLOADS
        # ------------------------------------------

        if original_uploaded:
            try:
                s3_client.delete_object(
                    Bucket=S3_BUCKET_NAME,
                    Key=original_s3_key
                )
            except Exception:
                app.logger.exception(
                    "Failed to clean up original S3 object"
                )

        if processed_uploaded:
            try:
                s3_client.delete_object(
                    Bucket=S3_BUCKET_NAME,
                    Key=processed_s3_key
                )
            except Exception:
                app.logger.exception(
                    "Failed to clean up processed S3 object"
                )

        # ------------------------------------------
        # H. CLEAN UP LOCAL PROCESSED FILE
        # ------------------------------------------

        if os.path.exists(processed_path):
            os.remove(processed_path)

        # ------------------------------------------
        # I. SAVE FAILED STATUS IN MYSQL
        # ------------------------------------------

        try:

            failed_record = ImageRecord(
                id=unique_id,
                filename=filename,
                original_filename=original_filename,
                processed_filename=processed_filename,
                status="failed"
            )

            db.session.add(failed_record)
            db.session.commit()

        except Exception:

            app.logger.exception(
                "Could not save failed image record"
            )

            db.session.rollback()

        return jsonify({
            "message": "Image upload or processing failed",
            "image": {
                "id": unique_id,
                "filename": filename,
                "status": "failed"
            },
            "error": str(error)
        }), 500


# --------------------------------------------------
# 8. GET ALL IMAGES API
# --------------------------------------------------

@app.route("/images", methods=["GET"])
def get_images():

    images = ImageRecord.query.order_by(
        ImageRecord.id.desc()
    ).all()

    image_list = [
        image_to_dict(image)
        for image in images
    ]

    return jsonify({
        "images": image_list,
        "total": len(image_list)
    }), 200


# --------------------------------------------------
# 9. GET IMAGE DETAILS API
# --------------------------------------------------

@app.route("/images/<image_id>", methods=["GET"])
def get_image_details(image_id):

    image = db.session.get(ImageRecord, image_id)

    if not image:
        return jsonify({
            "error": "Image not found"
        }), 404

    return jsonify({
        "image": image_to_dict(image)
    }), 200


# --------------------------------------------------
# 10. SERVE ORIGINAL IMAGES
# --------------------------------------------------

@app.route("/uploads/<filename>", methods=["GET"])
def serve_image(filename):

    image = ImageRecord.query.filter_by(
        original_filename=filename
    ).first()

    # Retrieve from private S3 bucket
    if image and image.original_s3_key:

        url = generate_s3_url(image.original_s3_key)
        return redirect(url)

    # Fallback for older locally stored images
    return send_from_directory(
        app.config["UPLOAD_FOLDER"],
        filename
    )


# --------------------------------------------------
# 11. SERVE PROCESSED IMAGES
# --------------------------------------------------

@app.route("/processed/<filename>", methods=["GET"])
def serve_processed_image(filename):

    image = ImageRecord.query.filter_by(
        processed_filename=filename
    ).first()

    # Retrieve from private S3 bucket
    if image and image.processed_s3_key:

        url = generate_s3_url(image.processed_s3_key)
        return redirect(url)

    # Fallback for older locally stored images
    return send_from_directory(
        app.config["PROCESSED_FOLDER"],
        filename
    )


# --------------------------------------------------
# 12. RUN FLASK SERVER
# --------------------------------------------------

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
