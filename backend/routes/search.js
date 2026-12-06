
const express = require("express");
const router = express.Router();

// Temporary mock users for search
const users = [
    {
        id: "user1",
        username: "SarahOssamaa",
        displayName: "Sarah Ossama",
        avatar: "",
        bio: "Computer Engineering Student",
        karma: 1250,
        cakeDay: "September 2025",
        createdAt: "2025-09-01"
    },
    {
        id: "user2",
        username: "OmarDev",
        displayName: "Omar",
        avatar: "",
        bio: "Software Developer | React Enthusiast",
        karma: 3400,
        cakeDay: "January 2024",
        createdAt: "2024-01-15"
    },
    {
        id: "user3",
        username: "WebExplorer",
        displayName: "Web Explorer",
        avatar: "",
        bio: "Learning web development!",
        karma: 560,
        cakeDay: "March 2026",
        createdAt: "2026-03-10"
    }
];

const communities = [
    {
        id: "community1",
        name: "programming",
        title: "Programming",
        description: "A community for discussing programming, coding, and software development.",
        members: 150000
    },
    {
        id: "community2",
        name: "webdev",
        title: "Web Development",
        description: "Everything about frontend, backend, and full-stack web development.",
        members: 85000
    },
    {
        id: "community3",
        name: "MachineLearning",
        title: "Machine Learning",
        description: "Discuss machine learning, artificial intelligence, and data science.",
        members: 120000
    },
    {
        id: "community4",
        name: "students",
        title: "Students",
        description: "A place for students to share experiences, ask questions, and help each other.",
        members: 45000
    }
];

// Search users by username or display name
router.get("/users", (req, res) => {
    const query = req.query.q;

    if (!query || !query.trim()) {
        return res.json([]);
    }

    const searchText = query.trim().toLowerCase();

    const results = users.filter((user) =>
        user.username.toLowerCase().includes(searchText) ||
        user.displayName.toLowerCase().includes(searchText)
    );

    res.json(results);
});

router.get("/communities", (req, res) => {
    const query = req.query.q;

    if (!query || !query.trim()) {
        return res.json([]);
    }

    const searchText = query.trim().toLowerCase();

    const results = communities.filter(community =>
        community.name.toLowerCase().includes(searchText) ||
        community.title.toLowerCase().includes(searchText) ||
        community.description.toLowerCase().includes(searchText)
    );

    res.json(results);
});


// Temporary mock posts for general search
const posts = [
    {
        id: "post1",
        authorId: "user1",
        community: "r/webdev",
        title: "My first React project!",
        content: "Just finished building my first React application.",
        upvotes: 25,
        commentsCount: 8,
        createdAt: "2026-11-20"
    },
    {
        id: "post2",
        authorId: "user1",
        community: "r/learnprogramming",
        title: "What should I learn next?",
        content: "I'm looking for recommendations.",
        upvotes: 12,
        commentsCount: 4,
        createdAt: "2026-11-21"
    },
    {
        id: "post3",
        authorId: "user2",
        community: "r/reactjs",
        title: "Understanding React Router",
        content: "Here are some things I learned about routing.",
        upvotes: 45,
        commentsCount: 10,
        createdAt: "2026-11-22"
    },
    {
        id: "post4",
        authorId: "me-1",
        community: "r/webdev",
        title: "Building a Reddit clone for my web class",
        content: "We are building the frontend with React, Tailwind and a mock API.",
        upvotes: 18,
        commentsCount: 5,
        createdAt: "2026-11-22"
    },
    {
        id: "post5",
        authorId: "me-1",
        community: "r/reactjs",
        title: "How do you organize a React project with a team?",
        content: "We split our project into feature folders. Any tips?",
        upvotes: 9,
        commentsCount: 3,
        createdAt: "2026-11-24"
    }
];

// General search across users, communities, and posts
router.get("/", (req, res) => {
    const query = req.query.q;

    if (!query || !query.trim()) {
        return res.json({
            users: [],
            communities: [],
            posts: []
        });
    }

    const searchText = query.trim().toLowerCase();

    const matchingUsers = users.filter((user) =>
        user.username.toLowerCase().includes(searchText) ||
        user.displayName.toLowerCase().includes(searchText)
    );

    const matchingCommunities = communities.filter((community) =>
        community.name.toLowerCase().includes(searchText) ||
        community.title.toLowerCase().includes(searchText) ||
        community.description.toLowerCase().includes(searchText)
    );

    const matchingPosts = posts.filter((post) =>
        post.title.toLowerCase().includes(searchText) ||
        post.content.toLowerCase().includes(searchText) ||
        post.community.toLowerCase().includes(searchText)
    );

    res.json({
        users: matchingUsers,
        communities: matchingCommunities,
        posts: matchingPosts
    });
});


module.exports = router;
