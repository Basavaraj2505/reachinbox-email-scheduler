import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import session from 'express-session';
import { RedisStore } from 'connect-redis';
import { env } from './config/env';
import { redis } from './config/redis';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler.middleware';

export function createApp(): express.Application {
  const app = express();

  // Trust proxy for secure cookies behind reverse proxies if in production
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  // Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow frontend dashboard scripts
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS Configuration
  app.use(
    cors({
      origin: [env.FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Request Parsers
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // Redis-backed Session Store
  const redisStore = new RedisStore({
    client: redis,
    prefix: 'reachinbox:sess:',
  });

  app.use(
    session({
      store: redisStore,
      name: 'reachinbox.sid',
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  );

  // API Routes
  app.use('/api', routes);

  // 404 Route Handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: 'API route not found',
    });
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
}
