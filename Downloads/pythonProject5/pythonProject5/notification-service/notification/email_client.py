import boto3
from botocore.exceptions import ClientError

def send_email(recipient, subject, content):
    ses_client = boto3.client('ses', region_name='us-east-1')
    try:
        response = ses_client.send_email(
            Source='your-email@example.com',
            Destination={'ToAddresses': [recipient]},
            Message={
                'Subject': {'Data': subject},
                'Body': {'Text': {'Data': content}}
            }
        )
        print(f"Email sent to {recipient}. Message ID: {response['MessageId']}")
    except ClientError as e:
        print(f"Error sending email: {e}")
        raise
