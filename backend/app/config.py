import os
from urllib.parse import quote_plus

import boto3
from dotenv import load_dotenv

load_dotenv()


def get_database_password():
    parameter_name = os.getenv("SSM_DB_PASSWORD_PARAMETER")

    if parameter_name and os.getenv("TESTING") != "true":
        region = os.getenv("AWS_REGION", "ap-south-1")

        ssm = boto3.client("ssm", region_name=region)

        response = ssm.get_parameter(
            Name=parameter_name,
            WithDecryption=True
        )

        return response["Parameter"]["Value"]

    return os.getenv("DB_PASSWORD", "")


class Config:
    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = os.getenv("DB_PORT", "3306")
    DB_NAME = os.getenv("DB_NAME", "imageflow_db")
    DB_USER = os.getenv("DB_USER", "imageflow_user")
    DB_PASSWORD = get_database_password()

    SQLALCHEMY_DATABASE_URI = (
        f"mysql+pymysql://{DB_USER}:"
        f"{quote_plus(DB_PASSWORD)}@{DB_HOST}:"
        f"{DB_PORT}/{DB_NAME}"
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False
