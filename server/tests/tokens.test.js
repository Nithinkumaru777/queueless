const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const Department = require('../src/models/Department');
const { signToken } = require('../src/utils/jwt');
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

describe('Tokens API (/api/tokens)', () => {
  test('Issues unique sequential numbers under concurrent requests', async () => {
    const { genMed } = await seedTestEntities();
    const passwordHash = await User.hashPassword('Demo@123');

    const patients = await Promise.all(
      [1, 2, 3, 4, 5].map((i) =>
        User.create({
          name: `Patient ${i}`,
          email: `p${i}@queueless.in`,
          passwordHash,
          role: 'patient',
        })
      )
    );

    const responses = await Promise.all(
      patients.map((p) =>
        request(app)
          .post('/api/tokens')
          .set('Authorization', `Bearer ${signToken(p)}`)
          .send({ departmentId: genMed._id })
      )
    );

    responses.forEach((res) => expect(res.statusCode).toBe(201));

    const numbers = responses.map((r) => r.body.number);
    const labels = responses.map((r) => r.body.label);
    expect(new Set(numbers).size).toBe(5);
    expect(new Set(labels).size).toBe(5);
    expect(numbers.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });

  test('Enforces one active token per patient per department, allows different departments', async () => {
    const { patientToken, genMed, ortho } = await seedTestEntities();

    const first = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: genMed._id });
    expect(first.statusCode).toBe(201);

    const duplicate = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: genMed._id });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.body.message).toMatch(/already hold active token/i);

    const differentDept = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: ortho._id });
    expect(differentDept.statusCode).toBe(201);
  });

  test('Computes ETA = peopleAhead * avgServiceMins accurately', async () => {
    const { patientToken, genMed } = await seedTestEntities();
    const passwordHash = await User.hashPassword('Demo@123');

    const p2 = await User.create({
      name: 'Second Patient',
      email: 'p2@queueless.in',
      passwordHash,
      role: 'patient',
    });
    const p3 = await User.create({
      name: 'Third Patient',
      email: 'p3@queueless.in',
      passwordHash,
      role: 'patient',
    });

    const t1 = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: genMed._id });
    expect(t1.body.peopleAhead).toBe(0);
    expect(t1.body.etaMinutes).toBe(0);

    const t2 = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${signToken(p2)}`)
      .send({ departmentId: genMed._id });
    expect(t2.body.peopleAhead).toBe(1);
    expect(t2.body.etaMinutes).toBe(6);

    const t3 = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${signToken(p3)}`)
      .send({ departmentId: genMed._id });
    expect(t3.body.peopleAhead).toBe(2);
    expect(t3.body.etaMinutes).toBe(12);
  });

  test('Rejects token issuing when department is closed', async () => {
    const { patientToken, genMed } = await seedTestEntities();
    await Department.findByIdAndUpdate(genMed._id, { status: 'closed' });

    const res = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: genMed._id });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/closed/i);
  });

  test('GET /api/tokens/me and PATCH /api/tokens/:id/cancel work for owner only', async () => {
    const { patientToken, genMed } = await seedTestEntities();
    const passwordHash = await User.hashPassword('Demo@123');
    const otherUser = await User.create({
      name: 'Other Patient',
      email: 'other@queueless.in',
      passwordHash,
      role: 'patient',
    });

    const created = await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: genMed._id });

    const list = await request(app)
      .get('/api/tokens/me')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(list.statusCode).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].label).toBe('A-001');

    const forbiddenCancel = await request(app)
      .patch(`/api/tokens/${created.body._id}/cancel`)
      .set('Authorization', `Bearer ${signToken(otherUser)}`);
    expect(forbiddenCancel.statusCode).toBe(403);

    const cancelled = await request(app)
      .patch(`/api/tokens/${created.body._id}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(cancelled.statusCode).toBe(200);
    expect(cancelled.body.status).toBe('cancelled');
  });
});
