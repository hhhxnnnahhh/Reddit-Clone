const { ChatOllama } = require("@langchain/ollama");
const { ChatPromptTemplate } = require("@langchain/core/prompts");
const { StringOutputParser } = require("@langchain/core/output_parsers");

const { retrievePosts } = require("./retriever");

// Initialize the language model (think: false makes answers much faster)
const model = new ChatOllama({
  model: "qwen3:8b",
  baseUrl: "http://localhost:11434",
  temperature: 0,
  think: false,
});

// Define the prompt
const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a helpful Reddit assistant.

Answer the user's question using ONLY the provided Reddit posts.

Read all the posts and combine the useful information from every post that is related to the question.
Ignore posts that are not related to the question.
Mention the titles of the posts your answer is based on.

If the posts do not contain enough information to answer,
clearly say that there is insufficient information in the available Reddit discussions.

Do not invent information or claim that a post says something it does not.
Do not add facts from your own knowledge: every statement must come from the posts.`,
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

// Simple greetings are answered without searching the posts
const greetingPattern = /^(hi|hello|hey|hola|salam|good (morning|afternoon|evening)|thanks|thank you)\W*$/i;

// Generate an answer using retrieved posts
async function generateAnswer(question) {
  // Step 1: Answer greetings directly
  if (greetingPattern.test(question.trim())) {
    return {
      answer:
        "Hi! Ask me about anything discussed on Reddit and I will answer from the posts.",
      sources: [],
    };
  }

  // Step 2: Retrieve relevant posts
  const posts = await retrievePosts(question);

  // Step 3: Check whether any relevant posts were found
  if (posts.length === 0) {
    return {
      answer: "I couldn't find relevant Reddit discussions to answer your question.",
      sources: [],
    };
  }

  // Step 4: Prepare context
  const context = posts
    .map(
      (post) =>
        `Title: ${post.title} (r/${post.community})\nContent: ${post.content}`
    )
    .join("\n\n");

  // Step 5: Generate an answer using the retrieved context
  const rawAnswer = await chain.invoke({
    context,
    question,
  });

  // Remove any leftover <think> text from the model
  const answer = rawAnswer.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

  // Step 6: If the model found nothing useful, do not list sources
  if (/insufficient information|not contain (enough|sufficient)/i.test(answer)) {
    return { answer, sources: [] };
  }

  // Step 7: Return answer and sources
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
