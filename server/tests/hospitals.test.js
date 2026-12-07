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

describe('Hospitals & Departments Read/Error API (/api/hospitals)', () => {
  test('GET /api/hospitals lists all hospitals with nested departments', async () => {
    await seedTestEntities();

    const allRes = await request(app).get('/api/hospitals');
    expect(allRes.statusCode).toBe(200);
    expect(allRes.body).toHaveLength(2);
    expect(allRes.body[0].departments).toHaveLength(2);
    expect(allRes.body[1].departments).toHaveLength(1);
  });

  test('GET /api/hospitals/:id returns hospital details and 404 for unknown id', async () => {
    const { victoria } = await seedTestEntities();

    const okRes = await request(app).get(`/api/hospitals/${victoria._id}`);
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.name).toBe('Victoria Hospital');
    expect(Array.isArray(okRes.body.departments)).toBe(true);

    const missingRes = await request(app).get('/api/hospitals/hosp_nonexistent');
    expect(missingRes.statusCode).toBe(404);
    expect(missingRes.body.message).toBeTruthy();
  });

  test('GET /api/hospitals/:id/departments lists hospital departments and returns 404 for unknown hospital', async () => {
    const { victoria } = await seedTestEntities();

    const okRes = await request(app).get(`/api/hospitals/${victoria._id}/departments`);
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body).toHaveLength(2);

    const missingRes = await request(app).get('/api/hospitals/hosp_missing/departments');
    expect(missingRes.statusCode).toBe(404);
  });

  test('PUT & DELETE on nonexistent hospital/department return 404', async () => {
    const { adminToken, victoria } = await seedTestEntities();

    const putHosp = await request(app)
      .put('/api/hospitals/hosp_missing')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ area: 'Test' });
    expect(putHosp.statusCode).toBe(404);

    const delHosp = await request(app)
      .delete('/api/hospitals/hosp_missing')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delHosp.statusCode).toBe(404);

    const delDept = await request(app)
      .delete(`/api/hospitals/${victoria._id}/departments/dept_missing`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delDept.statusCode).toBe(404);
  });
});
