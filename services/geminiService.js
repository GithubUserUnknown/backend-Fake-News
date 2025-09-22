const fetch = require('node-fetch');

class APIError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'APIError';
    this.status = status;
  }
}

/**
 * Call Gemini API for content verification
 * @param {string} content - The content to verify (text or image URL)
 * @param {string} contentType - Type of content ('text' or 'image')
 * @param {number} retryCount - Current retry attempt
 * @returns {Promise<Object>} Verification result
 */
async function callGeminiAPI(content, contentType, retryCount = 0) {
  const maxRetries = 3;
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const GEMINI_API_URL = process.env.GEMINI_API_URL;

  // Validate API configuration
  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
    throw new APIError('Gemini API key not configured', 500);
  }

  if (!GEMINI_API_URL) {
    throw new APIError('Gemini API URL not configured', 500);
  }

  try {
    const prompt = createGeminiPrompt(content, contentType);

    console.log(`Calling Gemini API (attempt ${retryCount + 1}/${maxRetries + 1})`);

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 1,
          maxOutputTokens: 1000,
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Gemini API error: ${response.status} ${response.statusText}`, errorText);
      throw new APIError(`API request failed: ${response.status} ${response.statusText}`, response.status);
    }

    const data = await response.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedText) {
      throw new APIError('No response text from Gemini API', 502);
    }

    // Parse JSON response
    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('Invalid Gemini response:', generatedText);
      throw new APIError('No valid JSON found in response', 502);
    }

    const result = JSON.parse(jsonMatch[0]);
    
    // Validate required fields
    if (!result.content_type || !result.verdict || typeof result.confidence !== 'number') {
      throw new APIError('Invalid response format from Gemini API', 502);
    }

    console.log(`Gemini API success: ${result.content_type}, ${result.verdict}, ${result.confidence}%`);
    return result;

  } catch (error) {
    console.error(`Gemini API call failed (attempt ${retryCount + 1}):`, error.message);

    // Don't retry on validation or configuration errors
    if (error.name === 'APIError' && (error.status === 400 || error.status === 401 || error.status === 403 || error.status === 500)) {
      throw error;
    }

    // Retry on network errors or temporary API issues
    if (retryCount < maxRetries) {
      console.log(`Retrying... (${retryCount + 1}/${maxRetries})`);
      const delay = 1000 * Math.pow(2, retryCount); // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay));
      return callGeminiAPI(content, contentType, retryCount + 1);
    }

    // Convert to APIError if not already
    if (error.name !== 'APIError') {
      throw new APIError(`Failed after ${maxRetries + 1} attempts: ${error.message}`, 502);
    }
    
    throw error;
  }
}

/**
 * Create prompt for Gemini API
 * @param {string} content - Content to analyze
 * @param {string} contentType - Type of content
 * @returns {string} Formatted prompt
 */
function createGeminiPrompt(content, contentType) {
  const basePrompt = `
You are a fact-checking AI assistant. Analyze the provided ${contentType} and return a structured JSON response.

${contentType === 'image' ? 'In case of image URL, check the image and parse the text from the image.' : ''}

First, classify the content type as one of: "meme", "incomplete_sentence", "not_news", or "news".

If the content is "news", provide a verdict as one of: "real_text", "real_image", "false_text", or "false_image".
If the content is not news, set verdict to "not_applicable".

Provide a confidence score (0-100) for your assessment.
Give a clear explanation of your reasoning.
Provide a credible fact-checking source with URL and name.

Return ONLY a valid JSON object with this exact structure:
{
  "content_type": "meme|incomplete_sentence|not_news|news",
  "verdict": "real_text|real_image|false_text|false_image|not_applicable",
  "confidence": 85,
  "explanation": "Your detailed explanation here",
  "source": {
    "url": "https://example.com",
    "name": "Source Name"
  }
}

Check the source URL before sending the response.

${contentType === 'image' ? 'Image URL to analyze:' : 'Text to analyze:'}
${content}
`;

  return basePrompt;
}

module.exports = {
  callGeminiAPI,
  APIError
};
