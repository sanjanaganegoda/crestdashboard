from notification.email_client import send_email
import pytest
from botocore.exceptions import ClientError

def test_send_email_success(mocker):
    mock_ses = mocker.patch("boto3.client")
    mock_ses().send_email.return_value = {"MessageId": "12345"}

    send_email("test@example.com", "Test Subject", "Test Content")
    mock_ses().send_email.assert_called_once_with(
        Source='your-email@example.com',
        Destination={'ToAddresses': ["test@example.com"]},
        Message={
            'Subject': {'Data': "Test Subject"},
            'Body': {'Text': {'Data': "Test Content"}}
        }
    )

def test_send_email_failure(mocker):
    mock_ses = mocker.patch("boto3.client")
    mock_ses().send_email.side_effect = ClientError(
        error_response={"Error": {"Code": "MessageRejected", "Message": "Email rejected"}},
        operation_name="SendEmail"
    )

    with pytest.raises(ClientError):
        send_email("invalid@example.com", "Test Subject", "Test Content")
