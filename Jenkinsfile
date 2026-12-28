pipeline {
    agent any

    environment {
        AWS_DEFAULT_REGION = 'ap-south-1'
        ECR_REGISTRY = '143784554360.dkr.ecr.ap-south-1.amazonaws.com'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.IMAGE_TAG = env.GIT_COMMIT
                }
            }
        }

        stage('Frontend Tests') {
            steps {
                sh '''
                    HOST_WORKSPACE="$(printf '%s' "$WORKSPACE" | sed 's#^/var/jenkins_home#/var/lib/docker/volumes/jenkins_home/_data#')" 
                    docker run --rm \
                      -v "$HOST_WORKSPACE:/workspace" \
                      -w /workspace \
                      node:22-alpine \
                      sh -c "npm ci && npm run lint && npm run test:run"
                '''
            }
        }

        stage('Backend Tests') {
            steps {
                sh '''
                    HOST_WORKSPACE="$(printf '%s' "$WORKSPACE" | sed 's#^/var/jenkins_home#/var/lib/docker/volumes/jenkins_home/_data#')" 
                    docker run --rm \
                      -v "$HOST_WORKSPACE:/workspace" \
                      -w /workspace/backend \
                      python:3.12-slim \
                      sh -c "pip install -r requirements.txt -r requirements-dev.txt && python -m pytest tests/ -v"
                '''
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    docker build \
                      -f frontend.Dockerfile \
                      --build-arg VITE_API_BASE_URL=/ \
                      -t "$ECR_REGISTRY/imageflow-frontend:$IMAGE_TAG" .

                    docker build \
                      -f backend/Dockerfile \
                      -t "$ECR_REGISTRY/imageflow-backend:$IMAGE_TAG" ./backend
                '''
            }
        }

        stage('Push to ECR') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'aws-ecr-credentials',
                        usernameVariable: 'AWS_ACCESS_KEY_ID',
                        passwordVariable: 'AWS_SECRET_ACCESS_KEY'
                    )
                ]) {
                    sh '''
                        aws ecr get-login-password --region "$AWS_DEFAULT_REGION" |
                        docker login --username AWS --password-stdin "$ECR_REGISTRY"

                        docker push "$ECR_REGISTRY/imageflow-frontend:$IMAGE_TAG"
                        docker push "$ECR_REGISTRY/imageflow-backend:$IMAGE_TAG"

                        docker logout "$ECR_REGISTRY"
                    '''
                }
            }
        }
    }
}