
const { generateAnswer } = require("./src/chatbot/ragChain");

async function main() {
  const question = "How can I fix my sleeping routine?";

  const result = await generateAnswer(question);

  console.log("\nQuestion:");
  console.log(question);

  console.log("\nAI Answer:");
  console.log(result.answer);

  console.log("\nSources:");
  console.dir(result.sources, { depth: null });
}

main().catch(console.error);
