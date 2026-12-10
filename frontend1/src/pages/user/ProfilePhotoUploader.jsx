import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const ProfilePhotoUploader = () => {
  const { user, setUser } = useAuth();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const reset = () => {
    setFile(null);
    setPreview("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSelect = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("Choose a JPG, PNG, GIF or WebP image.");
      reset();
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError("Image must be 10MB or smaller.");
      reset();
      return;
    }
    setError("");
    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file) return;
    const body = new FormData();
    body.append("profilePhoto", file);

    setUploading(true);
    setError("");
    try {
      const data = await apiRequest("/users/profile-photo", { method: "PUT", body });
      setUser((prev) => ({ ...prev, profilePhoto: data.profilePhoto }));
      toast.success("Profile photo updated");
      reset();
    } catch (err) {
      setError(err.message || "Could not upload the photo.");
    } finally {
      setUploading(false);
    }
  };

  const shown = preview || user.profilePhoto?.url;

  return (
    <div className="acc-photo">
      <div className="avatar avatar-lg acc-photo-avatar">
        {shown ? (
          <img src={shown} alt={preview ? "Selected profile photo preview" : "Current profile photo"} />
        ) : (
          <span aria-hidden="true">{user.fullname?.charAt(0).toUpperCase()}</span>
        )}
      </div>
      <div className="acc-photo-name">
        <strong>{user.fullname}</strong>
        <span className="muted text-sm">{preview ? "New photo selected" : "Current photo"}</span>
      </div>
      <div className="acc-photo-actions">
        <input
          ref={inputRef}
          id="profilePhoto"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="sr-only"
          onChange={handleSelect}
        />
        <div className="acc-photo-buttons">
          <label htmlFor="profilePhoto" className="btn btn-secondary btn-sm acc-photo-pick">
            <i className="fas fa-image" aria-hidden="true" /> Choose photo
          </label>
          {file && (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleUpload} disabled={uploading}>
                {uploading ? <span className="spinner" aria-hidden="true" /> : <i className="fas fa-upload" aria-hidden="true" />}
                {uploading ? "Uploading" : "Upload"}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={reset} disabled={uploading}>
                Cancel
              </button>
            </>
          )}
        </div>
        <span className="field-help acc-photo-help">JPG, PNG, GIF or WebP, up to 10MB.</span>
        {error && (
          <span className="field-error" role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  );
};

export default ProfilePhotoUploader;
