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

describe('Role-Based Access Control & Hospital Scope', () => {
  test('Patient is blocked (403) from staff queue routes and admin routes', async () => {
    const { patientToken, genMed } = await seedTestEntities();

    const queueRes = await request(app)
      .get(`/api/queue/${genMed._id}`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(queueRes.statusCode).toBe(403);

    const nextRes = await request(app)
      .post(`/api/queue/${genMed._id}/next`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(nextRes.statusCode).toBe(403);

    const adminUsers = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(adminUsers.statusCode).toBe(403);

    const adminStats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(adminStats.statusCode).toBe(403);

    const createHosp = await request(app)
      .post('/api/hospitals')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ name: 'Test Hosp', area: 'Indiranagar' });
    expect(createHosp.statusCode).toBe(403);
  });

  test('Staff is blocked (403) from admin routes', async () => {
    const { staffToken } = await seedTestEntities();

    const adminUsers = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(adminUsers.statusCode).toBe(403);

    const createHosp = await request(app)
      .post('/api/hospitals')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ name: 'Test Hosp', area: 'Indiranagar' });
    expect(createHosp.statusCode).toBe(403);
  });

  test('Staff is allowed on own hospital queue but blocked (403) from another hospital', async () => {
    const { staffToken, genMed, bowringEnt } = await seedTestEntities();

    const ownRes = await request(app)
      .get(`/api/queue/${genMed._id}`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(ownRes.statusCode).toBe(200);

    const otherQueue = await request(app)
      .get(`/api/queue/${bowringEnt._id}`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(otherQueue.statusCode).toBe(403);

    const otherNext = await request(app)
      .post(`/api/queue/${bowringEnt._id}/next`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(otherNext.statusCode).toBe(403);
  });

  test('Staff cannot issue patient tokens (403)', async () => {
    const { staffToken, genMed } = await seedTestEntities();

    const res = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ departmentId: genMed._id });
    expect(res.statusCode).toBe(403);
  });

  test('Admin can access admin routes and any hospital queue', async () => {
    const { adminToken, bowringEnt } = await seedTestEntities();

    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(usersRes.statusCode).toBe(200);

    const bowringQueue = await request(app)
      .get(`/api/queue/${bowringEnt._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bowringQueue.statusCode).toBe(200);
  });
});
