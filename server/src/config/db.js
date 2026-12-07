const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI environment variable is required.');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`[QueueLess DB] Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name})`);
  return mongoose.connection;
}

module.exports = { connectDB };
