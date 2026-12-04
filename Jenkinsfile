def mark(String name) { env.CURRENT_STAGE = name }

pipeline {
  agent any
  options {
    timestamps()
    disableConcurrentBuilds()
    timeout(time: 40, unit: 'MINUTES')
  }
  environment {
    AWS_REGION         = 'us-east-1'
    AWS_DEFAULT_REGION = 'us-east-1'
    CLUSTER_NAME       = 'crumb-dev'
    NAMESPACE          = 'crumb'
  }
  stages {
    stage('Checkout') {
      steps {
        script { mark('Checkout') }
        script {
          env.GIT_SHA    = sh(returnStdout: true, script: 'git rev-parse --short=8 HEAD').trim()
          env.ACCOUNT_ID = sh(returnStdout: true, script: 'aws sts get-caller-identity --query Account --output text').trim()
          env.REGISTRY   = "${env.ACCOUNT_ID}.dkr.ecr.${env.AWS_REGION}.amazonaws.com"
        }
        echo "Commit ${env.GIT_SHA}, registry ${env.REGISTRY}"
      }
    }

    stage('Lint and test') {
      steps {
        script { mark('Lint and test') }
        sh '''
          helm lint helm/crumb-app \
            --set aws.accountId=$ACCOUNT_ID --set registry=$REGISTRY \
            --set imageTag=$GIT_SHA --set cdnUrl=https://example.cloudfront.net
          docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -e NEXT_TELEMETRY_DISABLED=1 \
            -v "$PWD/frontend":/app -w /app node:20-slim sh -c "npm ci && npx next build"
        '''
      }
    }

    stage('Build images') {
      steps {
        script { mark('Build images') }
        sh '''
          docker build --pull --platform linux/amd64 -t $REGISTRY/crumb/backend:$GIT_SHA backend
          docker build --pull --platform linux/amd64 -t $REGISTRY/crumb/frontend:$GIT_SHA frontend
        '''
      }
    }

    stage('Push') {
      steps {
        script { mark('Push') }
        sh '''
          aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $REGISTRY
          docker push $REGISTRY/crumb/backend:$GIT_SHA
          docker push $REGISTRY/crumb/frontend:$GIT_SHA
        '''
      }
    }

    stage('Scan gate') {
      steps {
        script { mark('Scan gate') }
        sh '''
          for repo in backend frontend; do
            echo "Waiting for the scan of crumb/$repo:$GIT_SHA"
            status="PENDING"
            for i in $(seq 1 30); do
              status=$(aws ecr describe-image-scan-findings --repository-name crumb/$repo --image-id imageTag=$GIT_SHA --region $AWS_REGION --query 'imageScanStatus.status' --output text 2>/dev/null || echo "PENDING")
              if [ "$status" != "PENDING" ] && [ "$status" != "IN_PROGRESS" ]; then break; fi
              sleep 10
            done
            if [ "$status" != "COMPLETE" ]; then
              echo "Scan of crumb/$repo did not complete (status: $status)."
              exit 1
            fi
            CRITICAL=$(aws ecr describe-image-scan-findings --repository-name crumb/$repo --image-id imageTag=$GIT_SHA --region $AWS_REGION --query 'imageScanFindings.findingSeverityCounts.CRITICAL' --output text)
            HIGH=$(aws ecr describe-image-scan-findings --repository-name crumb/$repo --image-id imageTag=$GIT_SHA --region $AWS_REGION --query 'imageScanFindings.findingSeverityCounts.HIGH' --output text)
            [ "$CRITICAL" = "None" ] && CRITICAL=0
            [ "$HIGH" = "None" ] && HIGH=0
            echo "crumb/$repo: critical=$CRITICAL high=$HIGH"
            if [ "$CRITICAL" -gt 0 ]; then echo "Critical findings in crumb/$repo. Failing the build."; exit 1; fi
            if [ "$HIGH" -gt 0 ]; then echo "WARNING: high findings in crumb/$repo. Policy: warn only."; fi
          done
        '''
      }
    }

    // For production, put a manual approval right here, before Deploy:
    // stage('Approval') { when { branch 'main' } steps { input message: 'Deploy to production?' } }

    stage('Deploy') {
      when { branch 'main' }
      steps {
        script { mark('Deploy') }
        sh '''
          aws eks update-kubeconfig --name $CLUSTER_NAME --region $AWS_REGION
          CDN_URL=$(aws ssm get-parameter --name /crumb/dev/cdn_url --region $AWS_REGION --query Parameter.Value --output text)
          helm upgrade --install crumb helm/crumb-app -n $NAMESPACE \
            --atomic --timeout 8m \
            --set secretStore.create=false \
            --set aws.accountId=$ACCOUNT_ID --set aws.region=$AWS_REGION \
            --set registry=$REGISTRY --set imageTag=$GIT_SHA --set cdnUrl=$CDN_URL
        '''
      }
    }

    stage('Smoke test') {
      when { branch 'main' }
      steps {
        script { mark('Smoke test') }
        sh '''
          CDN_URL=$(aws ssm get-parameter --name /crumb/dev/cdn_url --region $AWS_REGION --query Parameter.Value --output text)
          code=$(curl -s -o /dev/null -w "%{http_code}" --retry 5 --retry-delay 5 --retry-all-errors "$CDN_URL/_health")
          [ "$code" = "204" ] || [ "$code" = "200" ] || { echo "/_health returned $code"; exit 1; }
          count=$(curl -sf --retry 5 --retry-delay 5 "$CDN_URL/api/menu-items" | grep -o '"documentId"' | wc -l)
          [ "$count" -gt 0 ] || { echo "/api/menu-items returned no data"; exit 1; }
          code=$(curl -s -o /dev/null -w "%{http_code}" "$CDN_URL/")
          [ "$code" = "200" ] || { echo "/ returned $code"; exit 1; }
          echo "Smoke test passed: $count menu items"
        '''
      }
    }
  }

  post {
    always {
      sh 'docker rmi $REGISTRY/crumb/backend:$GIT_SHA $REGISTRY/crumb/frontend:$GIT_SHA || true'
      sh 'docker image prune -f || true'
      sh 'docker logout $REGISTRY || true'
    }
    failure { echo "BUILD FAILED in stage: ${env.CURRENT_STAGE}" }
    success { echo "Build ${env.GIT_SHA} succeeded" }
  }
}
