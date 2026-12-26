import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { checkDatabaseConnection } from './config/dbHealth';
import { allowedOrigins, env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { requestIdMiddleware } from './middlewares/requestId';
import { authRouter } from './modules/auth/auth.routes';
import { accountsRouter } from './modules/accounts/accounts.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { transactionsRouter } from './modules/transactions/transactions.routes';
import { beneficiariesRouter } from './modules/beneficiaries/beneficiaries.routes';
import { transfersRouter } from './modules/transfers/transfers.routes';
import { cardsRouter } from './modules/cards/cards.routes';

export function createApp() {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  /**
   * @openapi
   * /health:
   *   get:
   *     summary: API health check
   *     tags: [System]
   *     responses:
   *       200:
   *         description: Service is running
   */
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        service: 'NovaBank API',
        status: 'ok',
        environment: env.NODE_ENV,
        simulationMode: true,
        timestamp: new Date().toISOString(),
      },
    });
  });

  /**
   * @openapi
   * /health/db:
   *   get:
   *     summary: PostgreSQL database connectivity check
   *     tags: [System]
   *     responses:
   *       200:
   *         description: Database connection succeeded
   *       503:
   *         description: Database is unreachable
   */
  app.get('/api/health/db', async (_req, res) => {
    const status = await checkDatabaseConnection();
    res.status(status.connected ? 200 : 503).json({
      success: status.connected,
      data: status,
    });
  });

  app.get('/api/docs.json', (_req, res) => {
    res.status(200).json(swaggerSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Feature routes under /api/v1/*
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/accounts', accountsRouter);
  app.use('/api/v1/dashboard', dashboardRouter);
  app.use('/api/v1/transactions', transactionsRouter);
  app.use('/api/v1/beneficiaries', beneficiariesRouter);
  app.use('/api/v1/transfers', transfersRouter);
  app.use('/api/v1/cards', cardsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
