import pika
import json
from email_client import send_email

def callback(ch, method, properties, body):
    print(f"Received message: {body}")
    try:
        message = json.loads(body)
        recipient = message["recipient"]
        subject = message["subject"]
        content = message["content"]
        send_email(recipient, subject, content)
        ch.basic_ack(delivery_tag=method.delivery_tag)
        print("Message processed successfully.")
    except Exception as e:
        print(f"Error processing message: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag)

def start_mq_listener():
    connection = pika.BlockingConnection(pika.ConnectionParameters(host='rabbitmq'))
    channel = connection.channel()
    channel.queue_declare(queue='notification-queue', durable=True)

    print("Waiting for messages...")
    channel.basic_consume(queue='notification-queue', on_message_callback=callback)
    channel.start_consuming()
