
import PostDetailPage from "./pages/PostDetailPage";

function App() {
  const testUser = {
    _id: "user-1",
    username: "testuser",
  };

  return (
    <PostDetailPage
      postId="post-1"
      currentUser={testUser}
    />
  );
}

export default App;
