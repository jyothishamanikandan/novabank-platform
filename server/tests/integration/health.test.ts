import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

const mockCheckDb = vi.hoisted(() => vi.fn());
vi.mock('../../src/config/dbHealth', () => ({
  checkDatabaseConnection: mockCheckDb,
}));

import { createApp } from '../../src/app';

const app = createApp();

describe('system endpoints', () => {
  it('GET /api/health returns service status and request id', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('NovaBank API');
    expect(res.body.data.simulationMode).toBe(true);
  });

  it('GET /api/docs.json returns OpenAPI 3 specification', async () => {
    const res = await request(app).get('/api/docs.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toBe('NovaBank REST API');
    expect(res.body.paths['/health/db']).toBeDefined();
  });

  it('GET /api/health/db responds gracefully with database status', async () => {
    mockCheckDb.mockResolvedValueOnce({ connected: false, error: 'Connection refused' });
    const down = await request(app).get('/api/health/db');
    expect(down.status).toBe(503);
    expect(down.body.data.connected).toBe(false);

    mockCheckDb.mockResolvedValueOnce({ connected: true, latencyMs: 4 });
    const up = await request(app).get('/api/health/db');
    expect(up.status).toBe(200);
    expect(up.body.data.connected).toBe(true);
  });

  it('returns structured 404 envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Route not found');
    expect(res.body.requestId).toBeDefined();
  });
});
