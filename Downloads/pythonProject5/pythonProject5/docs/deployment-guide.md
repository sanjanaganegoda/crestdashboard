Here’s the **`deployment-guide.md`** tailored for deploying your microservices, RabbitMQ, and monitoring tools on **AWS EKS** from a Windows environment. It accounts for Windows-specific steps and tools.

---

# **Deployment Guide**

This guide explains how to deploy your microservices, RabbitMQ, and monitoring tools on **AWS EKS** using a Windows setup.

---

## **Step 1: Prerequisites**

1. **AWS Account**:
    - Sign up at [aws.amazon.com](https://aws.amazon.com) if you don’t have an account.

2. **Install Required Tools**:
    - **Docker Desktop**:
        - Download and install [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/).
    - **AWS CLI**:
        - Download from [AWS CLI](https://aws.amazon.com/cli/) and install it.
        - Configure it:
          ```powershell
          aws configure
          ```
    - **kubectl**:
        - Download from [Kubernetes CLI](https://kubernetes.io/docs/tasks/tools/).
        - Add it to your PATH.
    - **eksctl**:
        - Download from [eksctl.io](https://eksctl.io/).
        - Add it to your PATH.

3. **Verify Tools**:
    - Open **Command Prompt** or **PowerShell** and verify installations:
      ```powershell
      aws --version
      kubectl version --client
      eksctl version
      docker --version
      ```

---

## **Step 2: Create an EKS Cluster**

1. Open a **Command Prompt** or **PowerShell** terminal.

2. Create the cluster:
   ```powershell
   eksctl create cluster `
     --name microservices-cluster `
     --region us-east-1 `
     --nodegroup-name workers `
     --node-type t3.medium `
     --nodes 2 `
     --nodes-min 1 `
     --nodes-max 3
   ```

3. Verify cluster creation:
   ```powershell
   kubectl get nodes
   ```

---

## **Step 3: Create Amazon ECR Repositories**

1. Create an ECR repository for each service:
   ```powershell
   aws ecr create-repository --repository-name patient-service
   aws ecr create-repository --repository-name appointment-service
   aws ecr create-repository --repository-name notification-service
   aws ecr create-repository --repository-name aggregator-service
   ```

2. Note the repository URIs from the command output for later use.

---

## **Step 4: Build and Push Docker Images**

1. Authenticate Docker with ECR:
   ```powershell
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
   ```

2. For each service:
    - Navigate to the service directory:
      ```powershell
      cd path\to\<service-name>
      ```
    - Build the Docker image:
      ```powershell
      docker build -t <account-id>.dkr.ecr.us-east-1.amazonaws.com/<service-name>:latest .
      ```
    - Push the image to ECR:
      ```powershell
      docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/<service-name>:latest
      ```

---

## **Step 5: Deploy RabbitMQ**

1. Create a `rabbitmq-deployment.yaml` file:

   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: rabbitmq
   spec:
     replicas: 1
     selector:
       matchLabels:
         app: rabbitmq
     template:
       metadata:
         labels:
           app: rabbitmq
       spec:
         containers:
         - name: rabbitmq
           image: rabbitmq:management
           ports:
           - containerPort: 5672
           - containerPort: 15672
           env:
           - name: RABBITMQ_DEFAULT_USER
             value: "admin"
           - name: RABBITMQ_DEFAULT_PASS
             value: "password"

   ---
   apiVersion: v1
   kind: Service
   metadata:
     name: rabbitmq
   spec:
     type: NodePort
     ports:
     - port: 5672
       targetPort: 5672
       nodePort: 30672
     - port: 15672
       targetPort: 15672
       nodePort: 31672
     selector:
       app: rabbitmq
   ```

2. Deploy RabbitMQ:
   ```powershell
   kubectl apply -f rabbitmq-deployment.yaml
   ```

3. Verify RabbitMQ deployment:
   ```powershell
   kubectl get pods
   ```

4. Access RabbitMQ management UI:
    - Open a browser and navigate to `http://<node-ip>:31672`.
    - Log in using the credentials defined in the YAML (`admin`/`password`).

---

## **Step 6: Deploy Microservices**

1. Prepare Kubernetes manifests for each service:
    - Example: `patient-deployment.yaml` and `service-patient.yaml`.

   **Deployment Example**:
   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: patient-service
   spec:
     replicas: 2
     selector:
       matchLabels:
         app: patient-service
     template:
       metadata:
         labels:
           app: patient-service
       spec:
         containers:
         - name: patient-service
           image: <account-id>.dkr.ecr.us-east-1.amazonaws.com/patient-service:latest
           ports:
           - containerPort: 5000
           envFrom:
           - configMapRef:
               name: service-config
           - secretRef:
               name: service-secrets
   ```

   **Service Example**:
   ```yaml
   apiVersion: v1
   kind: Service
   metadata:
     name: patient-service
   spec:
     type: ClusterIP
     ports:
     - port: 80
       targetPort: 5000
     selector:
       app: patient-service
   ```

2. Deploy each service:
   ```powershell
   kubectl apply -f path\to\<service-name>-deployment.yaml
   kubectl apply -f path\to\service-<service-name>.yaml
   ```

3. Verify deployment:
   ```powershell
   kubectl get pods
   ```

---

## **Step 7: Deploy Monitoring Tools**

1. Deploy Prometheus:
   ```powershell
   kubectl apply -f observability\prometheus\prometheus-deployment.yaml
   ```

2. Deploy Grafana:
   ```powershell
   kubectl apply -f observability\grafana\grafana-deployment.yaml
   ```

3. Access monitoring tools:
    - Prometheus: `http://<node-ip>:30090`
    - Grafana: `http://<node-ip>:30030`

---

## **Step 8: Verify Deployment**

1. **Check RabbitMQ**:
    - Send a test message to RabbitMQ from `appointment-service`.
    - Verify that `notification-service` consumes it.

2. **Test Microservices**:
    - Use Postman or `curl` to test the API endpoints:
      ```powershell
      curl http://<service-ip>/patients
      ```

3. **Monitor Metrics**:
    - Check Prometheus for metrics.
    - Visualize system performance in Grafana.

---

### **Additional Notes**

- **Secrets Management**:
  Use Kubernetes secrets to securely store sensitive credentials like RabbitMQ passwords or database credentials.

- **Scaling Services**:
  Adjust the `replicas` field in your deployment YAML files:
  ```yaml
  spec:
    replicas: 3
  ```

- **Troubleshooting**:
    - Check pod logs:
      ```powershell
      kubectl logs <pod-name>
      ```
    - Debug a running pod:
      ```powershell
      kubectl exec -it <pod-name> -- cmd
      ```

---

