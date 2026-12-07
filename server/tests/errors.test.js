const request = require('supertest');
const { createApp } = require('../src/app');
const {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  seedTestEntities,
} = require('./setup');

const app = createApp();

beforeAll(async () => {
  await connectTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe('Health, 404, Auth Token & Central Error Handler', () => {
  test('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('queueless-server');
  });

  test('Unknown route returns 404 JSON { message }', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.statusCode).toBe(404);
    expect(res.body.message).toMatch(/not found/i);
  });

  test('Malformed or invalid JWT returns 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBeTruthy();
  });

  test('Invalid ObjectId on token cancel returns 400/404 cleanly without crashing', async () => {
    const { patientToken } = await seedTestEntities();
    const res = await request(app)
      .patch('/api/tokens/not-a-valid-object-id/cancel')
      .set('Authorization', `Bearer ${patientToken}`);
    expect([400, 404]).toContain(res.statusCode);
    expect(res.body.message).toBeTruthy();
  });
});
