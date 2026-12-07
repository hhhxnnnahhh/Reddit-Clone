import mongoose from 'mongoose';
import User from '../models/User.js';

export async function getViewedHistory(req, res) {
  try {
    const userId = req.userId || req.user?._id;
    const user = await User.findById(userId).lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const rawHistory = Array.isArray(user.viewedHistory) ? user.viewedHistory : [];
    let postsMap = new Map();

    if (mongoose.models.Post) {
      const postIds = rawHistory.map((item) => item.postId).filter(Boolean);
      const posts = await mongoose.models.Post.find({ _id: { $in: postIds } }).lean();
      postsMap = new Map(posts.map((p) => [p._id.toString(), p]));
    }

    const history = rawHistory.map((item) => {
      const idStr = item.postId ? item.postId.toString() : null;
      const postDoc = idStr ? (postsMap.get(idStr) || { _id: item.postId }) : null;
      return {
        post: postDoc,
        viewedAt: item.viewedAt
      };
    });

    res.status(200).json({
      history,
      posts: history.map((h) => h.post).filter(Boolean)
    });
  } catch (err) {
    console.error('Error fetching viewed history:', err);
    res.status(500).json({ message: 'Server error while fetching history' });
  }
}

export async function getProfile(req, res) {
  const user = await User.findById(req.params.id).select('-passwordHash');
  if (!user) return res.status(404).json({ message: 'Not found' });
  res.json(user);
}

export async function getProfileByUsername(req, res) {
  const { username } = req.params;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
}

export async function me(req, res) {
  const user = await User.findById(req.userId).select('-passwordHash');
  res.json(user);
}

export async function getRecentCommunities(req, res) {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId)
      .populate('recentCommunityIds')
      .exec();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const recentCommunities = user.recentCommunityIds.map((community) => ({
      _id: community._id,
      name: community.name,
      avatar: community.avatar,
      image: community.avatar,
      link: `/community/${community.name}`
    }));

    res.status(200).json(recentCommunities);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function updateRecentCommunities(req, res) {
  try {
    const { communityId } = req.body;
    const userId = req.user._id;

    await User.findByIdAndUpdate(userId, [
      {
        $set: {
          recentCommunityIds: {
            $concatArrays: [
              [communityId],
              {
                $filter: {
                  input: '$recentCommunityIds',
                  as: 'id',
                  cond: { $ne: ['$$id', communityId] }
                }
              }
            ]
          }
        }
      },
      {
        $set: {
          recentCommunityIds: { $slice: ['$recentCommunityIds', 5] }
        }
      }
    ]);

    res.status(200).json({ message: 'Recent communities updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function getUsers(req, res) {
  try {
    const users = await User.find()
      .select('-passwordHash -email')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Server error while fetching users' });
  }
}

export async function updateAvatar(req, res) {
  try {
    const userId = req.userId;
    const { avatarData } = req.body;

    if (!avatarData) {
      return res.status(400).json({ message: 'No avatar data provided' });
    }

    await User.findByIdAndUpdate(userId, {
      avatarUrl: avatarData
    });

    res.json({
      message: 'Avatar updated successfully',
      avatarUrl: avatarData
    });
  } catch (error) {
    console.error('Error updating avatar:', error);
    res.status(500).json({ message: 'Failed to update avatar' });
  }
}

export async function getSelectedChats(req, res) {
  try {
    const userId = req.userId;

    const user = await User.findById(userId)
      .populate('selectedChatUsers', '_id username avatarUrl')
      .lean();

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.status(200).json(user.selectedChatUsers || []);
  } catch (err) {
    console.error('Error fetching selected chats:', err);
    res.status(500).json({ message: 'Server error while fetching chats' });
  }
}

export async function addSelectedChat(req, res) {
  try {
    const userId = req.userId;
    const { chatUserId } = req.body;

    if (!chatUserId) {
      return res.status(400).json({ message: 'chatUserId is required' });
    }

    const user = await User.findById(userId);

    if (!user) return res.status(404).json({ message: 'User not found' });

    const alreadyExists = user.selectedChatUsers.some(
      (uid) => uid.toString() === chatUserId
    );

    if (!alreadyExists) {
      user.selectedChatUsers.push(chatUserId);
      await user.save();
    }

    res.json({ success: true, message: 'Chat user added' });
  } catch (err) {
    console.error('Error adding selected chat:', err);
    res.status(500).json({ message: 'Server error while saving chat' });
  }
}

export async function toggleFollowUser(req, res) {
  try {
    const { id: targetUserId } = req.params;
    const userId = req.userId;

    if (userId === targetUserId) {
      return res.status(400).json({ message: 'You cannot follow yourself.' });
    }

    const user = await User.findById(userId);
    const targetUser = await User.findById(targetUserId);

    if (!user || !targetUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isFollowing = user.following.includes(targetUserId);

    if (isFollowing) {
      user.following = user.following.filter((f) => f.toString() !== targetUserId);
      targetUser.followers = targetUser.followers.filter((f) => f.toString() !== userId);
    } else {
      user.following.push(targetUserId);
      targetUser.followers.push(userId);
    }

    await user.save();
    await targetUser.save();

    res.json({
      isFollowing: !isFollowing,
      followersCount: targetUser.followers.length
    });
  } catch (err) {
    console.error('Error toggling follow user:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
}

export async function recordViewedPost(req, res) {
  try {
    const userId = req.userId || req.user?._id;
    const { postId } = req.body;

    if (!postId) {
      return res.status(400).json({ message: 'postId is required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const now = new Date();
    const filtered = (user.viewedHistory || []).filter(
      (item) => item.postId.toString() !== postId.toString()
    );

    user.viewedHistory = [{ postId, viewedAt: now }, ...filtered].slice(0, 50);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Post view recorded in history',
      viewedHistory: user.viewedHistory
    });
  } catch (err) {
    console.error('Error recording viewed post:', err);
    res.status(500).json({ message: 'Server error while recording history' });
  }
}

export async function clearViewedHistory(req, res) {
  try {
    const userId = req.userId || req.user?._id;
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { viewedHistory: [] } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Viewed history cleared'
    });
  } catch (err) {
    console.error('Error clearing viewed history:', err);
    res.status(500).json({ message: 'Server error while clearing history' });
  }
}
