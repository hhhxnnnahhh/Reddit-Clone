const { retrievePosts } = require("./retriever");

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.5-flash-lite";

// Simple greetings are answered without searching posts
const greetingPattern =
  /^(hi|hello|hey|hola|salam|good (morning|afternoon|evening)|thanks|thank you)\W*$/i;

async function generateAnswer(question) {
  if (greetingPattern.test(question.trim())) {
    return {
      answer:
        "Hi! Ask me about anything discussed on Reddit and I will answer from the posts.",
      sources: [],
    };
  }

  const posts = await retrievePosts(question);

  if (posts.length === 0) {
    return {
      answer: "I couldn't find relevant Reddit discussions to answer your question.",
      sources: [],
    };
  }

  const context = posts
    .map(
      (post) =>
        `Title: ${post.title} (r/${post.community})\nContent: ${post.content}`
    )
    .join("\n\n");

  if (!API_KEY) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const prompt = `You are a helpful Reddit assistant.

Answer the user's question using ONLY the provided Reddit posts.

Read all the posts and combine useful information from every related post.
Ignore unrelated posts.
Mention the titles of the posts your answer is based on.

If the posts do not contain enough information to answer,
clearly say that there is insufficient information in the available Reddit discussions.

Do not invent information or add facts from your own knowledge.

Retrieved Reddit posts:

${context}

User question:
${question}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0 },
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`Gemini chat error: ${JSON.stringify(data)}`);
  }

  const answer = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("");

  if (!answer) {
    throw new Error("Gemini returned an empty response");
  }

  if (/insufficient information|not contain (enough|sufficient)/i.test(answer)) {
    return { answer, sources: [] };
  }

  return {
    answer,
    sources: posts.map((post) => ({
      id: post.id,
      title: post.title,
      community: post.community,
    })),
  };
}

module.exports = { generateAnswer };