const express = require('express');
const Joi = require('joi');
const NodeCache = require('node-cache');
const { callGeminiAPI } = require('../services/geminiService');

const router = express.Router();

// Cache for verification results (TTL in seconds)
const cache = new NodeCache({ 
  stdTTL: parseInt(process.env.CACHE_TTL_SECONDS) || 3600,
  checkperiod: 600 // Check for expired keys every 10 minutes
});

// Validation schemas
const verifySchema = Joi.object({
  content: Joi.string().required().min(1).max(10000),
  contentType: Joi.string().valid('text', 'image').required(),
  url: Joi.string().uri().optional() // For image URLs
});

// Middleware for request validation
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body);
    if (error) {
      const validationError = new Error('Validation failed');
      validationError.name = 'ValidationError';
      validationError.details = error.details;
      return next(validationError);
    }
    req.validatedData = value;
    next();
  };
};

// Generate cache key for content
const generateCacheKey = (content, contentType) => {
  const crypto = require('crypto');
  return crypto.createHash('sha256')
    .update(`${contentType}:${content}`)
    .digest('hex');
};

// POST /api/verify - Main verification endpoint
router.post('/verify', validateRequest(verifySchema), async (req, res, next) => {
  try {
    const { content, contentType, url } = req.validatedData;
    
    // Generate cache key
    const cacheKey = generateCacheKey(content, contentType);
    
    // Check cache first
    const cachedResult = cache.get(cacheKey);
    if (cachedResult) {
      console.log(`Cache hit for key: ${cacheKey.substring(0, 8)}...`);
      return res.json({
        ...cachedResult,
        cached: true,
        timestamp: new Date().toISOString()
      });
    }

    console.log(`Cache miss for key: ${cacheKey.substring(0, 8)}...`);
    console.log(`Processing ${contentType} verification request`);

    // Call Gemini API
    const geminiResult = await callGeminiAPI(content, contentType);

    // Transform result to expected format
    const result = {
      type: contentType,
      value: content,
      url: url || null,
      verdict: transformGeminiVerdict(geminiResult.verdict, geminiResult.content_type),
      confidence: geminiResult.confidence,
      explanation: geminiResult.explanation,
      source: geminiResult.source,
      cached: false,
      timestamp: new Date().toISOString()
    };

    // Cache the result
    cache.set(cacheKey, result);
    console.log(`Cached result for key: ${cacheKey.substring(0, 8)}...`);

    res.json(result);

  } catch (error) {
    console.error('Verification error:', error);
    next(error);
  }
});

// GET /api/verify/cache-stats - Cache statistics (for debugging)
router.get('/cache-stats', (req, res) => {
  const stats = cache.getStats();
  res.json({
    keys: stats.keys,
    hits: stats.hits,
    misses: stats.misses,
    ksize: stats.ksize,
    vsize: stats.vsize
  });
});

// DELETE /api/verify/cache - Clear cache (for debugging)
router.delete('/cache', (req, res) => {
  cache.flushAll();
  res.json({ message: 'Cache cleared successfully' });
});

// Transform Gemini verdict to UI format
function transformGeminiVerdict(geminiVerdict, contentType) {
  if (contentType !== "news") {
    return "Not News";
  }

  switch (geminiVerdict) {
    case "real_text":
    case "real_image":
      return "Real";
    case "false_text":
    case "false_image":
      return "Fake";
    default:
      return "Uncertain";
  }
}

module.exports = router;
