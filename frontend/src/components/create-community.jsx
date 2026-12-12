import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";
import { communityPath, createCommunity } from "../services/postStore";
import api from '../shared/api';
import { refreshCommunities, useCommunityApi } from '../features/communities/useCommunities';
import "../styles/create_community.css";

function CreateCommunityPopup({ onClose, onCreate }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const close = onClose || (() => navigate("/communities"));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const AVATAR_MAX_WIDTH = 200;
  const AVATAR_MAX_HEIGHT = 200;
  const BANNER_MAX_WIDTH = 1200;
  const BANNER_MAX_HEIGHT = 300;

  const [step, setStep] = useState(1);
  const allTopics = [
    "Technology", "Gaming", "Art", "Music", "Movies", "Coding", 
    "Cooking", "Books", "Travel", "Fitness", "Fashion", "Science", "News",
  ];
  const [search, setSearch] = useState("");
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [banner, setBanner] = useState(null);
  const [avatar, setAvatar] = useState(null);

  const toggleTopic = (topic) => {
    if (selectedTopics.includes(topic)) {
      setSelectedTopics(selectedTopics.filter((t) => t !== topic));
    } else if (selectedTopics.length < 3) {
      setSelectedTopics([...selectedTopics, topic]);
    } else {
      alert("You can only select up to 3 topics");
    }
  };

  const handleFileChange = (e, setter, type) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) {
      setError('Choose an image up to 1 MB.');
      e.target.value = '';
      return;
    }
    setError('');

    const img = new Image();
    const reader = new FileReader();

    reader.onload = (event) => {
      img.src = event.target.result;
      img.onload = () => {
        if (type === "avatar") {
          if (img.width > AVATAR_MAX_WIDTH || img.height > AVATAR_MAX_HEIGHT) {
            alert("Avatar too large! Please choose one up to 200x200px.");
            e.target.value = "";
            return;
          }
        } else if (type === "banner") {
          if (img.width > BANNER_MAX_WIDTH || img.height > BANNER_MAX_HEIGHT) {
            alert("Banner too large! Please choose one up to 1200x300px.");
            e.target.value = "";
            return;
          }
        }
        setter(event.target.result);
      };
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    setError('');
    setSaving(true);
    try {
      const fields = { name, description, avatar, banner, topics: selectedTopics };
      const newCommunity = useCommunityApi
        ? (await api.post('/communities', fields)).data
        : createCommunity(user, fields);
      refreshCommunities();
      window.dispatchEvent(new Event("customCommunityUpdated"));
      if (onCreate && onClose) {
        onCreate(newCommunity);
        onClose();
      } else {
        navigate(communityPath(newCommunity.name), { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredTopics = allTopics.filter((t) =>
    t.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="popup-overlay">
      <div className="popup" role="dialog" aria-modal="true" aria-label="Create community">
        {step === 1 && (
          <>
            <h2 className="topic-step-title">Add Topics</h2>
            <p className="topic-step-subtitle">
              Select up to 3 topics that best describe your community.
            </p>
            <input
              type="text"
              className="topic-step-search"
              placeholder="Search topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="topic-step-list">
              {filteredTopics.map((topic) => (
                <button
                  key={topic}
                  className={`topic-step-btn ${selectedTopics.includes(topic) ? "selected" : ""}`}
                  onClick={() => toggleTopic(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>
            <p className="topic-step-count">
              {selectedTopics.length}/3 selected
            </p>
            <div className="topic-step-buttons">
              <button className="topic-step-btn-secondary" onClick={close}>
                Cancel
              </button>
              <button className="topic-step-btn-primary" onClick={() => setStep(2)}>
                Next
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="details-step-title">Tell us about your community</h2>
            <p className="details-step-subtitle">
              A name and description help people understand what your community is about.
            </p>
            
            <div className="details-form">
              <div className="form-group">
                <label className="form-label" htmlFor="community-name">Community Name *</label>
                <input
                  id="community-name"
                  type="text"
                  className="form-input"
                  value={name}
                  placeholder="Enter community name"
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label" htmlFor="community-description">Description *</label>
                <textarea
                  id="community-description"
                  className="form-textarea"
                  placeholder="Describe your community"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows="4"
                />
              </div>
            </div>

            <div className="popup-buttons">
              <button className="btn-secondary" onClick={() => setStep(1)}>
                Back
              </button>
              <button className="btn-secondary" onClick={() => setStep(3)}>
                Optional: Style
              </button>
              <button className="btn-primary" onClick={handleSubmit} disabled={saving || !name.trim() || !description.trim()}>
                {saving ? "Creating..." : "Create Community"}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2>Style your community (Optional)</h2>
            <p>Add a banner and icon to make it unique, or create right away.</p>

            <div className="style-form">
              <div className="form-group">
                <label className="form-label">Upload Avatar (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, setAvatar, "avatar")}
                />
                {avatar && <img src={avatar} alt="Avatar preview" className="preview-img" />}
              </div>

              <div className="form-group">
                <label className="form-label">Upload Banner (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, setBanner, "banner")} 
                />
                {banner && <img src={banner} alt="Banner preview" className="preview-img" />}
              </div>
            </div>

            <div className="popup-buttons">
              <button className="btn-secondary" onClick={() => setStep(2)}>
                Back
              </button>
              <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
                Create Community
              </button>
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}

export default CreateCommunityPopup;
