
const express = require("express");
const router = express.Router();

// Temporary mock users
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

// GET a user's public profile by username
router.get("/:username", (req, res) => {
    const username = req.params.username;

    const user = users.find(
        (user) => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    res.json(user);
});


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


const comments = [
    {
        id: "comment1",
        authorId: "user1",
        postId: "post3",
        content: "This explanation of React Router was really helpful!",
        createdAt: "2026-11-23"
    },
    {
        id: "comment2",
        authorId: "user1",
        postId: "post3",
        content: "I finally understand how routes work now.",
        createdAt: "2026-11-24"
    },
    {
        id: "comment3",
        authorId: "user2",
        postId: "post1",
        content: "Great work on your first project!",
        createdAt: "2026-11-22"
    },
    {
        id: "comment4",
        authorId: "me-1",
        postId: "post3",
        content: "Thanks for the routing explanation, it helped with our class project.",
        createdAt: "2026-11-23"
    },
    {
        id: "comment5",
        authorId: "me-1",
        postId: "post1",
        content: "Congrats on finishing your first React app!",
        createdAt: "2026-11-24"
    }
];


router.get("/:username/posts", (req, res) => {
    const username = req.params.username;

    const user = users.find(
        (user) => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    const userPosts = posts.filter(
        (post) => post.authorId === user.id
    );

    res.json(userPosts);
});


router.get("/:username/comments", (req, res) => {
    const username = req.params.username;

    const user = users.find(
        (user) => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    const userComments = comments.filter(
        (comment) => comment.authorId === user.id
    );

    res.json(userComments);
});




module.exports = router;
