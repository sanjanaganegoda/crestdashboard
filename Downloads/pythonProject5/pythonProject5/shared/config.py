import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # RabbitMQ
    RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "localhost")
    RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", 5672))

    # Redshift
    REDSHIFT_HOST = os.getenv("REDSHIFT_HOST", "redshift-cluster.us-east-1.amazonaws.com")
    REDSHIFT_PORT = int(os.getenv("REDSHIFT_PORT", 5439))
    REDSHIFT_DB = os.getenv("REDSHIFT_DB", "database")  # Replace "database" with your Redshift DB name if available.
    REDSHIFT_USER = os.getenv("REDSHIFT_USER", "admin")
    REDSHIFT_PASSWORD = os.getenv("REDSHIFT_PASSWORD", "SanjanaCloud29")

    # S3 Bucket
    AWS_S3_BUCKET = os.getenv("AWS_S3_BUCKET", "iit-cc-971229")
    AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
