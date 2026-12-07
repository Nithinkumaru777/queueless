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

describe('Admin CRUD, Public Board & Validation', () => {
  test('Admin can create, update, and delete hospitals and departments', async () => {
    const { adminToken } = await seedTestEntities();

    const createHosp = await request(app)
      .post('/api/hospitals')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'KC General Test',
        area: 'Malleshwaram',
        address: '89 Police Station Rd',
      });
    expect(createHosp.statusCode).toBe(201);
    const hospId = createHosp.body._id;

    const updateHosp = await request(app)
      .put(`/api/hospitals/${hospId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ area: 'Malleshwaram West' });
    expect(updateHosp.statusCode).toBe(200);
    expect(updateHosp.body.area).toBe('Malleshwaram West');

    const createDept = await request(app)
      .post(`/api/hospitals/${hospId}/departments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Paediatrics',
        prefix: 'P',
        avgServiceMins: 7,
      });
    expect(createDept.statusCode).toBe(201);
    const deptId = createDept.body._id;
    expect(createDept.body.prefix).toBe('P');

    const updateDept = await request(app)
      .put(`/api/hospitals/${hospId}/departments/${deptId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ avgServiceMins: 10 });
    expect(updateDept.statusCode).toBe(200);
    expect(updateDept.body.avgServiceMins).toBe(10);

    const delDept = await request(app)
      .delete(`/api/hospitals/${hospId}/departments/${deptId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delDept.statusCode).toBe(200);

    const delHosp = await request(app)
      .delete(`/api/hospitals/${hospId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delHosp.statusCode).toBe(200);
  });

  test('Admin can create staff, list users, and delete non-self users', async () => {
    const { adminToken, admin, victoria } = await seedTestEntities();

    const createStaff = await request(app)
      .post('/api/admin/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Nurse Kavitha',
        email: 'kavitha@queueless.in',
        password: 'Password@123',
        hospitalId: victoria._id,
      });
    expect(createStaff.statusCode).toBe(201);
    expect(createStaff.body.role).toBe('staff');
    expect(createStaff.body.hospital._id).toBe(victoria._id);

    const selfDel = await request(app)
      .delete(`/api/admin/users/${admin._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(selfDel.statusCode).toBe(400);

    const delStaff = await request(app)
      .delete(`/api/admin/users/${createStaff.body._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delStaff.statusCode).toBe(200);
  });

  test('Admin stats and public board return expected contract shapes', async () => {
    const { adminToken, victoria } = await seedTestEntities();

    const stats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(stats.statusCode).toBe(200);
    expect(stats.body.totals).toBeDefined();
    expect(Array.isArray(stats.body.avgWaitByHospital)).toBe(true);
    expect(Array.isArray(stats.body.departmentLoad)).toBe(true);
    expect(Array.isArray(stats.body.tokensByHour)).toBe(true);

    const board = await request(app).get(`/api/public/board/${victoria._id}`);
    expect(board.statusCode).toBe(200);
    expect(board.body.hospital._id).toBe(victoria._id);
    expect(Array.isArray(board.body.departments)).toBe(true);
  });

  test('Validation errors return 400 with { message }', async () => {
    const { adminToken, victoria } = await seedTestEntities();

    const badDept = await request(app)
      .post(`/api/hospitals/${victoria._id}/departments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: '', prefix: 'TOO_LONG' });
    expect(badDept.statusCode).toBe(400);
    expect(badDept.body.message).toBeTruthy();
  });
});
