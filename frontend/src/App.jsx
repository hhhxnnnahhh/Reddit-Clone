import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Explore from "./pages/Explore";
import Community from "./pages/community";
import ViewProfile from "./pages/viewprofile";
import PostPage from "./pages/PostPage";
import CreateCommunityPopup from "./components/create-community";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/explore" replace />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/community/:name" element={<Community />} />
        <Route path="/create-community" element={<CreateCommunityPopup />} />
        <Route path="/profile/:username" element={<ViewProfile />} />
        <Route path="/post/:postId" element={<PostPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;