const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error
  let error = {
    message: err.message || 'Internal Server Error',
    status: err.status || 500
  };

  // Validation errors
  if (err.name === 'ValidationError') {
    error.status = 400;
    error.message = 'Validation Error';
    error.details = err.details?.map(detail => detail.message) || [err.message];
  }

  // API errors
  if (err.name === 'APIError') {
    error.status = err.status || 502;
    error.message = 'External API Error';
  }

  // Rate limit errors
  if (err.message && err.message.includes('Too many requests')) {
    error.status = 429;
    error.message = 'Rate limit exceeded';
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production') {
    delete error.stack;
    if (error.status === 500) {
      error.message = 'Internal Server Error';
    }
  } else {
    error.stack = err.stack;
  }

  res.status(error.status).json({ error });
};

module.exports = { errorHandler };
