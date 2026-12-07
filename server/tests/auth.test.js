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

describe('Auth API (/api/auth)', () => {
  test('POST /api/auth/register creates a patient account and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Kiran Kumar',
      email: 'kiran@example.com',
      phone: '9880011223',
      password: 'Password@123',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: 'Kiran Kumar',
      email: 'kiran@example.com',
      role: 'patient',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    await seedTestEntities();
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'patient@queueless.in',
      password: 'Password@123',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('POST /api/auth/register returns 400 on invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBeTruthy();
  });

  test('POST /api/auth/login succeeds with valid credentials', async () => {
    await seedTestEntities();
    const res = await request(app).post('/api/auth/login').send({
      email: 'staff@queueless.in',
      password: 'Demo@123',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('staff');
    expect(res.body.user.hospital._id).toBe('hosp_victoria');
  });

  test('POST /api/auth/login rejects wrong password with 401', async () => {
    await seedTestEntities();
    const res = await request(app).post('/api/auth/login').send({
      email: 'patient@queueless.in',
      password: 'WrongPassword!',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/invalid/i);
  });

  test('GET /api/auth/me returns current user for valid token and 401 without token', async () => {
    const { patientToken } = await seedTestEntities();

    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.statusCode).toBe(401);

    const auth = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(auth.statusCode).toBe(200);
    expect(auth.body.user.email).toBe('patient@queueless.in');
  });
});
