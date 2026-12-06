const express = require("express");
const router = express.Router();

const drafts = [
    {
        id: "draft1",
        authorId: "user1",
        title: "Learning React",
        content: "My notes about React...",
        community: "webdev",
        updatedAt: "2026-12-01"
    },
    {
        id: "draft2",
        authorId: "user1",
        title: "My first project",
        content: "I am planning to build...",
        community: "programming",
        updatedAt: "2026-12-02"
    },
    {
        id: "draft3",
        authorId: "user2",
        title: "Machine learning ideas",
        content: "Some ideas for a project...",
        community: "MachineLearning",
        updatedAt: "2026-12-03"
    }
];

const users = [
    { id: "user1", username: "SarahOssamaa" },
    { id: "user2", username: "OmarDev" },
    { id: "user3", username: "WebExplorer" }
];

router.get("/", (req, res) => {
    const username = req.query.username;

    if (!username) {
        return res.status(400).json({
            message: "Username is required"
        });
    }

    const user = users.find(
        user => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    const userDrafts = drafts.filter(
        draft => draft.authorId === user.id
    );

    res.json(userDrafts);
});

router.delete("/:draftId", (req, res) => {
    const draftId = req.params.draftId;
    const username = req.query.username;

    if (!username) {
        return res.status(400).json({
            message: "Username is required"
        });
    }

    const user = users.find(
        user => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    const draftIndex = drafts.findIndex(
        draft => draft.id === draftId && draft.authorId === user.id
    );

    if (draftIndex === -1) {
        return res.status(404).json({
            message: "Draft not found"
        });
    }

    drafts.splice(draftIndex, 1);

    res.json({
        message: "Draft deleted successfully"
    });
});

router.post("/", (req, res) => {
    const username = req.query.username;
    const { title, content, community } = req.body;

    if (!username) {
        return res.status(400).json({
            message: "Username is required"
        });
    }

    const user = users.find(
        user => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    const newDraft = {
        id: `draft${Date.now()}`,
        authorId: user.id,
        title: title || "",
        content: content || "",
        community: community || "",
        updatedAt: new Date().toISOString()
    };

    drafts.push(newDraft);

    res.status(201).json(newDraft);
});

router.put("/:draftId", (req, res) => {
    const draftId = req.params.draftId;
    const username = req.query.username;
    const { title, content, community } = req.body;

    if (!username) {
        return res.status(400).json({
            message: "Username is required"
        });
    }

    const user = users.find(
        user => user.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    const draft = drafts.find(
        draft => draft.id === draftId && draft.authorId === user.id
    );

    if (!draft) {
        return res.status(404).json({
            message: "Draft not found"
        });
    }

    draft.title = title ?? draft.title;
    draft.content = content ?? draft.content;
    draft.community = community ?? draft.community;
    draft.updatedAt = new Date().toISOString();

    res.json(draft);
});

module.exports = router;