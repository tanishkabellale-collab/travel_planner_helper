export class AppError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: {
        message: 'Validation failed.',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({
      error: {
        message: 'Referenced language or category does not exist.',
      },
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      error: {
        message: 'A matching phrase already exists.',
      },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        message: 'Malformed JSON request body.',
      },
    });
  }

  const status = err?.status && Number.isInteger(err.status) ? err.status : 500;
  const message = status >= 500 ? 'Internal server error.' : err.message;

  if (status >= 500) {
    console.error('[server error]', err);
  }

  return res.status(status).json({
    error: {
      message,
      ...(err?.details ? { details: err.details } : {}),
    },
  });
}
