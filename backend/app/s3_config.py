import os
import boto3
from dotenv import load_dotenv

load_dotenv()

AWS_PROFILE = os.getenv("AWS_PROFILE")
AWS_REGION = os.getenv("AWS_REGION", "ap-south-1")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME")

# Use a named AWS profile only when one is configured.
# GitHub Actions can use its default credential chain.
session_config = {
    "region_name": AWS_REGION
}

if AWS_PROFILE:
    session_config["profile_name"] = AWS_PROFILE

session = boto3.Session(**session_config)

s3_client = session.client("s3")
