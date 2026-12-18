from app import db


class Image(db.Model):
    __tablename__ = "images"

    id = db.Column(db.String(32), primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255))
    processed_filename = db.Column(db.String(255))

    status = db.Column(db.String(30), nullable=False)

    original_size = db.Column(db.BigInteger)
    processed_size = db.Column(db.BigInteger)
    size_reduction = db.Column(db.Float)

    original_width = db.Column(db.Integer)
    original_height = db.Column(db.Integer)

    processed_width = db.Column(db.Integer)
    processed_height = db.Column(db.Integer)

    original_format = db.Column(db.String(20))
    processed_format = db.Column(db.String(20))

    processing_time = db.Column(db.Float)

    original_url = db.Column(db.String(500))
    processed_url = db.Column(db.String(500))

    # AWS S3 object keys
    original_s3_key = db.Column(db.String(500))
    processed_s3_key = db.Column(db.String(500))