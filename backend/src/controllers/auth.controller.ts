import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { env } from '../config/env';
import { logger } from '../utils/logger';

class AuthController {
  /**
   * Redirect to Google OAuth consent screen
   * GET /api/auth/google
   */
  public googleLogin = (_req: Request, res: Response): void => {
    try {
      const url = authService.getGoogleAuthUrl();
      res.redirect(url);
    } catch (error) {
      logger.error({ error }, 'Failed to generate Google auth URL');
      res.redirect(`${env.FRONTEND_URL}/login?error=oauth_init_failed`);
    }
  };

  /**
   * Handle Google OAuth Callback
   * GET /api/auth/google/callback
   */
  public googleCallback = async (
    req: Request,
    res: Response,
    _next: NextFunction
  ): Promise<void> => {
    const { code, error } = req.query;

    if (error) {
      logger.error({ error }, 'Google OAuth callback error');
      res.redirect(`${env.FRONTEND_URL}/login?error=${encodeURIComponent(String(error))}`);
      return;
    }

    if (!code || typeof code !== 'string') {
      res.redirect(`${env.FRONTEND_URL}/login?error=missing_auth_code`);
      return;
    }

    try {
      const user = await authService.handleGoogleCallback(code);
      req.session.userId = user.id;

      req.session.save((err) => {
        if (err) {
          logger.error({ err }, 'Error saving session during Google callback');
          res.redirect(`${env.FRONTEND_URL}/login?error=session_save_failed`);
          return;
        }
        res.redirect(`${env.FRONTEND_URL}/dashboard`);
      });
    } catch (err: any) {
      logger.error({ err: err.message }, 'Failed to verify Google OAuth callback');
      res.redirect(`${env.FRONTEND_URL}/login?error=${encodeURIComponent(err.message || 'auth_failed')}`);
    }
  };

  /**
   * Get Current Authenticated User
   * GET /api/auth/me
   */
  public getMe = (req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  };

  /**
   * Invalidate session and logout
   * POST /api/auth/logout
   */
  public logout = (req: Request, res: Response, next: NextFunction): void => {
    req.session.destroy((err) => {
      if (err) {
        return next(err);
      }
      res.clearCookie('reachinbox.sid', {
        path: '/',
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
      });
      res.status(200).json({
        success: true,
        message: 'Logged out successfully',
      });
    });
  };

  /**
   * Dev Login for local testing/verification
   * POST /api/auth/dev-login
   */
  public devLogin = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const email = req.body?.email || 'developer@reachinbox.ai';
      const user = await authService.devLogin(email);

      req.session.userId = user.id;
      req.session.save((err) => {
        if (err) return next(err);
        res.status(200).json({
          success: true,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            avatarUrl: user.avatarUrl,
            googleId: user.googleId,
          },
        });
      });
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
