import { UserRole } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import { allowedOrigins } from '../../config/env';
import { authenticate, authorize } from '../../middlewares/auth';
import { authRateLimiter } from '../../middlewares/rateLimit';
import { validate } from '../../middlewares/validate';
import { AppError } from '../../utils/AppError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  adminCheckHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  registerHandler,
} from './auth.controller';
import { loginSchema, registerSchema } from './auth.validator';

const authRouter = Router();

const requireAllowedOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('Origin');
  if (!origin || !allowedOrigins.includes(origin)) {
    next(new AppError('Origin not allowed.', 403));
    return;
  }
  next();
};

/**
 * @openapi
 * /v1/auth/register:
 *   post:
 *     summary: Register a new simulated customer account
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password]
 *             properties:
 *               firstName: { type: string, example: "Claire" }
 *               lastName: { type: string, example: "Bennett" }
 *               email: { type: string, format: email }
 *               phone: { type: string, example: "+1-555-0142" }
 *               password: { type: string, format: password }
 *     responses:
 *       201: { description: Customer registered and signed in }
 *       400: { description: Validation error }
 *       409: { description: Email already registered }
 */
authRouter.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  asyncHandler(registerHandler)
);

/**
 * @openapi
 * /v1/auth/login:
 *   post:
 *     summary: Authenticate customer or admin and issue JWT session
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200: { description: Authenticated successfully }
 *       401: { description: Invalid email or password }
 *       403: { description: Account is suspended or closed }
 */
authRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  asyncHandler(loginHandler)
);

/**
 * @openapi
 * /v1/auth/refresh:
 *   post:
 *     summary: Rotate httpOnly refresh cookie and issue a new access token
 *     tags: [Auth]
 *     responses:
 *       200: { description: Session refreshed }
 *       401: { description: Missing, expired, or revoked refresh token }
 *       403: { description: Origin is missing or not allowed }
 */
authRouter.post('/refresh', requireAllowedOrigin, asyncHandler(refreshHandler));

/**
 * @openapi
 * /v1/auth/logout:
 *   post:
 *     summary: Revoke refresh token and clear session cookie
 *     tags: [Auth]
 *     responses:
 *       200: { description: Signed out successfully }
 *       403: { description: Origin is missing or not allowed }
 */
authRouter.post('/logout', requireAllowedOrigin, asyncHandler(logoutHandler));

/**
 * @openapi
 * /v1/auth/me:
 *   get:
 *     summary: Get the authenticated user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Current user returned }
 *       401: { description: Authentication required }
 */
authRouter.get('/me', authenticate, asyncHandler(meHandler));

/**
 * @openapi
 * /v1/auth/admin-check:
 *   get:
 *     summary: Verify ADMIN role-based authorization
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Admin role confirmed }
 *       401: { description: Authentication required }
 *       403: { description: Insufficient permissions }
 */
authRouter.get(
  '/admin-check',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(adminCheckHandler)
);

export { authRouter };
