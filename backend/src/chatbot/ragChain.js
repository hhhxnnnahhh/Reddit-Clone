
const { ChatOllama } = require("@langchain/ollama");
const { ChatPromptTemplate } = require("@langchain/core/prompts");
const { StringOutputParser } = require("@langchain/core/output_parsers");

const { retrievePosts } = require("./retriever");

// Initialize the language model
const model = new ChatOllama({
  model: "qwen3:8b",
  baseUrl: "http://localhost:11434",
  temperature: 0,
});

// Define the prompt
const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a helpful Reddit assistant.

Answer the user's question using ONLY the provided Reddit posts.

If the posts do not contain enough information to answer,
clearly say that there is insufficient information in the available Reddit discussions.

Do not invent information or claim that a post says something it does not.`,
  ],
  [
    "human",
    `Retrieved Reddit posts:

{context}

User question:
{question}`,
  ],
]);

const parser = new StringOutputParser();

// Connect the prompt, model, and parser
const chain = prompt.pipe(model).pipe(parser);

// Generate an answer using retrieved posts

async function generateAnswer(question) {
  // Step 1: Retrieve relevant posts
  const posts = await retrievePosts(question);

  // Step 2: Check whether any relevant posts were found
  if (posts.length === 0) {
    return {
      answer: "I couldn't find relevant Reddit discussions to answer your question.",
      sources: [],
    };
  }

  // Step 3: Prepare context
  const context = posts
    .map((post) => `Title: ${post.title}\nContent: ${post.content}`)
    .join("\n\n");

  // Step 4: Generate an answer using the retrieved context
  const answer = await chain.invoke({
    context,
    question,
  });

  // Step 5: Return answer and sources
  return {
    answer,
    sources: posts.map((post) => ({
      id: post.id,
      title: post.title,
      community: post.community,
    })),
  };
}


module.exports = {
  generateAnswer,
};
