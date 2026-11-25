import { useParams } from "react-router-dom";
import React, { useState, useEffect, useCallback, useRef } from "react";
import Sidebar from "../components/sidebar";
import MainSidebar from "../components/main-sidebar";
import Header from "../components/header";
import CommunityHeader from "../components/communityHeader";
import Post from "../components/post";
import CommunitySidebar from "../components/CommunitySidebar";
import "../styles/community.css";
import "../styles/main-posts.css";
import "../styles/home.css";
import "../styles/main.css";

const POSTS_PER_PAGE = 5;

function Community() {
  const { name } = useParams();
  
  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loadingCommunity, setLoadingCommunity] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  // 🔹 Sorting, view type, and pagination state (Member B)
  const [sortBy, setSortBy] = useState("new");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [viewType, setViewType] = useState("card");
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // 🔹 Moderator controls state (Member B)
  const [modMode, setModMode] = useState(false);
  const [showModToolsModal, setShowModToolsModal] = useState(false);
  const [editDescription, setEditDescription] = useState("");
  const [savingModSettings, setSavingModSettings] = useState(false);

  const sortMenuRef = useRef(null);
  const viewMenuRef = useRef(null);

  // 🔹 Caching
  const [communitiesCache, setCommunitiesCache] = useState({});
  const [userCache, setUserCache] = useState(null);

  // Close sort/view dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target)) {
        setSortMenuOpen(false);
      }
      if (viewMenuRef.current && !viewMenuRef.current.contains(event.target)) {
        setViewMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset page & mod state when community name changes
  useEffect(() => {
    setCurrentPage(1);
    setModMode(false);
  }, [name]);

  // Fetch current user with caching
  useEffect(() => {
    if (userCache) {
      setCurrentUser(userCache); // use cached user
      return;
    }

    const fetchCurrentUser = async () => {
      try {
        const res = await fetch("/api/users/me", {
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        if (res.ok) {
          const userData = await res.json();
          setCurrentUser(userData);
          setUserCache(userData); // cache it
        } else {
          const savedUsername = localStorage.getItem("username");
          const savedUserId = localStorage.getItem("userId");
          if (savedUsername || savedUserId) {
            setCurrentUser({ _id: savedUserId, username: savedUsername });
          }
        }
      } catch (error) {
        console.error("Failed to fetch user:", error);
      }
    };

    fetchCurrentUser();
  }, [userCache]);

  // Fetch community with caching
  useEffect(() => {
    const fetchCommunity = async () => {
      setLoadingCommunity(true);

      // Check cache first
      if (communitiesCache[name]) {
        setCommunity(communitiesCache[name]);
        setEditDescription(communitiesCache[name]?.description || "");
        setLoadingCommunity(false);
        return;
      }

      try {
        const res = await fetch(`/api/communities`, { method: "GET", credentials: "include" });
        if (res.status === 429) {
          console.warn("Too many requests, try again later.");
          return;
        }
        if (!res.ok) throw new Error("Failed to fetch communities");

        const data = await res.json();
        const found = data.find(c => c?.name?.toLowerCase() === name.toLowerCase());

        setCommunity(found || null);
        setEditDescription(found?.description || "");

        // Save to cache
        setCommunitiesCache(prev => ({ ...prev, [name]: found || null }));
      } catch (err) {
        console.error("Error fetching community:", err);
      } finally {
        setLoadingCommunity(false);
      }
    };

    fetchCommunity();
  }, [name, communitiesCache]);

  // Check if current user is the creator / moderator of this community
  const isModerator = React.useMemo(() => {
    if (!community || !currentUser) return false;
    const userId = currentUser._id || currentUser.id;
    const username = currentUser.username?.toLowerCase();

    const creatorId = community.creator?._id || community.creator || community.createdBy?._id || community.createdBy;
    const creatorUsername = (community.creator?.username || community.createdBy?.username || community.creatorUsername)?.toLowerCase();

    if (userId && creatorId && String(userId) === String(creatorId)) return true;
    if (username && creatorUsername && username === creatorUsername) return true;

    if (Array.isArray(community.moderators)) {
      return community.moderators.some((mod) => {
        const modId = mod?._id || mod;
        const modName = mod?.username?.toLowerCase();
        return (userId && modId && String(userId) === String(modId)) || (username && modName && username === modName);
      });
    }
    return false;
  }, [community, currentUser]);

  // Fetch posts for this community with sorting and pagination
  const fetchPosts = useCallback(async () => {
    if (!community) return;

    setLoadingPosts(true);
    try {
      const res = await fetch(
        `/api/posts?community=${encodeURIComponent(community.name)}&sort=${sortBy}&page=${currentPage}&limit=${POSTS_PER_PAGE}`,
        {
          method: "GET",
          credentials: "include",
        }
      );
      if (!res.ok) throw new Error("Failed to fetch posts");
      const data = await res.json();

      if (Array.isArray(data)) {
        // Client-side sorting & pagination fallback if backend returns flat array
        const sorted = [...data].sort((a, b) => {
          if (sortBy === "top") {
            return (b.score || 0) - (a.score || 0);
          }
          if (sortBy === "hot") {
            const scoreDiff = (b.score || 0) - (a.score || 0);
            if (scoreDiff !== 0) return scoreDiff;
            return new Date(b.createdAt) - new Date(a.createdAt);
          }
          // default "new"
          return new Date(b.createdAt) - new Date(a.createdAt);
        });

        const computedTotalPages = Math.max(1, Math.ceil(sorted.length / POSTS_PER_PAGE));
        setTotalPages(computedTotalPages);

        // If backend already sliced to <= POSTS_PER_PAGE when page > 1, use as-is; otherwise slice client-side
        if (sorted.length > POSTS_PER_PAGE) {
          const startIdx = (currentPage - 1) * POSTS_PER_PAGE;
          const paginated = sorted.slice(startIdx, startIdx + POSTS_PER_PAGE);
          setPosts(paginated);
          setHasMore(currentPage < computedTotalPages);
        } else {
          setPosts(sorted);
          setHasMore(sorted.length === POSTS_PER_PAGE);
        }
      } else if (data && Array.isArray(data.posts)) {
        setPosts(data.posts);
        const pages = data.totalPages || Math.max(1, Math.ceil((data.total || data.posts.length) / POSTS_PER_PAGE));
        setTotalPages(pages);
        setHasMore(data.hasMore !== undefined ? data.hasMore : currentPage < pages);
      } else {
        setPosts([]);
        setTotalPages(1);
        setHasMore(false);
      }
    } catch (err) {
      console.error("Error fetching posts:", err);
    } finally {
      setLoadingPosts(false);
    }
  }, [community, sortBy, currentPage]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleSortSelect = (newSort) => {
    setSortBy(newSort);
    setCurrentPage(1);
    setSortMenuOpen(false);
  };

  const handleViewSelect = (newView) => {
    setViewType(newView);
    setViewMenuOpen(false);
  };

  // 🔹 Moderator action: remove a post from the community
  const handleRemovePost = async (postId) => {
    if (!window.confirm("Are you sure you want to remove this post from r/" + community.name + "?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      let res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
        headers,
        credentials: "include",
      });

      if (!res.ok) {
        // Fallback moderation endpoint if backend uses /moderate or /remove
        res = await fetch(`/api/communities/${community._id}/posts/${postId}`, {
          method: "DELETE",
          headers,
          credentials: "include",
        });
      }

      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p._id !== postId));
      } else {
        const errText = await res.text();
        alert("Failed to remove post: " + (errText || res.statusText));
      }
    } catch (error) {
      console.error("Error removing post:", error);
      alert("An error occurred while removing the post.");
    }
  };

  // 🔹 Moderator action: update community description/settings
  const handleSaveModSettings = async (e) => {
    e.preventDefault();
    if (!community) return;
    setSavingModSettings(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/communities/${community._id}`, {
        method: "PUT",
        headers,
        credentials: "include",
        body: JSON.stringify({ description: editDescription }),
      });

      const updated = res.ok ? await res.json() : { ...community, description: editDescription };
      const nextCommunity = updated.community || updated;
      setCommunity(nextCommunity);
      setCommunitiesCache((prev) => ({ ...prev, [name]: nextCommunity }));
      setShowModToolsModal(false);
    } catch (err) {
      console.error("Failed to update community settings:", err);
      alert("Failed to update community settings.");
    } finally {
      setSavingModSettings(false);
    }
  };

  if (loadingCommunity) return <p>Loading community...</p>;
  if (!community) return <h2 style={{ textAlign: "center", marginTop: "50px" }}>Community not found</h2>;

  const sortLabels = {
    new: "New",
    top: "Top",
    hot: "Hot",
  };

  return (
    <>
      <Header />
      <Sidebar />

      <div className="main">
        <CommunityHeader
          banner={community.banner}
          avatar={community.avatar}
          name={community.name}
          communityId={community._id}
          isModerator={isModerator}
          modMode={modMode}
          onToggleModMode={() => setModMode((prev) => !prev)}
          onOpenModTools={() => setShowModToolsModal(true)}
        />

        <div className="main-body">
          <div className="main-posts-container">
            {/* 🔹 Sorting, View Toggle & Moderator Controls Bar */}
            <div className="posts-header community-posts-toolbar">
              <div className="community-toolbar-left" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                {/* Sort Dropdown */}
                <div className="mini-sort" ref={sortMenuRef}>
                  <button
                    className="mini-sort-btn"
                    onClick={() => setSortMenuOpen((prev) => !prev)}
                    aria-label="Sort posts"
                  >
                    <span>Sort: <strong>{sortLabels[sortBy] || "New"}</strong></span>
                    <img src="../images/down.svg" alt="sort" className="down-icon" />
                  </button>
                  <ul className={`mini-sort-menu ${sortMenuOpen ? "open" : ""}`}>
                    <li
                      className={sortBy === "new" ? "active" : ""}
                      onClick={() => handleSortSelect("new")}
                    >
                      New
                    </li>
                    <li
                      className={sortBy === "top" ? "active" : ""}
                      onClick={() => handleSortSelect("top")}
                    >
                      Top
                    </li>
                    <li
                      className={sortBy === "hot" ? "active" : ""}
                      onClick={() => handleSortSelect("hot")}
                    >
                      Hot
                    </li>
                  </ul>
                </div>

                {/* View Mode Dropdown */}
                <div className="mini-view" ref={viewMenuRef}>
                  <button
                    className="mini-view-btn"
                    onClick={() => setViewMenuOpen((prev) => !prev)}
                    aria-label="Change view"
                  >
                    <img
                      src={viewType === "compact" ? "../images/compact-view.svg" : "../images/card-view.svg"}
                      alt="view"
                      className="card-view-icon"
                    />
                    <img src="../images/down.svg" alt="view options" className="down-icon" />
                  </button>
                  <ul className={`mini-view-menu ${viewMenuOpen ? "open" : ""}`}>
                    <li onClick={() => handleViewSelect("card")}>
                      <img src="../images/card-view.svg" alt="Card" className="card-view-icon" />
                      Card
                    </li>
                    <li onClick={() => handleViewSelect("compact")}>
                      <img src="../images/compact-view.svg" alt="Compact" className="compact-view-icon" />
                      Compact
                    </li>
                  </ul>
                </div>
              </div>

              {/* Moderator Controls Bar (Visible to community creator / moderator) */}
              {isModerator && (
                <div className="community-mod-controls">
                  <span className="mod-badge">MOD</span>
                  <button
                    type="button"
                    className={`mod-toggle-btn ${modMode ? "active" : ""}`}
                    onClick={() => setModMode((prev) => !prev)}
                  >
                    {modMode ? "Mod Mode: ON" : "Mod Mode"}
                  </button>
                  <button
                    type="button"
                    className="mod-tools-btn"
                    onClick={() => setShowModToolsModal(true)}
                  >
                    Mod Tools
                  </button>
                </div>
              )}
            </div>

            {isModerator && modMode && (
              <div className="mod-mode-banner">
                <span>🛡️ Moderator Mode is active. You can remove posts and comments directly in r/{community.name}.</span>
              </div>
            )}

            <div className="main-posts">
              {loadingPosts ? (
                <p>Loading posts...</p>
              ) : posts.length === 0 ? (
                <p style={{ textAlign: "center", marginTop: "20px" }}>No posts yet in this community.</p>
              ) : (
                posts.map((p) => (
                  <Post
                    key={p._id}
                    postId={p._id}
                    username={p.author?.username || "Unknown"}
                    authorId={p.author?._id || p.author}
                    currentUser={currentUser}
                    time={p.createdAt}
                    title={p.title}
                    textPreview={p.body || ""}
                    preview={p.mediaUrl || ""}
                    avatar={p.author?.avatarUrl || "../images/avatar.png"}
                    initialVotes={p.score}
                    initialVote={p.userVote}
                    initialComments={p.commentCount}
                    community={community.name}
                    isAllFeed={false}
                    isCommunityPage={true}
                    communityAvatarUrl={community.avatar || null}
                    viewType={viewType}
                    isModerator={isModerator}
                    modMode={modMode}
                    onRemovePost={handleRemovePost}
                  />
                ))
              )}
            </div>

            {/* 🔹 Pagination Controls */}
            {!loadingPosts && (posts.length > 0 || currentPage > 1) && (
              <div className="community-pagination">
                <button
                  className="pagination-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                >
                  ← Previous
                </button>
                <span className="pagination-info">
                  Page {currentPage} {totalPages > 1 ? `of ${totalPages}` : ""}
                </span>
                <button
                  className="pagination-btn"
                  disabled={!hasMore && currentPage >= totalPages}
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </div>

          {/* REPLACE MainSidebar with CommunitySidebar */}
          <div className="community-sidebar-column">
            <div className="community-sidebar-container">
              <CommunitySidebar
                communityId={community._id}
                post={null} // No specific post on community page
                currentUser={currentUser}
                showJoinButton={false}
                isCommunityPage={true}
                isModerator={isModerator}
                modMode={modMode}
                onToggleModMode={() => setModMode((prev) => !prev)}
                onOpenModTools={() => setShowModToolsModal(true)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 🔹 Moderator Tools Modal */}
      {showModToolsModal && isModerator && (
        <div className="mod-modal-overlay" onClick={() => setShowModToolsModal(false)}>
          <div className="mod-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="mod-modal-header">
              <h3>🛡️ Moderator Tools — r/{community.name}</h3>
              <button className="mod-modal-close" onClick={() => setShowModToolsModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveModSettings} className="mod-modal-body">
              <div className="mod-form-group">
                <label>Community Description</label>
                <textarea
                  rows="4"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Update community description..."
                />
              </div>
              <div className="mod-form-group">
                <label>Quick Moderation</label>
                <div className="mod-quick-actions">
                  <button
                    type="button"
                    className={`mod-toggle-btn ${modMode ? "active" : ""}`}
                    onClick={() => setModMode((prev) => !prev)}
                  >
                    {modMode ? "Disable Inline Mod Removal" : "Enable Inline Mod Removal"}
                  </button>
                </div>
              </div>
              <div className="mod-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModToolsModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingModSettings}>
                  {savingModSettings ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Community;