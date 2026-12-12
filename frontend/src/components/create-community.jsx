import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { communityPath } from "../services/postStore";
import api from '../shared/api';
import { refreshCommunities } from '../features/communities/useCommunities';
import "../styles/create_community.css";

const imageOptions = {
  avatar: {
    label: 'Avatar',
    width: 200,
    height: 200,
    presets: [
      ['Classic', '/avatars/avatar_default_0.svg'],
      ['Forest', '/avatars/avatar_default_2.svg'],
      ['Playful', '/avatars/avatar_fun_2.svg'],
    ],
  },
  banner: {
    label: 'Banner',
    width: 1200,
    height: 300,
    presets: [
      ['Dusk', '/community-banners/dusk.png'],
      ['Coast', '/community-banners/coast.png'],
      ['Sunrise', '/community-banners/sunrise.png'],
    ],
  },
};

function ImageChoices({ type, value, onSelect, onUpload, disabled }) {
  const { label, presets } = imageOptions[type];

  return (
    <fieldset className="community-image-choices" disabled={disabled}>
      <legend>{label} (optional)</legend>
      <div className="community-image-presets">
        <button type="button" aria-pressed={!value} onClick={() => onSelect(null)}>
          No {type}
        </button>
        {presets.map(([name, src]) => (
          <button key={src} type="button" aria-pressed={value === src} onClick={() => onSelect(src)}>
            <img src={src} alt="" className={type} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <label htmlFor={`community-${type}`}>Upload {label.toLowerCase()}</label>
      <input id={`community-${type}`} type="file" accept="image/*" onChange={onUpload} />
      {value && <img src={value} alt={`${label} preview`} className="preview-img" />}
    </fieldset>
  );
}

function CreateCommunityPopup({ onClose, onCreate }) {
  const navigate = useNavigate();
  const close = onClose || (() => navigate("/communities"));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [readingImage, setReadingImage] = useState(false);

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

  const handleFileChange = async (event, setter, type) => {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) {
      setError('Choose an image up to 1 MB.');
      return;
    }

    setError('');
    setReadingImage(true);
    const { label, width, height } = imageOptions[type];
    try {
      const source = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = source;
      await image.decode();
      if (image.naturalWidth > width || image.naturalHeight > height) {
        setError(label + ' must be ' + width + ' x ' + height + ' pixels or smaller.');
        return;
      }
      setter(source);
    } catch {
      setError('Could not read this image. Choose another file.');
    } finally {
      setReadingImage(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    setSaving(true);
    try {
      const fields = { name, description, avatar, banner, topics: selectedTopics };
      const { data: newCommunity } = await api.post('/communities', fields);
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
        <button type="button" className="community-popup-close" aria-label="Close create community"
          onClick={close} disabled={saving}>
          <span aria-hidden="true">&times;</span>
        </button>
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
            <p>Choose an image, upload your own, or leave either blank.</p>

            <div className="style-form">
              <ImageChoices type="avatar" value={avatar} disabled={readingImage || saving}
                onSelect={(value) => { setAvatar(value); setError(''); }}
                onUpload={(event) => handleFileChange(event, setAvatar, 'avatar')} />
              <ImageChoices type="banner" value={banner} disabled={readingImage || saving}
                onSelect={(value) => { setBanner(value); setError(''); }}
                onUpload={(event) => handleFileChange(event, setBanner, 'banner')} />
            </div>

            <div className="popup-buttons">
              <button className="btn-secondary" onClick={() => setStep(2)} disabled={saving || readingImage}>
                Back
              </button>
              <button className="btn-primary" onClick={handleSubmit} disabled={saving || readingImage}>
                {saving ? "Creating..." : "Create Community"}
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
