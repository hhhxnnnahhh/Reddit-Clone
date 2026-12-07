import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  getProfile,
  me,
  getUsers,
  getProfileByUsername,
  getRecentCommunities,
  updateRecentCommunities,
  getViewedHistory,
  recordViewedPost,
  clearViewedHistory,
  updateAvatar,
  getSelectedChats,
  addSelectedChat,
  toggleFollowUser
} from '../controllers/users.js';

const router = express.Router();

router.get('/recent-communities', authMiddleware, getRecentCommunities);
router.post('/recent-communities', authMiddleware, updateRecentCommunities);

router.get('/history', authMiddleware, getViewedHistory);
router.post('/history', authMiddleware, recordViewedPost);
router.delete('/history', authMiddleware, clearViewedHistory);

router.get('/me', authMiddleware, me);

router.get('/selected-chats', authMiddleware, getSelectedChats);
router.post('/selected-chats', authMiddleware, addSelectedChat);
router.post('/:id/follow', authMiddleware, toggleFollowUser);
router.delete('/:id/follow', authMiddleware, toggleFollowUser);

router.get('/', getUsers); // must be the last placed route
router.get('/id/:id', getProfile);
router.post('/update-avatar', authMiddleware, updateAvatar);
router.get('/:username', getProfileByUsername); // must be the last placed route

export default router;
