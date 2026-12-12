
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config();

const { User } = require('./models/User');
const { Community } = require('./models/Community');
const { Membership } = require('./models/Membership');
const { Post } = require('./models/Post');
const { Comment } = require('./models/Comment');
const { Vote } = require('./models/Vote');
const { CommentVote } = require('./models/CommentVote');

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing project data before inserting the seed dataset.
    await Promise.all([
      User.deleteMany({}),
      Community.deleteMany({}),
      Membership.deleteMany({}),
      Post.deleteMany({}),
      Comment.deleteMany({}),
      Vote.deleteMany({}),
      CommentVote.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash('Reddit123!', 10);

    const users = await User.insertMany([
      {
        username: 'hanna_dev',
        email: 'hanna@example.com',
        passwordHash,
        displayName: 'Hanna',
        bio: 'Computer and AI engineering student.',
        interests: ['AI', 'Programming', 'Technology'],
      },
      {
        username: 'alex_codes',
        email: 'alex@example.com',
        passwordHash,
        displayName: 'Alex',
        bio: 'Full-stack developer who loves building things.',
        interests: ['JavaScript', 'Web Development'],
      },
      {
        username: 'sara_ai',
        email: 'sara@example.com',
        passwordHash,
        displayName: 'Sara',
        bio: 'Exploring machine learning and AI.',
        interests: ['Machine Learning', 'Python', 'AI'],
      },
      {
        username: 'omar_gamer',
        email: 'omar@example.com',
        passwordHash,
        displayName: 'Omar',
        bio: 'Gaming, tech and everything in between.',
        interests: ['Gaming', 'Technology'],
      },
      {
        username: 'mariam_reads',
        email: 'mariam@example.com',
        passwordHash,
        displayName: 'Mariam',
        bio: 'Books, productivity and student life.',
        interests: ['Books', 'Productivity'],
      },
    ]);

    const [hanna, alex, sara, omar, mariam] = users;

    const communities = await Community.insertMany([
      {
        name: 'programming',
        title: 'Programming',
        description: 'A place to discuss programming, software development and coding.',
        createdBy: alex._id,
        topics: ['Coding', 'Software', 'Development'],
      },
      {
        name: 'artificialintelligence',
        title: 'Artificial Intelligence',
        description: 'Discuss AI, machine learning, deep learning and research.',
        createdBy: sara._id,
        topics: ['AI', 'Machine Learning', 'Deep Learning'],
      },
      {
        name: 'studentlife',
        title: 'Student Life',
        description: 'University experiences, study tips and student discussions.',
        createdBy: hanna._id,
        topics: ['University', 'Studying', 'Productivity'],
      },
    ]);

    const [programming, ai, studentlife] = communities;

    const membershipData = [
      [programming, alex, 'moderator'],
      [programming, hanna, 'member'],
      [programming, sara, 'member'],
      [programming, omar, 'member'],
      [ai, sara, 'moderator'],
      [ai, hanna, 'member'],
      [ai, alex, 'member'],
      [ai, mariam, 'member'],
      [studentlife, hanna, 'moderator'],
      [studentlife, mariam, 'member'],
      [studentlife, omar, 'member'],
      [studentlife, alex, 'member'],
    ];

    await Membership.insertMany(
      membershipData.map(([community, user, role]) => ({
        communityId: community._id,
        userId: user._id,
        role,
      }))
    );

    for (const community of communities) {
      community.membersCount = membershipData.filter(
        ([memberCommunity]) =>
          memberCommunity._id.equals(community._id)
      ).length;

      await community.save();
    }

    const postData = [
      {
        title: 'What JavaScript concept took you the longest to understand?',
        content: 'For me, closures were confusing at first. What about you?',
        authorId: alex._id,
        communityId: programming._id,
        communityName: programming.name,
      },
      {
        title: 'Share your favorite VS Code extensions',
        content: 'Looking for extensions that actually improve productivity. What do you recommend?',
        authorId: hanna._id,
        communityId: programming._id,
        communityName: programming.name,
      },
      {
        title: 'How do you organize a full-stack project?',
        content: 'I want to keep my frontend and backend maintainable as the project grows.',
        authorId: omar._id,
        communityId: programming._id,
        communityName: programming.name,
      },
      {
        title: 'What is the difference between RAG and fine-tuning?',
        content: 'I understand the basic definitions, but when would you choose one over the other?',
        authorId: sara._id,
        communityId: ai._id,
        communityName: ai.name,
      },
      {
        title: 'Building a local AI chatbot with Ollama',
        content: 'Has anyone tried combining Ollama, embeddings and a vector database for a RAG application?',
        authorId: hanna._id,
        communityId: ai._id,
        communityName: ai.name,
      },
      {
        title: 'Which ML evaluation metrics matter most?',
        content: 'Accuracy is not always enough. How do you decide which metrics to prioritize?',
        authorId: alex._id,
        communityId: ai._id,
        communityName: ai.name,
      },
      {
        title: 'How do you balance university and personal projects?',
        content: 'I have several deadlines and still want to build my portfolio. How do you manage your time?',
        authorId: hanna._id,
        communityId: studentlife._id,
        communityName: studentlife.name,
      },
      {
        title: 'Best study techniques for technical subjects?',
        content: 'Do you prefer solving problems, summarizing notes, flashcards or teaching someone else?',
        authorId: mariam._id,
        communityId: studentlife._id,
        communityName: studentlife.name,
      },
    ];

    const posts = await Post.insertMany(postData);

    const commentData = [
      [posts[0], sara, null, 'Closures and the event loop were definitely the hardest for me.'],
      [posts[0], hanna, null, 'Understanding scope helped me a lot with closures.'],
      [posts[0], alex, null, 'Practice with small examples makes a huge difference.'],
      [posts[1], omar, null, 'ESLint, Prettier and GitLens are my essentials.'],
      [posts[1], mariam, null, 'I also recommend Error Lens. It makes errors easier to spot.'],
      [posts[2], hanna, null, 'I usually separate routes, controllers, models and services.'],
      [posts[3], alex, null, 'RAG is useful when the knowledge changes frequently.'],
      [posts[3], sara, null, 'Exactly. Fine-tuning is more about adapting model behavior.'],
      [posts[4], omar, null, 'A local setup is great for experimenting without API costs.'],
      [posts[4], sara, null, 'Make sure your embedding model and vector dimensions match.'],
      [posts[5], mariam, null, 'For imbalanced datasets, precision, recall and F1 are important.'],
      [posts[6], alex, null, 'I set small weekly goals instead of trying to do everything at once.'],
      [posts[7], hanna, null, 'Solving past questions is the most effective for me.'],
    ];

    const comments = await Comment.insertMany(
      commentData.map(([post, author, parentCommentId, content]) => ({
        postId: post._id,
        authorId: author._id,
        parentCommentId,
        content,
      }))
    );

    // Add a nested reply.
    const reply = await Comment.create({
      postId: posts[0]._id,
      authorId: omar._id,
      parentCommentId: comments[0]._id,
      content: 'Same here! The event loop finally clicked after visualizing it.',
    });

    for (const post of posts) {
      post.commentsCount = await Comment.countDocuments({
        postId: post._id,
        isDeleted: false,
      });
      await post.save();
    }

    const voteData = [
      [hanna, posts[0], 1],
      [sara, posts[0], 1],
      [omar, posts[0], -1],
      [alex, posts[1], 1],
      [sara, posts[1], 1],
      [hanna, posts[2], 1],
      [alex, posts[3], 1],
      [hanna, posts[3], 1],
      [mariam, posts[4], 1],
      [sara, posts[4], 1],
      [omar, posts[5], -1],
      [hanna, posts[6], 1],
      [mariam, posts[7], 1],
    ];

    await Vote.insertMany(
      voteData.map(([user, post, value]) => ({
        userId: user._id,
        postId: post._id,
        value,
      }))
    );

    for (const post of posts) {
      const votes = voteData.filter(
        ([, votedPost]) => votedPost._id.equals(post._id)
      );

      post.upvotes = votes.filter(([, , value]) => value === 1).length;
      post.downvotes = votes.filter(([, , value]) => value === -1).length;

      await post.save();
    }

    await CommentVote.insertMany([
      { userId: hanna._id, commentId: comments[0]._id, value: 1 },
      { userId: alex._id, commentId: comments[0]._id, value: 1 },
      { userId: sara._id, commentId: comments[3]._id, value: 1 },
      { userId: omar._id, commentId: comments[6]._id, value: -1 },
      { userId: mariam._id, commentId: reply._id, value: 1 },
    ]);

    console.log('\nSeed completed successfully!');
    console.log(`Users: ${users.length}`);
    console.log(`Communities: ${communities.length}`);
    console.log(`Memberships: ${membershipData.length}`);
    console.log(`Posts: ${posts.length}`);
    console.log(`Comments and replies: ${comments.length + 1}`);
    console.log(`Post votes: ${voteData.length}`);
    console.log('Comment votes: 5');
    console.log('\nShared test password: Reddit123!');
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
