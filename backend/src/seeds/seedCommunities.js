const mongoose = require('mongoose');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { Community } = require('../../models/Community');

const communities = [
  { name: 'programming', title: 'Programming', description: 'Discuss programming and software development.', topics: ['Technology', 'Coding'] },
  { name: 'webdev', title: 'Web Development', description: 'Frontend, backend, and full-stack development.', topics: ['Technology', 'Coding'] },
  { name: 'students', title: 'Students', description: 'Share experiences and ask for study advice.', topics: ['Books'] },
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in backend/.env.');
  await mongoose.connect(process.env.MONGO_URI);
  await Community.init();
  for (const community of communities) {
    const { name } = community;
    await Community.updateOne(
      { name: new RegExp(`^${name}$`, 'i') },
      { $setOnInsert: { ...community, url: `/community/${name}` } },
      { upsert: true },
    );
  }
  console.log('Community seed complete.');
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
