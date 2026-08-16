import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  logger.error(
    {
      method: req.method,
      url: req.originalUrl,
      status,
      message,
      stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
    },
    '❌ Unhandled Error'
  );

  res.status(status).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}
