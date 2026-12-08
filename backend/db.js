const mongoose = require('mongoose');

async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.log('MONGO_URI is missing in .env, so routes that need the database will not work');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.log('Could not connect to MongoDB:', err.message);
  }
}

module.exports = connectDB;
