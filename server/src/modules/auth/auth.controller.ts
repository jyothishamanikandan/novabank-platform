import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import {
  getCurrentUserProfile,
  loginUser,
  logoutUser,
  refreshUserSession,
  registerCustomer,
} from './auth.service';
import type { LoginInput, RegisterInput } from './auth.validator';

export const REFRESH_COOKIE_NAME = 'novabank_refresh_token';

function buildRefreshCookieOptions(expiresAt?: Date): CookieOptions {
  return {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/v1/auth',
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

function getSessionMeta(req: Request) {
  return {
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  };
}

export async function registerHandler(req: Request, res: Response): Promise<void> {
  const input = req.body as RegisterInput;
  const session = await registerCustomer(input, getSessionMeta(req));

  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    buildRefreshCookieOptions(session.refreshTokenExpiresAt)
  );

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      user: session.user,
      accessToken: session.accessToken,
    },
  });
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const input = req.body as LoginInput;
  const session = await loginUser(input, getSessionMeta(req));

  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    buildRefreshCookieOptions(session.refreshTokenExpiresAt)
  );

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      user: session.user,
      accessToken: session.accessToken,
    },
  });
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const session = await refreshUserSession(token, getSessionMeta(req));

  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    buildRefreshCookieOptions(session.refreshTokenExpiresAt)
  );

  res.status(200).json({
    success: true,
    data: {
      user: session.user,
      accessToken: session.accessToken,
    },
  });
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await logoutUser(token, req.user?.id, getSessionMeta(req));

  res.clearCookie(REFRESH_COOKIE_NAME, buildRefreshCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export async function meHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }
  const user = await getCurrentUserProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
}

export async function adminCheckHandler(req: Request, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    data: {
      message: 'Admin authorization verified.',
      role: req.user?.role,
    },
  });
}
