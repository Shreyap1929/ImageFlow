from app.s3_config import s3_client, S3_BUCKET_NAME

file_path = "test_image.txt"
s3_key = "test/test_image.txt"

with open(file_path, "w") as file:
    file.write("ImageFlow S3 upload test successful!")

try:
    s3_client.upload_file(
        file_path,
        S3_BUCKET_NAME,
        s3_key
    )

    print("File uploaded successfully!")
    print(f"S3 Bucket: {S3_BUCKET_NAME}")
    print(f"S3 Object Key: {s3_key}")

except Exception as error:
    print("Upload failed!")
    print(error)
