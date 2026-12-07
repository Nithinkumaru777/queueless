const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Hospital = require('../src/models/Hospital');
const Department = require('../src/models/Department');
const User = require('../src/models/User');
const { signToken } = require('../src/utils/jwt');

let mongoServer;

async function connectTestDB() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'queueless_test_secret_key';
  process.env.CLIENT_URL = 'http://localhost:5173';

  mongoServer = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  await Promise.all([
    Hospital.syncIndexes(),
    Department.syncIndexes(),
    User.syncIndexes(),
  ]);
}

async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function closeTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
}

async function seedTestEntities() {
  const victoria = await Hospital.create({
    _id: 'hosp_victoria',
    name: 'Victoria Hospital',
    area: 'KR Market',
    address: 'Fort Rd, Bengaluru',
    code: 'BLR-VH-01',
  });

  const bowring = await Hospital.create({
    _id: 'hosp_bowring',
    name: 'Bowring & Lady Curzon Hospital',
    area: 'Shivajinagar',
    address: 'Lady Curzon Rd, Bengaluru',
    code: 'BLR-BLC-02',
  });

  const genMed = await Department.create({
    _id: 'dept_vic_gen',
    hospital: victoria._id,
    name: 'General Medicine',
    prefix: 'A',
    room: 'OPD Block A - Room 101',
    avgServiceMins: 6,
    status: 'open',
  });

  const ortho = await Department.create({
    _id: 'dept_vic_ortho',
    hospital: victoria._id,
    name: 'Orthopaedics',
    prefix: 'B',
    room: 'OPD Block B - Room 202',
    avgServiceMins: 8,
    status: 'open',
  });

  const bowringEnt = await Department.create({
    _id: 'dept_bow_ent',
    hospital: bowring._id,
    name: 'ENT',
    prefix: 'C',
    room: 'ENT Wing - Room 105',
    avgServiceMins: 5,
    status: 'open',
  });

  const passwordHash = await User.hashPassword('Demo@123');

  const patient = await User.create({
    name: 'Asha Patient',
    email: 'patient@queueless.in',
    phone: '9845012345',
    passwordHash,
    role: 'patient',
  });

  const staffVictoria = await User.create({
    name: 'Dr. Ramesh Staff',
    email: 'staff@queueless.in',
    phone: '9845054321',
    passwordHash,
    role: 'staff',
    hospital: victoria._id,
  });

  const admin = await User.create({
    name: 'QueueLess Admin',
    email: 'admin@queueless.in',
    phone: '9845099999',
    passwordHash,
    role: 'admin',
  });

  return {
    victoria,
    bowring,
    genMed,
    ortho,
    bowringEnt,
    patient,
    staffVictoria,
    admin,
    patientToken: signToken(patient),
    staffToken: signToken(staffVictoria),
    adminToken: signToken(admin),
  };
}

module.exports = {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  seedTestEntities,
};
