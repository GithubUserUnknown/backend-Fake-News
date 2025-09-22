#!/bin/bash

# Fake News Verifier Backend - Google Cloud Run Deployment Script
# This script automates the deployment process to Google Cloud Run

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ID=""
REGION="us-central1"
SERVICE_NAME="fake-news-verifier-backend"
GEMINI_API_KEY=""

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if required tools are installed
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    if ! command -v gcloud &> /dev/null; then
        print_error "Google Cloud SDK is not installed. Please install it first."
        echo "Visit: https://cloud.google.com/sdk/docs/install"
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install it first."
        echo "Visit: https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    print_success "Prerequisites check passed"
}

# Function to get user input
get_user_input() {
    print_status "Setting up deployment configuration..."
    
    # Get Project ID
    if [ -z "$PROJECT_ID" ]; then
        echo -n "Enter your Google Cloud Project ID: "
        read PROJECT_ID
    fi
    
    # Get Gemini API Key
    if [ -z "$GEMINI_API_KEY" ]; then
        echo -n "Enter your Gemini API Key: "
        read -s GEMINI_API_KEY
        echo
    fi
    
    # Validate inputs
    if [ -z "$PROJECT_ID" ] || [ -z "$GEMINI_API_KEY" ]; then
        print_error "Project ID and Gemini API Key are required"
        exit 1
    fi
}

# Function to setup Google Cloud
setup_gcloud() {
    print_status "Setting up Google Cloud configuration..."
    
    # Set project
    gcloud config set project $PROJECT_ID
    
    # Enable required APIs
    print_status "Enabling required Google Cloud APIs..."
    gcloud services enable cloudbuild.googleapis.com
    gcloud services enable run.googleapis.com
    gcloud services enable containerregistry.googleapis.com
    
    print_success "Google Cloud setup completed"
}

# Function to build and deploy
deploy_to_cloud_run() {
    print_status "Starting deployment to Cloud Run..."
    
    # Submit build to Cloud Build
    gcloud builds submit \
        --config cloudbuild.yaml \
        --substitutions _GEMINI_API_KEY="$GEMINI_API_KEY",_GEMINI_API_URL="https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",_ALLOWED_ORIGINS="chrome-extension://",_RATE_LIMIT_WINDOW_MS="900000",_RATE_LIMIT_MAX_REQUESTS="100",_CACHE_TTL_SECONDS="3600" \
        .
    
    print_success "Deployment completed successfully!"
}

# Function to get service URL
get_service_url() {
    print_status "Getting service URL..."
    
    SERVICE_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")
    
    if [ -n "$SERVICE_URL" ]; then
        print_success "Service deployed successfully!"
        echo -e "${GREEN}Service URL: ${NC}$SERVICE_URL"
        echo -e "${GREEN}Health Check: ${NC}$SERVICE_URL/health"
        echo -e "${GREEN}API Endpoint: ${NC}$SERVICE_URL/api/verify"
    else
        print_error "Failed to get service URL"
    fi
}

# Function to test deployment
test_deployment() {
    print_status "Testing deployment..."
    
    if [ -n "$SERVICE_URL" ]; then
        HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$SERVICE_URL/health")
        
        if [ "$HTTP_STATUS" = "200" ]; then
            print_success "Health check passed! Service is running correctly."
        else
            print_warning "Health check returned status: $HTTP_STATUS"
        fi
    fi
}

# Main execution
main() {
    echo -e "${BLUE}"
    echo "=================================================="
    echo "  Fake News Verifier Backend - Cloud Run Deploy  "
    echo "=================================================="
    echo -e "${NC}"
    
    check_prerequisites
    get_user_input
    setup_gcloud
    deploy_to_cloud_run
    get_service_url
    test_deployment
    
    echo -e "${GREEN}"
    echo "=================================================="
    echo "           Deployment Complete!                   "
    echo "=================================================="
    echo -e "${NC}"
    
    echo "Next steps:"
    echo "1. Update your browser extension to use the new API URL"
    echo "2. Test the extension with the deployed backend"
    echo "3. Monitor logs: gcloud logs tail --service=$SERVICE_NAME"
}

# Run main function
main "$@"
