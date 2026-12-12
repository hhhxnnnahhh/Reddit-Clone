const mongoose = require('mongoose');

let retrying = false;

async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.log('MONGO_URI is missing in .env, so routes that need the database will not work');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      family: 4,
    });
    retrying = false;
    console.log('Connected to MongoDB');
  } catch (err) {
    console.log('Could not connect to MongoDB:', err.message);
    if (!retrying) {
      retrying = true;
      setTimeout(() => {
        retrying = false;
        connectDB();
      }, 3000);
    }
  }
}

module.exports = connectDB;
