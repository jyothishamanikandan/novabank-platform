import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'NovaBank REST API',
      version: '1.0.0',
      description:
        'Simulated digital banking platform API built for software engineering portfolio and interview purposes. Uses fictional customers and test balances only.',
    },
    servers: [
      {
        url: '/api',
        description: 'API base path',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Provide the short-lived JWT access token.',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Validation failed' },
            requestId: { type: 'string', format: 'uuid' },
            errors: { type: 'object', additionalProperties: true },
          },
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 10 },
            total: { type: 'integer', example: 42 },
            totalPages: { type: 'integer', example: 5 },
          },
        },
      },
    },
  },
  // Swagger uses glob paths with forward slashes. Resolve from __dirname so these
  // patterns work in both tsx development (src/) and compiled production (dist/).
  apis: [
    path.resolve(__dirname, '../app.ts').replace(/\\/g, '/'),
    path.resolve(__dirname, '../app.js').replace(/\\/g, '/'),
    path.resolve(__dirname, '../modules/**/*.routes.ts').replace(/\\/g, '/'),
    path.resolve(__dirname, '../modules/**/*.routes.js').replace(/\\/g, '/'),
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
