
const { retrievePosts } = require("./src/chatbot/retriever");

async function main() {
  const questions = [
    "How can I fix my sleeping routine?",
    "What should I do if I cannot fall asleep?",
    "How do car engines work?",
    "What is the best programming language for beginners?",
  ];

  for (const question of questions) {
    console.log("\n================================");
    console.log("Question:", question);

    const posts = await retrievePosts(question);

    for (const post of posts) {
      console.log({
        title: post.title,
        distance: post.distance,
      });
    }
  }
}

main().catch(console.error);
