
const { ChatOllama } = require('@langchain/ollama');

const model = new ChatOllama({
  model: 'qwen3:8b',
  temperature: 0.2,
  think: false,
  baseUrl: 'http://localhost:11434',
});

async function generateSummary(post, comments) {
  const discussion = `
Post title: ${post.title}

Post content: ${post.content}

Comments:
${comments.map((comment) => comment.content).join('\n')}
`;

  const response = await model.invoke([
    {
      role: 'system',
      content: `You are an assistant that summarizes Reddit discussions.
Summarize the original post and its comments.
If there are no comments, summarize only the post.
Identify the main ideas, different opinions, and overall conclusion when applicable.
Do not invent information.
Use concise plain text with clear headings.`,
    },
    {
      role: 'user',
      content: discussion,
    },
  ]);

  return response.content;
}

module.exports = { generateSummary };
