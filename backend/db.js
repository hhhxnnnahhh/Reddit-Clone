const mongoose = require('mongoose');

let retrying = false;

async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing in .env');
  }

  try {
      await mongoose.connect(process.env.MONGO_URI, {
        dbName: 'reddit_clone',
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