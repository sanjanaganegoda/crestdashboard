#!/bin/bash

# Variables
AWS_REGION="us-east-1"
ECR_REPO_URI="<your-ecr-repo-uri>"  # Replace with your ECR URI
SERVICE_NAME=$1  # Service name passed as the first argument

if [ -z "$SERVICE_NAME" ]; then
  echo "Usage: ./build-and-deploy.sh <service-name>"
  exit 1
fi

echo "Building and Deploying Service: $SERVICE_NAME"

# Build Docker Image
docker build -t ${ECR_REPO_URI}/${SERVICE_NAME}:latest ./${SERVICE_NAME}/

# Authenticate Docker with ECR
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR_REPO_URI}

# Push Docker Image to ECR
docker push ${ECR_REPO_URI}/${SERVICE_NAME}:latest

# Apply Kubernetes Configurations
kubectl apply -f deployment/${SERVICE_NAME}-deployment.yaml
kubectl apply -f deployment/service-${SERVICE_NAME}.yaml

echo "Service ${SERVICE_NAME} has been built, pushed to ECR, and deployed to Kubernetes!"
