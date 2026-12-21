const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.5-flash-lite";

async function generateSummary(post, comments) {
  if (!API_KEY) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const discussion = `
Post title: ${post.title}

Post content: ${post.content || ""}

Comments:
${comments.map((comment) => comment.content).join("\n")}
`;

  const prompt = `You are an assistant that summarizes Reddit discussions.

Summarize the original post and its comments.
If there are no comments, summarize only the post.
Identify the main ideas, different opinions, and overall conclusion when applicable.
Do not invent information.
Use concise plain text with clear headings.

Reddit discussion:
${discussion}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2 },
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`Gemini summary error: ${JSON.stringify(data)}`);
  }

  const summary = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("");

  if (!summary) {
    throw new Error("Gemini returned an empty summary");
  }

  return summary;
}

module.exports = { generateSummary };