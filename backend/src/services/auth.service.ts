import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { User } from '@prisma/client';
import { logger } from '../utils/logger';

class AuthService {
  private oauth2Client: OAuth2Client;

  constructor() {
    this.oauth2Client = new OAuth2Client(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.GOOGLE_CALLBACK_URL
    );
  }

  /**
   * Generates Google OAuth 2.0 authorization redirect URL
   */
  public getGoogleAuthUrl(): string {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      logger.warn('Google OAuth credentials not configured in environment variables.');
    }

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email',
        'openid',
      ],
    });
  }

  /**
   * Handles Google OAuth callback: exchanges auth code for tokens and finds/creates user
   */
  public async handleGoogleCallback(code: string): Promise<User> {
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);

    if (!tokens.id_token) {
      throw new Error('Google ID Token was not returned by OAuth exchange');
    }

    const ticket = await this.oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      throw new Error('Invalid Google token payload');
    }

    const user = await userRepository.upsertGoogleUser({
      googleId: payload.sub,
      email: payload.email,
      name: payload.name || payload.email.split('@')[0],
      avatarUrl: payload.picture || null,
    });

    logger.info({ userId: user.id, email: user.email }, '👤 Google user authenticated successfully');
    return user;
  }

  /**
   * Development login helper for local verification without Google Cloud API setup
   */
  public async devLogin(email: string = 'developer@reachinbox.ai'): Promise<User> {
    if (!env.ENABLE_DEV_LOGIN && env.NODE_ENV === 'production') {
      throw new Error('Developer login is disabled in production environment');
    }

    const user = await userRepository.upsertGoogleUser({
      googleId: `dev-${email}`,
      email,
      name: email === 'developer@reachinbox.ai' ? 'ReachInbox Developer' : email.split('@')[0],
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    });

    return user;
  }

  public async getUserById(userId: string): Promise<User | null> {
    return userRepository.findById(userId);
  }
}

export const authService = new AuthService();
