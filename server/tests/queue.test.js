const request = require('supertest');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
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

describe('Queue Control API (/api/queue)', () => {
  async function issueTwoTokens(patientToken, genMedId) {
    const passwordHash = await User.hashPassword('Demo@123');
    const p2 = await User.create({
      name: 'Second Patient',
      email: 'p2@queueless.in',
      passwordHash,
      role: 'patient',
    });

    await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ departmentId: genMedId });

    await request(app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${signToken(p2)}`)
      .send({ departmentId: genMedId });
  }

  test('Staff can call next, skip, recall, and pause/resume department', async () => {
    const { patientToken, staffToken, genMed } = await seedTestEntities();
    await issueTwoTokens(patientToken, genMed._id);

    // Call Next -> A-001 becomes serving
    const next1 = await request(app)
      .post(`/api/queue/${genMed._id}/next`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(next1.statusCode).toBe(200);
    expect(next1.body.currentServing.label).toBe('A-001');
    expect(next1.body.department.currentToken).toBe(1);
    expect(next1.body.waitingQueue).toHaveLength(1);

    // Skip A-001 -> A-001 becomes skipped, A-002 becomes serving
    const skipRes = await request(app)
      .post(`/api/queue/${genMed._id}/skip`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(skipRes.statusCode).toBe(200);
    expect(skipRes.body.currentServing.label).toBe('A-002');
    expect(skipRes.body.department.skippedToday).toBe(1);

    // Recall -> A-001 is recalled back to serving
    const recallRes = await request(app)
      .post(`/api/queue/${genMed._id}/recall`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(recallRes.statusCode).toBe(200);
    expect(recallRes.body.currentServing.label).toBe('A-001');

    // Pause department -> calling next returns 400
    const pauseRes = await request(app)
      .patch(`/api/queue/${genMed._id}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'paused' });
    expect(pauseRes.statusCode).toBe(200);
    expect(pauseRes.body.status).toBe('paused');

    const blockedNext = await request(app)
      .post(`/api/queue/${genMed._id}/next`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(blockedNext.statusCode).toBe(400);

    // Resume department -> calling next works again and marks A-001 done
    const resumeRes = await request(app)
      .patch(`/api/queue/${genMed._id}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'open' });
    expect(resumeRes.statusCode).toBe(200);

    const next2 = await request(app)
      .post(`/api/queue/${genMed._id}/next`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(next2.statusCode).toBe(200);
    expect(next2.body.currentServing.label).toBe('A-002');
    expect(next2.body.department.servedToday).toBe(1);
  });
});
