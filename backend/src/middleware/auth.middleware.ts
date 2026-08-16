import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { AuthUser } from '../types';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = req.session?.userId;

  if (!userId) {
    res.status(401).json({
      success: false,
      error: 'Authentication required. Please log in with Google.',
    });
    return;
  }

  try {
    const user = await authService.getUserById(userId);
    if (!user) {
      req.session.destroy(() => {});
      res.status(401).json({
        success: false,
        error: 'User account no longer exists. Please log in again.',
      });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      googleId: user.googleId,
    };

    next();
  } catch (error) {
    next(error);
  }
}
