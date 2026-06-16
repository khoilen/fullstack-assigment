class AppError extends Error {
  constructor(code, message, statusCode = 400, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

function toErrorResponse(error, correlationId) {
  const statusCode = error instanceof AppError ? error.statusCode : 500;
  return {
    statusCode,
    body: {
      error: {
        code: error instanceof AppError ? error.code : 'INTERNAL_ERROR',
        message: error instanceof AppError ? error.message : 'Unexpected service error',
        details: error instanceof AppError ? error.details : undefined,
        correlationId
      }
    }
  };
}

module.exports = { AppError, toErrorResponse };
