const { generateAnswer } = require("../chatbot/ragChain");

async function chat(req, res) {
  try {
    // Get the user's question from the request body
    const { question } = req.body;

    // Validate the question
    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question.",
      });
    }

    // Generate the RAG response
    const result = await generateAnswer(question.trim());

    // Send the answer and sources back to the client
    return res.status(200).json(result);

  } catch (error) {
    console.error("Chatbot error:", error.message);

    return res.status(500).json({
      message: "Failed to generate an answer.",
    });
  }
}

module.exports = {
  chat,
};