# Fake News Verifier Backend

A secure Node.js/Express backend API for the Fake News Verifier browser extension.

## Features

- 🔒 Secure API key management
- 🚀 Fast response caching
- 🛡️ Rate limiting and security headers
- 📊 Request validation
- 🔄 Automatic retry logic
- 🌐 CORS support for browser extensions

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your Gemini API key
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Start production server:**
   ```bash
   npm start
   ```

## API Endpoints

### POST /api/verify
Verify content for authenticity.

**Request Body:**
```json
{
  "content": "Text content or image URL to verify",
  "contentType": "text|image",
  "url": "optional image URL"
}
```

**Response:**
```json
{
  "type": "text|image",
  "value": "original content",
  "verdict": "Real|Fake|Not News|Uncertain",
  "confidence": 85,
  "explanation": "Detailed explanation...",
  "source": {
    "url": "https://factcheck.org/...",
    "name": "Source Name"
  },
  "cached": false,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### GET /health
Health check endpoint.

### GET /api/verify/cache-stats
Get cache statistics (development only).

### DELETE /api/verify/cache
Clear cache (development only).

## Environment Variables

- `PORT` - Server port (default: 3001)
- `NODE_ENV` - Environment (development/production)
- `GEMINI_API_KEY` - Your Gemini API key
- `GEMINI_API_URL` - Gemini API endpoint
- `ALLOWED_ORIGINS` - Comma-separated allowed origins
- `RATE_LIMIT_WINDOW_MS` - Rate limit window in milliseconds
- `RATE_LIMIT_MAX_REQUESTS` - Max requests per window
- `CACHE_TTL_SECONDS` - Cache TTL in seconds

## Security Features

- Helmet.js for security headers
- CORS configured for browser extensions
- Rate limiting per IP
- Request validation with Joi
- Environment-based configuration
- Error handling without information leakage
