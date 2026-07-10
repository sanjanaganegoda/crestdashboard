import boto3

def get_redshift_credentials():
    secret_name = "redshift-credentials"
    region_name = "us-east-1"
    client = boto3.client("secretsmanager", region_name=region_name)
    response = client.get_secret_value(SecretId=secret_name)
    return eval(response["SecretString"])

def validate_patient_data(data):
    required_fields = {"id", "name", "age", "gender"}
    return required_fields.issubset(data.keys())
