from app.s3_config import s3_client, S3_BUCKET_NAME

try:
    response = s3_client.head_bucket(Bucket=S3_BUCKET_NAME)

    print("S3 connection successful!")
    print(f"Bucket: {S3_BUCKET_NAME}")
    print("ImageFlow can communicate with AWS S3.")

except Exception as error:
    print("S3 connection failed!")
    print(error)