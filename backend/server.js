import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import http from 'http';

import connectDB from './src/config/db.js';
import communitiesRoutes from './src/routes/communities.js';
import membershipsRouter from './src/routes/membershipRoute.js';
import usersRoutes from './src/routes/users.js';
import { errorHandler } from './src/middleware/errorHandler.js';

dotenv.config();
const PORT = process.env.PORT || 5001;

await connectDB();

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({
  origin: '*',
  credentials: true,
}));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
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
      userSocketMap[uid] = userSocketMap[uid].filter((sid) => sid !== socket.id);
      if (userSocketMap[uid].length === 0) {
        delete userSocketMap[uid];
      }
    }
  });
});

// Member A routes
app.use('/api/communities', communitiesRoutes);
app.use('/api/memberships', membershipsRouter);
app.use('/api/users', usersRoutes);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.send({ ok: true, now: new Date().toISOString() });
});

app.use(errorHandler);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});