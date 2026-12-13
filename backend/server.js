
const express = require('express');
const dotenv = require('dotenv');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config();

const connectDB = require('./db');
const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.set('trust proxy', 1);
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// FRONTEND_URL = the website address(es) allowed to call this API, separated by commas.
// If it is not set (local development), any localhost page is allowed.
const frontendUrls = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (frontendUrls.includes(origin)) return true;
  return frontendUrls.length === 0 && /^http:\/\/localhost:\d+$/.test(origin);
}

const corsOrigin = (origin, callback) => callback(null, isAllowedOrigin(origin));

app.use(cors({
  origin: corsOrigin,
  credentials: true,
}));

// Routes
const userRoutes = require('./routes/users');
const searchRoutes = require('./routes/search');
const draftRoutes = require('./routes/drafts');
const authRoutes = require('./routes/auth');
const meRoutes = require('./routes/me');
const notificationRoutes = require('./routes/notifications');
const communityPostsRoutes = require('./routes/communityPosts');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/commentRoutes');
const summaryRoutes = require('./routes/summaryRoutes');
const historyRoutes = require('./routes/history');
const communitiesRoutes = require('./routes/communities');
const membershipsRouter = require('./routes/memberships');
const reportRoutes = require('./routes/reports');
const modDashboardRoutes = require('./routes/modDashboard');
const communityAnalyticsRoutes = require('./routes/communityAnalytics');

const chatbotRoutes = require('./src/routes/chatbot');
const { startAutoIndex } = require('./src/chatbot/autoIndex');
const { startBanCheck } = require('./services/banService');
const chatRoutes = require('./routes/chat');
const customFeedRoutes = require('./routes/customFeeds');

app.use('/api/search', searchRoutes);
app.use('/api/drafts', draftRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/me/history', historyRoutes);
app.use('/api/users/history', historyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/me', meRoutes);
app.use('/api/communities/:name/mod', modDashboardRoutes);
app.use('/api/communities/:name', communityAnalyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/communities', communityPostsRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/posts', summaryRoutes);
app.use('/api/reports', reportRoutes);

app.use('/api/communities', communitiesRoutes);
app.use('/api/memberships', membershipsRouter);

app.use('/api/chatbot', chatbotRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/custom-feeds', customFeedRoutes);

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/', (req, res) => {
  res.send({ ok: true, now: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err);

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
  });
});

// HTTP server and Socket.IO
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
});

const userSocketMap = {};

io.on('connection', (socket) => {
  socket.on('register', (userId) => {
    if (!userSocketMap[userId]) {
      userSocketMap[userId] = [];
    }

    if (!userSocketMap[userId].includes(socket.id)) {
      userSocketMap[userId].push(socket.id);
    }
  });

  socket.on('disconnect', () => {
    for (const uid in userSocketMap) {
      userSocketMap[uid] = userSocketMap[uid].filter(
        (sid) => sid !== socket.id
      );

      if (userSocketMap[uid].length === 0) {
        delete userSocketMap[uid];
      }
    }
  });
});

connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      startAutoIndex();
      startBanCheck();
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
