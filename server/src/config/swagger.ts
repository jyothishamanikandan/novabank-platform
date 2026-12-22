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
  // Resolve relative to __dirname so OpenAPI specs work in both tsx dev (src/) and compiled dist/
  apis: [
    path.resolve(__dirname, '../app.{ts,js}'),
    path.resolve(__dirname, '../modules/**/*.routes.{ts,js}'),
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
