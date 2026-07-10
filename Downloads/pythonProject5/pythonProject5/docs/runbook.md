Runbook

This document provides operational guidelines for deploying, managing, and troubleshooting the microservices and their supporting infrastructure.

Purpose

To provide a step-by-step guide for operations, monitoring, and debugging.
To act as a reference for handling common issues in production.
1. Starting Services

1.1 Running Locally
Ensure RabbitMQ is running:
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:management
Start each service individually:
python patient/main.py
python appointment/main.py
python notification/main.py
python aggregator/main.py
1.2 Deploying on Kubernetes
Apply RabbitMQ deployment:
kubectl apply -f rabbitmq-deployment.yaml
Deploy microservices:
kubectl apply -f deployment/<service-name>-deployment.yaml
kubectl apply -f deployment/service-<service-name>.yaml
Verify pods are running:
kubectl get pods
2. Monitoring Services

2.1 Check Service Health
Use curl or Postman to hit the health endpoints (if available):
curl http://<service-ip>:<port>/health
2.2 View Logs
Use Kubernetes to fetch logs:
kubectl logs deployment/<service-name>
For RabbitMQ:
Access the RabbitMQ management UI at http://<node-ip>:15672.
2.3 Monitor Metrics
Access Prometheus at http://<node-ip>:30090.
View Grafana dashboards at http://<node-ip>:30030.
3. Common Issues and Resolutions

3.1 RabbitMQ Connection Issues
Check if RabbitMQ is running:
kubectl get pods | grep rabbitmq
Verify service connection:
kubectl exec -it <pod-name> -- curl rabbitmq:5672
3.2 Service Not Responding
Check if the service pod is running:
kubectl get pods
Debug the pod:
kubectl describe pod <pod-name>
kubectl logs <pod-name>
3.3 API Endpoint Errors
Validate the request payloads match the API schema.
Check logs for specific errors in the service.
4. Scaling Services

4.1 Increase Replicas
Edit the deployment:
kubectl scale deployment <service-name> --replicas=<number>
4.2 Autoscaling
Enable Horizontal Pod Autoscaling:
kubectl autoscale deployment <service-name> --cpu-percent=50 --min=1 --max=5
