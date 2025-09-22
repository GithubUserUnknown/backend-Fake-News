# Google Cloud Run Deployment Guide

This guide will help you deploy the Fake News Verifier Backend to Google Cloud Run.

## Prerequisites

1. **Google Cloud Account**: You need a Google Cloud account with billing enabled
2. **Google Cloud SDK**: Install the [Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
3. **Docker**: Install [Docker](https://docs.docker.com/get-docker/) (optional, for local testing)
4. **Gemini API Key**: Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

## Quick Deployment (Recommended)

### Option 1: Automated Script (Linux/Mac)
```bash
# Make the script executable (Linux/Mac only)
chmod +x deploy.sh

# Run the deployment script
./deploy.sh
```

### Option 2: Automated Script (Windows)
```cmd
# Run the Windows deployment script
deploy.bat
```

The script will:
- Check prerequisites
- Prompt for your Project ID and Gemini API Key
- Enable required Google Cloud APIs
- Build and deploy your application
- Provide the service URL

## Manual Deployment

### Step 1: Setup Google Cloud

1. **Create a new project** (or use existing):
   ```bash
   gcloud projects create YOUR_PROJECT_ID
   gcloud config set project YOUR_PROJECT_ID
   ```

2. **Enable required APIs**:
   ```bash
   gcloud services enable cloudbuild.googleapis.com
   gcloud services enable run.googleapis.com
   gcloud services enable containerregistry.googleapis.com
   ```

3. **Set up authentication**:
   ```bash
   gcloud auth login
   gcloud auth configure-docker
   ```

### Step 2: Configure Environment Variables

Update the `cloudbuild.yaml` file with your actual values:

```yaml
substitutions:
  _GEMINI_API_KEY: 'your_actual_gemini_api_key'
  _GEMINI_API_URL: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent'
  _ALLOWED_ORIGINS: 'chrome-extension://'
  _RATE_LIMIT_WINDOW_MS: '900000'
  _RATE_LIMIT_MAX_REQUESTS: '100'
  _CACHE_TTL_SECONDS: '3600'
```

### Step 3: Deploy to Cloud Run

```bash
# Submit build and deploy
gcloud builds submit --config cloudbuild.yaml \
  --substitutions _GEMINI_API_KEY="your_gemini_api_key"
```

### Step 4: Get Service URL

```bash
gcloud run services describe fake-news-verifier-backend \
  --region=us-central1 \
  --format="value(status.url)"
```

## Local Testing with Docker

1. **Build the Docker image**:
   ```bash
   npm run docker:build
   ```

2. **Run locally**:
   ```bash
   npm run docker:run
   ```

3. **Test the health endpoint**:
   ```bash
   curl http://localhost:8080/health
   ```

## Configuration Options

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `8080` |
| `NODE_ENV` | Environment | `production` |
| `GEMINI_API_KEY` | Your Gemini API key | Required |
| `GEMINI_API_URL` | Gemini API endpoint | Set in config |
| `ALLOWED_ORIGINS` | CORS allowed origins | `chrome-extension://` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | `900000` (15 min) |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `CACHE_TTL_SECONDS` | Cache TTL | `3600` (1 hour) |

### Cloud Run Configuration

The service is configured with:
- **Memory**: 512Mi
- **CPU**: 1 vCPU
- **Max instances**: 10
- **Concurrency**: 80 requests per instance
- **Timeout**: 300 seconds

## Monitoring and Logs

### View Logs
```bash
# Real-time logs
gcloud logs tail --service=fake-news-verifier-backend

# Historical logs
gcloud logs read --service=fake-news-verifier-backend --limit=50
```

### Monitor Performance
```bash
# Service details
gcloud run services describe fake-news-verifier-backend --region=us-central1

# Traffic allocation
gcloud run services list
```

## Updating the Extension

After deployment, update your browser extension's configuration to use the new API URL:

1. Get your service URL from the deployment output
2. Update the extension's API endpoint configuration
3. Test the extension with the new backend

## Troubleshooting

### Common Issues

1. **Build fails**: Check that all dependencies are properly listed in `package.json`
2. **Service won't start**: Check environment variables and logs
3. **CORS errors**: Verify `ALLOWED_ORIGINS` includes `chrome-extension://`
4. **API errors**: Verify your Gemini API key is correct and has quota

### Debug Commands

```bash
# Check service status
gcloud run services describe fake-news-verifier-backend --region=us-central1

# View recent logs
gcloud logs read --service=fake-news-verifier-backend --limit=20

# Test health endpoint
curl https://YOUR_SERVICE_URL/health

# Test API endpoint
curl -X POST https://YOUR_SERVICE_URL/api/verify \
  -H "Content-Type: application/json" \
  -d '{"content":"Test news","contentType":"text"}'
```

## Security Considerations

- API keys are passed as build-time substitutions (not stored in code)
- CORS is configured to only allow browser extensions
- Rate limiting is enabled to prevent abuse
- Security headers are applied via Helmet.js
- Container runs as non-root user

## Cost Optimization

- Service scales to zero when not in use
- Memory and CPU limits are optimized for the workload
- Caching reduces API calls to Gemini
- Request validation prevents unnecessary processing

## Support

If you encounter issues:
1. Check the logs using the commands above
2. Verify your configuration matches this guide
3. Test locally with Docker first
4. Check Google Cloud Console for any service issues
