import request from 'supertest';
import { app } from '../src/index';

describe('Health Endpoint', () => {
  it('GET /health returns 200 with correct schema', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('uptime');
    expect(res.body).toHaveProperty('version');
    expect(typeof res.body.uptime).toBe('number');
  });

  it('GET /health returns valid timestamp format', async () => {
    const res = await request(app).get('/health');
    const timestamp = new Date(res.body.timestamp);
    expect(timestamp.toString()).not.toBe('Invalid Date');
  });
});

describe('Items CRUD', () => {
  let createdItemId: string;

  it('POST /items creates an item with valid input', async () => {
    const res = await request(app)
      .post('/items')
      .send({ name: 'Test Item', description: 'A test item', quantity: 5 });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe('Test Item');
    expect(res.body.quantity).toBe(5);
    createdItemId = res.body.id;
  });

  it('POST /items rejects invalid input (missing name)', async () => {
    const res = await request(app)
      .post('/items')
      .send({ description: 'No name', quantity: 1 });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'Validation failed');
  });

  it('POST /items rejects invalid input (quantity <= 0)', async () => {
    const res = await request(app)
      .post('/items')
      .send({ name: 'Test', quantity: 0 });
    expect(res.status).toBe(400);
  });

  it('GET /items returns all items', async () => {
    const res = await request(app).get('/items');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('GET /items/:id returns specific item', async () => {
    const res = await request(app).get(`/items/${createdItemId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(createdItemId);
  });

  it('GET /items/:id returns 404 for non-existent item', async () => {
    const res = await request(app).get('/items/00000000-0000-0000-0000-000000000000');
    expect(res.status).toBe(404);
  });

  it('DELETE /items/:id deletes item', async () => {
    const res = await request(app).delete(`/items/${createdItemId}`);
    expect(res.status).toBe(204);
  });

  it('DELETE /items/:id returns 404 for already deleted item', async () => {
    const res = await request(app).delete(`/items/${createdItemId}`);
    expect(res.status).toBe(404);
  });
});

describe('Request ID Header', () => {
  it('Response includes x-request-id header', async () => {
    const res = await request(app).get('/health');
    expect(res.headers).toHaveProperty('x-request-id');
  });

  it('Custom x-request-id is echoed back', async () => {
    const customId = 'custom-request-123';
    const res = await request(app).get('/health').set('x-request-id', customId);
    expect(res.headers['x-request-id']).toBe(customId);
  });
});