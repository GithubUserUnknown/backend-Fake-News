@echo off
REM Fake News Verifier Backend - Google Cloud Run Deployment Script (Windows)
REM This script automates the deployment process to Google Cloud Run

setlocal enabledelayedexpansion

REM Configuration
set PROJECT_ID=
set REGION=us-central1
set SERVICE_NAME=fake-news-verifier-backend
set GEMINI_API_KEY=

echo ================================================== 
echo   Fake News Verifier Backend - Cloud Run Deploy   
echo ================================================== 
echo.

REM Check prerequisites
echo [INFO] Checking prerequisites...

where gcloud >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Google Cloud SDK is not installed. Please install it first.
    echo Visit: https://cloud.google.com/sdk/docs/install
    pause
    exit /b 1
)

where docker >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not installed. Please install it first.
    echo Visit: https://docs.docker.com/get-docker/
    pause
    exit /b 1
)

echo [SUCCESS] Prerequisites check passed
echo.

REM Get user input
echo [INFO] Setting up deployment configuration...

if "%PROJECT_ID%"=="" (
    set /p PROJECT_ID="Enter your Google Cloud Project ID: "
)

if "%GEMINI_API_KEY%"=="" (
    set /p GEMINI_API_KEY="Enter your Gemini API Key: "
)

REM Validate inputs
if "%PROJECT_ID%"=="" (
    echo [ERROR] Project ID is required
    pause
    exit /b 1
)

if "%GEMINI_API_KEY%"=="" (
    echo [ERROR] Gemini API Key is required
    pause
    exit /b 1
)

echo.
echo [INFO] Setting up Google Cloud configuration...

REM Set project
gcloud config set project %PROJECT_ID%

REM Enable required APIs
echo [INFO] Enabling required Google Cloud APIs...
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com

echo [SUCCESS] Google Cloud setup completed
echo.

REM Deploy to Cloud Run
echo [INFO] Starting deployment to Cloud Run...

gcloud builds submit --config cloudbuild.yaml --substitutions _GEMINI_API_KEY="%GEMINI_API_KEY%",_GEMINI_API_URL="https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",_ALLOWED_ORIGINS="chrome-extension://",_RATE_LIMIT_WINDOW_MS="900000",_RATE_LIMIT_MAX_REQUESTS="100",_CACHE_TTL_SECONDS="3600" .

if %errorlevel% neq 0 (
    echo [ERROR] Deployment failed
    pause
    exit /b 1
)

echo [SUCCESS] Deployment completed successfully!
echo.

REM Get service URL
echo [INFO] Getting service URL...

for /f "delims=" %%i in ('gcloud run services describe %SERVICE_NAME% --region=%REGION% --format="value(status.url)"') do set SERVICE_URL=%%i

if not "%SERVICE_URL%"=="" (
    echo [SUCCESS] Service deployed successfully!
    echo Service URL: %SERVICE_URL%
    echo Health Check: %SERVICE_URL%/health
    echo API Endpoint: %SERVICE_URL%/api/verify
    echo.
    
    REM Test deployment
    echo [INFO] Testing deployment...
    curl -s -o nul -w "%%{http_code}" "%SERVICE_URL%/health" > temp_status.txt
    set /p HTTP_STATUS=<temp_status.txt
    del temp_status.txt
    
    if "!HTTP_STATUS!"=="200" (
        echo [SUCCESS] Health check passed! Service is running correctly.
    ) else (
        echo [WARNING] Health check returned status: !HTTP_STATUS!
    )
) else (
    echo [ERROR] Failed to get service URL
)

echo.
echo ================================================== 
echo            Deployment Complete!                    
echo ================================================== 
echo.
echo Next steps:
echo 1. Update your browser extension to use the new API URL
echo 2. Test the extension with the deployed backend
echo 3. Monitor logs: gcloud logs tail --service=%SERVICE_NAME%
echo.

pause
