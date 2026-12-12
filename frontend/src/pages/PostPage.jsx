import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/sidebar";
import Header from "../components/header";
import CommentWithVotes from "../components/CommentWithVotes";
import CommunitySidebar from "../components/CommunitySidebar";
import { formatDistanceToNow } from 'date-fns';
import "../styles/postpage.css";

function PostPage() {
  const { postId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [post, setPost] = useState(location.state?.post || null);
  const [comments, setComments] = useState([]);
  const [sortedComments, setSortedComments] = useState([]);
  const [filteredComments, setFilteredComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [isLoading, setIsLoading] = useState(!location.state?.post);
  const [currentUser, setCurrentUser] = useState(null);
  const [sortOption, setSortOption] = useState("best");
  const [showFormattingToolbar, setShowFormattingToolbar] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const [allCommunities, setAllCommunities] = useState([]);
  const [currentCommunity, setCurrentCommunity] = useState(null);

  const [summary, setSummary] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);

  // Save functionality states
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Hide functionality states
  const [isHidden, setIsHidden] = useState(false);
  const [isHiding, setIsHiding] = useState(false);

  const handleSummarize = async () => {
    if (!post) return;
    setIsSummarizing(true);
    setSummary("");

    try {
      const res = await fetch(`/api/posts/${postId}/summary`, {
        method: "GET",
        headers: { "Content-Type": "application/json" }
      });

      if (!res.ok) throw new Error("Failed to summarize");

      const data = await res.json();
      const text = data.summary || "No summary available.";

      setSummary(text);
    } catch (err) {
      console.error("Summarize error:", err);
      setSummary("Failed to summarize post.");
    } finally {
      setIsSummarizing(false);
    }
  };

  // Fetch ALL communities like sidebar does
  useEffect(() => {
    const fetchAllCommunities = async () => {
      try {
        const res = await fetch("/api/communities/");
        if (!res.ok) throw new Error("Failed to fetch communities");
        const data = await res.json();
        setAllCommunities(data);
      } catch (err) {
        console.error("Error fetching communities:", err);
      }
    };
    fetchAllCommunities();
  }, []);

  // Find the current community when post loads
  useEffect(() => {
    if (post?.community?.name && allCommunities.length > 0) {
      const foundCommunity = allCommunities.find(c =>
        c?.name?.toLowerCase() === post.community.name.toLowerCase()
      );
      setCurrentCommunity(foundCommunity);
    }
  }, [post?.community?.name, allCommunities]);

  // Fetch current user info (check /api/users/me first, fallback to localStorage)
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch("/api/users/me", {
          headers,
          credentials: "include",
        });
        if (res.ok) {
          const userData = await res.json();
          setCurrentUser(userData);
          return;
        }

        // Fallback to localStorage
        const savedUsername = localStorage.getItem("username") || "Guest";
        const savedUserId = localStorage.getItem("userId") || null;
        const savedAvatar = localStorage.getItem("userAvatar") || "../images/avatar.png";

        setCurrentUser({
          _id: savedUserId,
          username: savedUsername,
          avatarUrl: savedAvatar
        });
      } catch (error) {
        console.error("Failed to fetch current user:", error);
        setCurrentUser({
          username: localStorage.getItem("username") || "Guest",
          avatarUrl: localStorage.getItem("userAvatar") || "../images/avatar.png"
        });
      }
    };
    fetchCurrentUser();
  }, []);

  // Check if current user is the creator / moderator of the post's community
  const isModerator = React.useMemo(() => {
    const comm = currentCommunity || post?.community;
    if (!comm || !currentUser) return false;
    const userId = currentUser._id || currentUser.id;
    const username = currentUser.username?.toLowerCase();

    const creatorId = comm.creator?._id || comm.creator || comm.createdBy?._id || comm.createdBy;
    const creatorUsername = (comm.creator?.username || comm.createdBy?.username || comm.creatorUsername)?.toLowerCase();

    if (userId && creatorId && String(userId) === String(creatorId)) return true;
    if (username && creatorUsername && username === creatorUsername) return true;

    if (Array.isArray(comm.moderators)) {
      return comm.moderators.some((mod) => {
        const modId = mod?._id || mod;
        const modName = mod?.username?.toLowerCase();
        return (userId && modId && String(userId) === String(modId)) || (username && modName && username === modName);
      });
    }
    return false;
  }, [currentCommunity, post?.community, currentUser]);

  // 🔹 Moderator action: remove post
  const handleRemovePost = async () => {
    if (!postId) return;
    const communityName = post?.community?.name || currentCommunity?.name || "this community";
    if (!window.confirm(`Are you sure you want to remove this post from r/${communityName}?`)) {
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

      if (!res.ok && (currentCommunity?._id || post?.community?._id)) {
        const commId = currentCommunity?._id || post?.community?._id;
        res = await fetch(`/api/communities/${commId}/posts/${postId}`, {
          method: "DELETE",
          headers,
          credentials: "include",
        });
      }

      if (res.ok) {
        setShowDropdown(false);
        if (post?.community?.name) {
          navigate(`/community/${post.community.name}`);
        } else {
          navigate("/explore");
        }
      } else {
        const errText = await res.text();
        alert("Failed to remove post: " + (errText || res.statusText));
      }
    } catch (error) {
      console.error("Error removing post:", error);
      alert("An error occurred while removing the post.");
    }
  };

  // 🔹 Moderator action: remove comment (supports nested comment removal)
  const removeCommentFromTree = useCallback((list, targetId) => {
    return list
      .filter((c) => c._id !== targetId)
      .map((c) => ({
        ...c,
        replies: Array.isArray(c.replies) ? removeCommentFromTree(c.replies, targetId) : c.replies,
      }));
  }, []);

  const handleRemoveComment = async (commentId) => {
    if (!commentId) return;
    if (!window.confirm("Are you sure you want to remove this comment?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      let res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        headers,
        credentials: "include",
      });

      if (!res.ok && (currentCommunity?._id || post?.community?._id)) {
        const commId = currentCommunity?._id || post?.community?._id;
        res = await fetch(`/api/communities/${commId}/comments/${commentId}`, {
          method: "DELETE",
          headers,
          credentials: "include",
        });
      }

      if (res.ok) {
        setComments((prev) => removeCommentFromTree(prev, commentId));
        setPost((prev) =>
          prev
            ? { ...prev, commentCount: Math.max(0, (prev.commentCount || comments.length) - 1) }
            : prev
        );
      } else {
        const errText = await res.text();
        alert("Failed to remove comment: " + (errText || res.statusText));
      }
    } catch (error) {
      console.error("Error removing comment:", error);
      alert("An error occurred while removing the comment.");
    }
  };

  const fetchPost = useCallback(async () => {
    if (!postId) {
      setIsLoading(false);
      setPost(null);
      console.error("Post ID is missing. Cannot fetch.");
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch(`/api/posts/${postId}`);
      if (!res.ok) throw new Error("Post not found");
      const data = await res.json();
      setPost(data.post);
      setComments(data.comments || []);
      setSortedComments(data.comments || []);
      setFilteredComments(data.comments || []);

      // Set saved and hidden status from post data
      setIsSaved(data.post?.isSaved || false);
      setIsHidden(data.post?.isHidden || false);
    } catch (err) {
      console.error(err);
      setPost(null);
    } finally {
      setIsLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    if (!location.state?.post) {
      fetchPost();
    }
  }, [fetchPost, location.state?.post]);

  // Record post view in user history
  useEffect(() => {
    if (!postId) return;
    fetch('/api/users/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ postId }),
    }).catch((err) => console.error('Failed to record post history:', err));
  }, [postId]);

  // Sort comments when sortOption or comments change
  useEffect(() => {
    const sortComments = () => {
      let sorted = [...comments];

      switch (sortOption) {
        case "best":
          sorted.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
          break;
        case "top":
          sorted.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
          break;
        case "new":
          sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          break;
        case "old":
          sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
          break;
        case "controversial":
          sorted.sort((a, b) => {
            const aScore = (a.upvotes || 0) - (a.downvotes || 0);
            const bScore = (b.upvotes || 0) - (b.downvotes || 0);
            return Math.abs(aScore) - Math.abs(bScore);
          }).reverse();
          break;
        default:
          sorted.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
      }

      setSortedComments(sorted);
    };

    sortComments();
  }, [comments, sortOption]);

  // Filter comments when search query changes
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredComments(sortedComments);
    } else {
      const filtered = sortedComments.filter(comment =>
        comment.body?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        comment.author?.username?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredComments(filtered);
    }
  }, [searchQuery, sortedComments]);

  const handleSortChange = (event) => {
    setSortOption(event.target.value);
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  const handleVote = async (type) => {
    if (!post) return;
    try {
      let value;
      const currentVote = post.userVote;

      if (type === 'up') {
        value = currentVote === 1 ? 0 : 1;
      } else {
        value = currentVote === -1 ? 0 : -1;
      }

      // REMOVED: Token check and alert
      // const token = localStorage.getItem('token');
      // if (!token) {
      //   alert("You need to be logged in to vote!");
      //   return;
      // }

      const res = await fetch(`/api/posts/${postId}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          // REMOVED: Authorization header
          // "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ value: value })
      });

      if (res.ok) {
        const responseData = await res.json();
        setPost(prev => ({
          ...prev,
          upvotes: responseData.upvotes,
          downvotes: responseData.downvotes,
          score: responseData.upvotes - responseData.downvotes,
          userVote: responseData.userVote
        }));
      } else {
        const errorText = await res.text();
        console.error("Vote failed:", errorText);
      }
    } catch (error) {
      console.error("Vote error:", error);
    }
  };

  // Handle save/unsave post - SIMPLIFIED without auth checks
  const handleSavePost = async () => {
    if (!postId) {
      return;
    }

    setIsSaving(true);
    try {
      const endpoint = isSaved ? `/api/posts/${postId}/unsave` : `/api/posts/${postId}/save`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          // REMOVED: Authorization header
        }
      });

      if (res.ok) {
        const data = await res.json();
        setIsSaved(!isSaved);

        // Update the post object
        setPost(prev => ({
          ...prev,
          isSaved: !isSaved
        }));
      } else {
        const errorText = await res.text();
        console.error("Save/unsave failed:", errorText);
      }
    } catch (error) {
      console.error("Save/unsave error:", error);
    } finally {
      setIsSaving(false);
      setShowDropdown(false);
    }
  };

  // Handle hide post - SIMPLIFIED without auth checks
  const handleHidePost = async () => {
    if (!postId) {
      setShowDropdown(false);
      return;
    }

    if (isHidden) {
      // If already hidden, unhide it
      await handleUnhidePost();
      setShowDropdown(false);
      return;
    }

    setIsHiding(true);
    try {
      const endpoint = `/api/posts/${postId}/hide`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          // REMOVED: Authorization header
        }
      });

      if (res.ok) {
        const data = await res.json();
        setIsHidden(true);

        // Update the post object
        setPost(prev => ({
          ...prev,
          isHidden: true
        }));
      } else {
        const errorText = await res.text();
        console.error("Hide failed:", errorText);
      }
    } catch (error) {
      console.error("Hide error:", error);
    } finally {
      setIsHiding(false);
      setShowDropdown(false);
    }
  };

  // Handle unhide post (for the banner undo button)
  const handleUnhidePost = async () => {
    if (!postId) return;

    try {
      const endpoint = `/api/posts/${postId}/unhide`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });

      if (res.ok) {
        const data = await res.json();
        setIsHidden(false);

        // Update the post object
        setPost(prev => ({
          ...prev,
          isHidden: false
        }));
      } else {
        console.error("Unhide failed");
      }
    } catch (error) {
      console.error("Unhide error:", error);
    }
  };

  // Handle report post
  const handleReportPost = async () => {
    // TODO: Implement report functionality
    alert("Report functionality coming soon!");
    setShowDropdown(false);
  };

  // Handle crosspost
  const handleCrosspost = async () => {
    // TODO: Implement crosspost functionality
    alert("Crosspost functionality coming soon!");
    setShowDropdown(false);
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !postId) return;

    try {
      // REMOVED: Token check and alert
      // const token = localStorage.getItem('token');
      // if (!token) {
      //   alert("You need to be logged in to comment!");
      //   return;
      // }

      const res = await fetch("/api/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          // REMOVED: Authorization header
          // "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          post: postId,
          body: newComment,
          parent: null
        })
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Failed to save comment:", errorText);
        throw new Error(`Failed to save comment: ${errorText}`);
      }

      const savedComment = await res.json();


      setComments((prev) => [savedComment, ...prev]);
      setNewComment("");
      setShowFormattingToolbar(false);

      // Update comment count
      setPost(prev => ({
        ...prev,
        commentCount: (prev.commentCount || 0) + 1
      }));

    } catch (error) {
      console.error("Error saving comment:", error);
    }
  };

  const handleCancelComment = () => {
    setNewComment("");
    setShowFormattingToolbar(false);
  };

  const handleFormatText = (format) => {
    const textarea = document.querySelector('.comment-textarea');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = newComment.substring(start, end);

    let formattedText = '';
    let cursorOffset = 0;

    switch (format) {
      case 'bold':
        formattedText = `**${selectedText}**`;
        cursorOffset = 2;
        break;
      case 'italic':
        formattedText = `*${selectedText}*`;
        cursorOffset = 1;
        break;
      case 'strikethrough':
        formattedText = `~~${selectedText}~~`;
        cursorOffset = 2;
        break;
      case 'code':
        formattedText = `\`${selectedText}\``;
        cursorOffset = 1;
        break;
      default:
        formattedText = selectedText;
    }

    const newText = newComment.substring(0, start) + formattedText + newComment.substring(end);
    setNewComment(newText);

    setTimeout(() => {
      textarea.focus();
      if (selectedText) {
        textarea.setSelectionRange(start + formattedText.length, start + formattedText.length);
      } else {
        textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
      }
    }, 0);
  };

  // Comments Header Component
  const CommentsHeader = () => (
    <div className="comments-header">
      <div className="comments-header-left">
        <h3>{filteredComments.length} Comments</h3>
        <div className="comments-controls">
          <div className="sort-options">
            <span className="sort-by-text">Sort by:</span>
            <div className="sort-container">
              <select
                className="sort-select"
                value={sortOption}
                onChange={handleSortChange}
              >
                <option value="best">Best</option>
                <option value="top">Top</option>
                <option value="new">New</option>
                <option value="old">Old</option>
                <option value="controversial">Controversial</option>
              </select>
            </div>
          </div>
          <div className="search-container">
            <div className="search-input-wrapper">
              <span className="search-icon-container">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                </svg>
              </span>
              <input
                type="text"
                className="search-input"
                placeholder="Search comments..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
              {searchQuery && (
                <button className="clear-search-btn" onClick={handleClearSearch}>
                  ×
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <>
        <Header />
        <Sidebar />
        <div className="post-page-loading">
          <div className="loading-spinner"></div>
          <p>Loading post...</p>
        </div>
      </>
    );
  }

  if (!post) {
    return (
      <>
        <Header />
        <Sidebar />
        <div className="post-page-error">
          <h2>Post not found</h2>
          <Link to="/home" className="back-home-link">← Back to Home</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <Sidebar />
      <div className="post-page-container">
        <div className="post-page-content">
          {/* Main Content Column */}
          <div className="post-main-column">
            {/* Hidden Post Banner */}
            {isHidden && (
              <div className="hidden-post-banner">
                <div className="hidden-banner-content">
                  <span className="hidden-banner-text">
                    📭 This post is hidden. You won't see it in your feeds.
                  </span>
                  <button
                    className="unhide-button"
                    onClick={handleUnhidePost}
                  >
                    Undo
                  </button>
                </div>
              </div>
            )}

            {/* Combined Back Button and Community Info */}
            <div className="post-header-navigation">
              <button className="back-button" onClick={() => window.history.back()}>
                <span className="back-button-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                  </svg>
                </span>
              </button>

              <div className="post-page-community-info">
                <img
                  src={currentCommunity?.avatar?.replace('/images/', '../images/')}
                  alt="Community avatar"
                  className="post-page-community-avatar"
                  onError={(e) => {
                    console.log("❌ Community avatar failed:", currentCommunity?.avatar);
                    e.target.src = "../images/default-community.png";
                  }}
                />
                <div className="post-page-community-meta">
                  <div className="post-page-community-line">
                    <span className="post-page-community-name">r/{post.community?.name}</span>
                    <span className="post-page-time-inline">
                      • {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="post-page-username-below">
                    u/{post.author?.username}
                  </div>
                </div>
              </div>

              {/* Options Button with Dropdown */}
              <div className="post-options-wrapper">
                <div className="post-options-container">
                  <button
                    className="post-options-button"
                    onClick={() => setShowDropdown(!showDropdown)}
                  >
                    <span className="post-options-icon">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="5" cy="12" r="1.5" />
                        <circle cx="12" cy="12" r="1.5" />
                        <circle cx="19" cy="12" r="1.5" />
                      </svg>
                    </span>
                  </button>

                  {showDropdown && (
                    <div className="post-options-dropdown">
                      <button
                        className="dropdown-item"
                        onClick={handleSavePost}
                        disabled={isSaving}
                      >
                        {isSaving ? "Processing..." : (isSaved ? "Unsave" : "Save")}
                      </button>
                      <button
                        className="dropdown-item"
                        onClick={handleHidePost}
                        disabled={isHiding}
                      >
                        {isHiding ? "Processing..." : (isHidden ? "Unhide" : "Hide")}
                      </button>
                      {isModerator && (
                        <button
                          className="dropdown-item dropdown-item-danger"
                          onClick={handleRemovePost}
                        >
                          🛡️ Remove Post (Mod)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Main Post Content */}
            <div className="post-content-card">
              {/* Post Title */}
              <h1 className="post-title-large">{post.title}</h1>

              {/* Post Content */}
              <div className="post-content">
                {post.mediaUrl ? (
                  <div className="post-media">
                    <img
                      src={post.mediaUrl}
                      alt="post content"
                      className="post-image"
                      onError={(e) => {
                        console.error("Failed to load image:", post.mediaUrl);
                        e.target.style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div className="post-text">
                    {post.body || "No content available."}
                  </div>
                )}
              </div>

              {/* Post Actions & Voting */}
              <div className="post-actions">
                <div className="post-voting-horizontal">
                  <button
                    className={`vote-btn upvote ${post.userVote === 1 ? 'active' : ''}`}
                    onClick={() => handleVote('up')}
                  >
                    <img
                      src={post.userVote === 1 ? "../images/upvote-active.svg" : "../images/upvote.svg"}
                      alt="upvote"
                    />
                  </button>
                  <span className="vote-count">{post.score || 0}</span>
                  <button
                    className={`vote-btn downvote ${post.userVote === -1 ? 'active' : ''}`}
                    onClick={() => handleVote('down')}
                  >
                    <img
                      src={post.userVote === -1 ? "../images/downvote-active.svg" : "../images/downvote.svg"}
                      alt="downvote"
                    />
                  </button>
                </div>

                <button className="post-action-btn">
                  <img
                    src="../images/comment.svg"
                    alt="Comments"
                    className="action-icon"
                  />
                  <span>{post.commentCount || comments.length} Comments</span>
                </button>

                {isModerator && (
                  <button
                    type="button"
                    className="post-action-btn post-mod-remove-action-btn"
                    onClick={handleRemovePost}
                    title="Remove post as moderator"
                  >
                    <img src="../images/delete.svg" alt="Remove" className="action-icon" style={{ width: "16px", height: "16px" }} />
                    <span>Remove Post</span>
                  </button>
                )}

              </div>

              <button
                className="summarize-button"
                onClick={!summary ? handleSummarize : undefined}
                style={{ display: "flex", alignItems: "center", gap: "6px", cursor: !summary ? "pointer" : "default" }}
              >
                <span className="text">
                  {isSummarizing ? "Processing..." : summary || "Summarize"}
                </span>
              </button>
            </div>

            {/* Comment Section */}
            <div className="comments-section">
              {/* Add Comment */}
              <div className="add-comment-card">
                <div className={`formatting-toolbar ${showFormattingToolbar ? 'visible' : ''}`}>
                  <button
                    className="format-btn"
                    onClick={() => handleFormatText('bold')}
                    title="Bold"
                  >
                    <strong>B</strong>
                  </button>
                  <button
                    className="format-btn"
                    onClick={() => handleFormatText('italic')}
                    title="Italic"
                  >
                    <em>I</em>
                  </button>
                  <button
                    className="format-btn"
                    onClick={() => handleFormatText('strikethrough')}
                    title="Strikethrough"
                  >
                    <s>S</s>
                  </button>
                  <button
                    className="format-btn"
                    onClick={() => handleFormatText('code')}
                    title="Code"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
                    </svg>
                  </button>
                </div>

                <textarea
                  className="comment-textarea"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows="4"
                  placeholder="What are your thoughts?"
                />

                <div className="comment-actions">
                  <div className="comment-actions-left">
                    <button
                      className="format-toggle-btn"
                      onClick={() => setShowFormattingToolbar(!showFormattingToolbar)}
                      title="Formatting options"
                    >
                      Aa
                    </button>
                  </div>
                  <div className="comment-actions-right">
                    <button
                      className="comment-cancel-btn"
                      onClick={handleCancelComment}
                    >
                      Cancel
                    </button>
                    <button
                      className="comment-submit-btn"
                      onClick={handleAddComment}
                      disabled={!newComment.trim()}
                    >
                      Comment
                    </button>
                  </div>
                </div>
              </div>

              {/* Comments List */}
              <div className="comments-list">
                <CommentsHeader />
                <div className="comments-container">
                  {filteredComments.length === 0 ? (
                    <div className="no-comments">
                      {searchQuery ? "No comments match your search." : "No comments yet."}
                    </div>
                  ) : (
                    filteredComments.map(comment => (
                      <CommentWithVotes
                        key={comment._id}
                        comment={comment}
                        currentUser={currentUser}
                        onCommentUpdate={fetchPost}
                        isModerator={isModerator}
                        onRemoveComment={handleRemoveComment}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Column */}
          <div className="post-sidebar-column">
            <div className="community-sidebar-container">
              <CommunitySidebar
                communityId={post.community?._id}
                post={post}
                currentUser={currentUser}
                isCommunityPage={false}
                isModerator={isModerator}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default PostPage;