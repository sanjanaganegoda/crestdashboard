from notification.mq_listener import callback
import pytest

def test_callback(mocker):
    mock_send_email = mocker.patch("notification.email_client.send_email")
    mock_channel = mocker.Mock()

    message = {
        "recipient": "test@example.com",
        "subject": "Test Subject",
        "content": "Test Content"
    }
    body = json.dumps(message)

    callback(mock_channel, None, None, body)

    mock_send_email.assert_called_once_with(
        "test@example.com", "Test Subject", "Test Content"
    )
    mock_channel.basic_ack.assert_called_once()
