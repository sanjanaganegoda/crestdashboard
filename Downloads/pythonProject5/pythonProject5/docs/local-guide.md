Local Run Guide

This guide explains how to run your microservices, RabbitMQ, and monitoring tools locally using Docker, Docker Compose, and pytest for testing.

Step 1: Install Required Tools

Install Docker:
Download and install Docker Desktop for Windows.
Install Python:
Download and install Python 3.9+.
Add Python to your PATH during installation.
Install Required Python Packages:
Use pip to install pytest and other dependencies:
pip install pytest requests pika
Install Docker Compose:
Docker Desktop includes Docker Compose. Verify installation:
docker-compose --version
Step 2: Set Up RabbitMQ Locally

Run RabbitMQ Using Docker
Start RabbitMQ with the following command:

docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:management
Access the RabbitMQ management UI at http://localhost:15672.
Default credentials:
Username: guest
Password: guest
Step 3: Run Microservices Locally

Step 3.1: Set Up Environment Variables
Create an .env file for each service with the following content:

RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
Step 3.2: Run Each Service
Use Python to run your microservices:

Patient Service:
cd path\to\patient-service
python patient/main.py
Appointment Service:
cd path\to\appointment-service
python appointment/main.py
Notification Service:
cd path\to\notification-service
python notification/main.py
Aggregator Service:
cd path\to\aggregator-service
python aggregator/main.py
Each service will be accessible at http://localhost:<port> as defined in the code.

Step 4: Test Locally

Step 4.1: Use curl or Postman
Test APIs using curl or Postman.
Example using curl:
curl -X POST http://localhost:5000/patients -H "Content-Type: application/json" -d "{\"id\": 1, \"name\": \"John Doe\", \"age\": 30, \"gender\": \"Male\"}"
Step 4.2: Run Unit Tests
Navigate to each service directory and run tests:

cd path\to\<service-name>
pytest tests/
Step 5: Run All Services Using Docker Compose

Step 5.1: Create docker-compose.yml
Create a docker-compose.yml file in your project root:

version: '3.8'

services:
rabbitmq:
image: rabbitmq:management
ports:
- "5672:5672"
- "15672:15672"
environment:
RABBITMQ_DEFAULT_USER: guest
RABBITMQ_DEFAULT_PASS: guest

patient-service:
build:
context: ./patient-service
ports:
- "5000:5000"
environment:
RABBITMQ_HOST: rabbitmq
RABBITMQ_PORT: 5672

appointment-service:
build:
context: ./appointment-service
ports:
- "5001:5001"
environment:
RABBITMQ_HOST: rabbitmq
RABBITMQ_PORT: 5672

notification-service:
build:
context: ./notification-service
ports:
- "5002:5002"
environment:
RABBITMQ_HOST: rabbitmq
RABBITMQ_PORT: 5672

aggregator-service:
build:
context: ./aggregator-service
ports:
- "5003:5003"
environment:
RABBITMQ_HOST: rabbitmq
RABBITMQ_PORT: 5672
Step 5.2: Build and Start Services
Navigate to the directory containing docker-compose.yml.
Run the following command:
docker-compose up --build
Step 5.3: Verify Services
Open the RabbitMQ management UI: http://localhost:15672.
Test APIs using Postman or curl.
Step 6: Add Monitoring Tools

Step 6.1: Run Prometheus
Create a Prometheus configuration file (prometheus.yml):
global:
scrape_interval: 15s

scrape_configs:
- job_name: 'microservices'
  static_configs:
    - targets:
        - localhost:5000
        - localhost:5001
        - localhost:5002
        - localhost:5003
          Start Prometheus with Docker:
          docker run -d -p 9090:9090 -v %cd%/prometheus.yml:/etc/prometheus/prometheus.yml prom/prometheus
          Access Prometheus at http://localhost:9090.
          Step 6.2: Run Grafana
          Start Grafana with Docker:
          docker run -d -p 3000:3000 grafana/grafana
          Access Grafana at http://localhost:3000.
          Default credentials: admin / admin.
          Add Prometheus as a data source:
          URL: http://host.docker.internal:9090
          Import a dashboard for visualizing microservices metrics.