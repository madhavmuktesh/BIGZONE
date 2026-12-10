import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import { updateUserProfileAPI } from "../../services/api.js";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import ProfilePhotoUploader from "./ProfilePhotoUploader.jsx";
import { PHONE_REGEX, hasErrors } from "./validators.js";
import "../../styles/account.css";

const BIO_LIMIT = 200;

const EditProfile = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullname: user?.fullname || "",
    phoneNumber: user?.phoneNumber || "",
    bio: user?.profile?.bio || "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name } = event.target;
    const value = name === "phoneNumber" ? event.target.value.replace(/\D/g, "").slice(0, 10) : event.target.value;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.fullname.trim()) next.fullname = "Full name cannot be empty.";
    if (!PHONE_REGEX.test(form.phoneNumber)) next.phoneNumber = "Phone number must be exactly 10 digits.";
    if (form.bio.length > BIO_LIMIT) next.bio = `Bio can be at most ${BIO_LIMIT} characters.`;
    setErrors(next);
    if (hasErrors(next)) return;

    setSaving(true);
    setFormError("");
    try {
      const data = await updateUserProfileAPI({
        fullname: form.fullname.trim(),
        phoneNumber: form.phoneNumber,
        bio: form.bio.trim(),
      });
      setUser(data.user);
      toast.success("Profile updated");
      navigate("/profile");
    } catch (error) {
      setFormError(error.message || "Could not save your profile.");
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs
          items={[{ label: "Home", to: "/" }, { label: "My profile", to: "/profile" }, { label: "Edit profile" }]}
        />
        <div className="page-header">
          <div>
            <h1>Edit profile</h1>
            <p>Update your personal details and profile photo.</p>
          </div>
        </div>

        <div className="acc-layout">
          <aside className="acc-side">
            <section className="card acc-card" aria-labelledby="photo-title">
              <h2 id="photo-title" className="acc-title">
                Profile photo
              </h2>
              <ProfilePhotoUploader />
            </section>
          </aside>

          <form className="card acc-card acc-form" onSubmit={handleSubmit} noValidate>
            <h2 className="acc-title acc-title-flush">Personal details</h2>

            {formError && (
              <div className="alert alert-error" role="alert">
                <i className="fas fa-circle-exclamation" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="acc-fields">
              <div className="field">
                <label className="label" htmlFor="fullname">
                  Full name <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="fullname"
                  name="fullname"
                  className={`input ${errors.fullname ? "is-invalid" : ""}`}
                  value={form.fullname}
                  onChange={handleChange}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.fullname)}
                  aria-describedby={errors.fullname ? "fullname-error" : undefined}
                />
                {errors.fullname && (
                  <span id="fullname-error" className="field-error" role="alert">
                    {errors.fullname}
                  </span>
                )}
              </div>

              <div className="field">
                <label className="label" htmlFor="phoneNumber">
                  Phone number <span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  inputMode="numeric"
                  className={`input ${errors.phoneNumber ? "is-invalid" : ""}`}
                  value={form.phoneNumber}
                  onChange={handleChange}
                  autoComplete="tel-national"
                  aria-invalid={Boolean(errors.phoneNumber)}
                  aria-describedby={errors.phoneNumber ? "phoneNumber-error" : undefined}
                />
                {errors.phoneNumber && (
                  <span id="phoneNumber-error" className="field-error" role="alert">
                    {errors.phoneNumber}
                  </span>
                )}
              </div>

              <div className="field">
                <label className="label" htmlFor="email">
                  Email address
                </label>
                <input id="email" className="input" value={user.email} disabled readOnly />
                <span className="field-help">Your email cannot be changed.</span>
              </div>

              <div className="field acc-span">
                <label className="label" htmlFor="bio">
                  Bio
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  className={`textarea ${errors.bio ? "is-invalid" : ""}`}
                  value={form.bio}
                  onChange={handleChange}
                  maxLength={BIO_LIMIT}
                  rows={5}
                  placeholder="Tell others a little about yourself"
                  aria-invalid={Boolean(errors.bio)}
                  aria-describedby="bio-counter"
                />
                <span
                  id="bio-counter"
                  className={`acc-counter ${form.bio.length >= BIO_LIMIT ? "is-limit" : ""}`}
                  aria-live="polite"
                >
                  {form.bio.length}/{BIO_LIMIT}
                </span>
                {errors.bio && (
                  <span className="field-error" role="alert">
                    {errors.bio}
                  </span>
                )}
              </div>
            </div>

            <div className="acc-actions">
              <Link to="/profile" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner" aria-hidden="true" /> : null}
                {saving ? "Saving" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};

export default EditProfile;
