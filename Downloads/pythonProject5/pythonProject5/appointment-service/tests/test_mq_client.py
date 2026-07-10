from appointment.mq_client import send_message
import pytest
import pika

def test_send_message(mocker):
    mock_connection = mocker.patch("pika.BlockingConnection")
    mock_channel = mock_connection.return_value.channel.return_value

    test_message = {
        "recipient": "test@example.com",
        "subject": "Test Subject",
        "content": "Test Content"
    }

    send_message(test_message)

    mock_channel.queue_declare.assert_called_once_with(queue='notification-queue', durable=True)
    mock_channel.basic_publish.assert_called_once_with(
        exchange='',
        routing_key='notification-queue',
        body=json.dumps(test_message),
        properties=pika.BasicProperties(delivery_mode=2)
    )
