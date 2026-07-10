import pika
import json

def send_message(message):
    connection = pika.BlockingConnection(pika.ConnectionParameters(host='rabbitmq'))
    channel = connection.channel()
    channel.queue_declare(queue='notification-queue', durable=True)

    channel.basic_publish(
        exchange='',
        routing_key='notification-queue',
        body=json.dumps(message),
        properties=pika.BasicProperties(
            delivery_mode=2  # Make message persistent
        )
    )
    print(f"Message sent: {message}")
    connection.close()
