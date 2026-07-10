### **CI/CD Pipeline Documentation**

This document provides a step-by-step guide to set up a **CI/CD pipeline** for your microservices using **Jenkins** or **GitLab CI/CD** on Windows.

---

## **1. Overview**

The CI/CD pipeline will:
1. **Build Docker images** for your microservices.
2. **Run unit tests** to ensure code quality.
3. **Push Docker images** to **Amazon ECR**.
4. **Deploy microservices** to **AWS EKS**.

---

## **2. Setting Up Jenkins CI/CD**

### **Step 1: Install Jenkins**
1. Download and install Jenkins from [Jenkins Official Site](https://www.jenkins.io/download/).
2. Install recommended plugins during setup.
3. Add the following plugins:
    - Docker Pipeline
    - Kubernetes CLI
    - AWS Credentials

### **Step 2: Configure AWS Credentials**
1. Go to **Manage Jenkins** → **Manage Credentials**.
2. Add your AWS credentials:
    - ID: `aws-access`
    - Secret Key and Access Key for AWS IAM user with permissions for ECR and EKS.

### **Step 3: Create a Jenkinsfile**
Add the following `Jenkinsfile` to your project repository:

```groovy
pipeline {
    agent any

    environment {
        AWS_REGION = "us-east-1"
        ECR_REPO_URI = "<your-ecr-repo-uri>" // Replace with your ECR URI
    }

    stages {
        stage('Checkout Code') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Image') {
            steps {
                script {
                    sh """
                        docker build -t ${ECR_REPO_URI}/${env.JOB_NAME}:latest .
                    """
                }
            }
        }

        stage('Run Tests') {
            steps {
                script {
                    sh """
                        pytest tests/
                    """
                }
            }
        }

        stage('Push to Amazon ECR') {
            steps {
                script {
                    sh """
                        aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR_REPO_URI}
                        docker push ${ECR_REPO_URI}/${env.JOB_NAME}:latest
                    """
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                script {
                    sh """
                        kubectl apply -f deployment/${env.JOB_NAME}-deployment.yaml
                        kubectl apply -f deployment/service-${env.JOB_NAME}.yaml
                    """
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline executed successfully!"
        }
        failure {
            echo "Pipeline failed. Check logs for details."
        }
    }
}
```

---

### **Step 4: Configure Jenkins Job**
1. Create a **new pipeline job** in Jenkins.
2. Set the Git repository URL under "Pipeline" → "Definition: Pipeline script from SCM".
3. Save and run the pipeline.

---

## **3. Setting Up GitLab CI/CD**

### **Step 1: Configure GitLab Runner**
1. Install GitLab Runner on Windows:
    - Download and install from [GitLab Runner Download](https://docs.gitlab.com/runner/install/windows.html).
    - Register the runner with your GitLab project.

2. Add a GitLab Runner executor:
   ```powershell
   gitlab-runner.exe register
   ```

### **Step 2: Add `gitlab-ci.yml` to the Repository**
Create a `.gitlab-ci.yml` file in your project root:

```yaml
stages:
  - build
  - test
  - push
  - deploy

variables:
  AWS_REGION: "us-east-1"
  ECR_REPO_URI: "<your-ecr-repo-uri>" # Replace with your ECR URI

before_script:
  - apk add --no-cache docker
  - apk add --no-cache python3 py3-pip
  - pip3 install awscli
  - aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REPO_URI

build:
  stage: build
  script:
    - docker build -t $ECR_REPO_URI/$CI_PROJECT_NAME:latest .
    - docker push $ECR_REPO_URI/$CI_PROJECT_NAME:latest

test:
  stage: test
  script:
    - pytest tests/

deploy:
  stage: deploy
  script:
    - kubectl apply -f deployment/${CI_PROJECT_NAME}-deployment.yaml
    - kubectl apply -f deployment/service-${CI_PROJECT_NAME}.yaml
```

---

### **Step 3: Configure GitLab Variables**
1. Go to your project’s **Settings** → **CI/CD** → **Variables**.
2. Add the following variables:
    - `AWS_ACCESS_KEY_ID`: AWS IAM Access Key.
    - `AWS_SECRET_ACCESS_KEY`: AWS IAM Secret Key.
    - `KUBE_CONFIG`: Base64-encoded Kubernetes config file.

### **Step 4: Run the Pipeline**
- Push the `.gitlab-ci.yml` file to your repository.
- GitLab will automatically trigger the pipeline.

---

## **4. Testing the Pipeline**

1. **Run Unit Tests**:
    - Ensure all tests in the `tests/` folder pass.
    - Use `pytest` for Python-based services.

2. **Check Docker Images**:
    - Verify that Docker images are pushed to ECR:
      ```powershell
      aws ecr list-images --repository-name <service-name>
      ```

3. **Verify Kubernetes Deployment**:
    - Ensure all pods are running:
      ```powershell
      kubectl get pods
      ```

---

## **5. Monitoring and Debugging**

1. **Jenkins**:
    - View pipeline logs in the Jenkins UI for any errors.
    - Debug specific stages by re-running failed builds.

2. **GitLab CI/CD**:
    - View logs in the **CI/CD Pipelines** tab.
    - Use the **Retry** option for failed pipelines.

3. **Kubernetes Logs**:
    - Check pod logs for debugging:
      ```powershell
      kubectl logs <pod-name>
      ```

---

This document ensures you can successfully set up and manage CI/CD pipelines for your microservices using either Jenkins or GitLab CI/CD. Let me know if you need additional configurations or troubleshooting steps!