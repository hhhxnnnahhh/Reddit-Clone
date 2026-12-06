const express = require("express");
const cors = require("cors");
require("dotenv").config();

const userRoutes = require("./routes/users");
const searchRoutes = require("./routes/search");
const draftRoutes = require("./routes/drafts");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/drafts", draftRoutes);

app.use("/api/users", userRoutes);
app.use("/api/search", searchRoutes);

app.get("/", (req, res) => {
    res.send("Reddit Clone API is running!");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});