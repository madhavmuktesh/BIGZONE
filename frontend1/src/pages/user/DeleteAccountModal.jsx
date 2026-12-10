import { useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import { apiRequest } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import PasswordField from "./PasswordField.jsx";

const DeleteAccountModal = ({ open, onClose }) => {
  const { logout } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    if (submitting) return;
    setPassword("");
    setError("");
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!password) {
      setError("Enter your password to confirm.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await apiRequest("/users/account", { method: "DELETE", body: { password } });
      await logout();
      sessionStorage.removeItem("redirectAfterLogin");
      window.location.replace("/");
    } catch (err) {
      setError(err.message || "Could not delete your account.");
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Delete account"
      onClose={close}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={close} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="delete-account-form" className="btn btn-danger" disabled={submitting}>
            {submitting ? "Deleting" : "Delete my account"}
          </button>
        </>
      }
    >
      <form id="delete-account-form" className="stack" onSubmit={handleSubmit} noValidate>
        <div className="alert alert-warning" role="note">
          <i className="fas fa-triangle-exclamation" aria-hidden="true" />
          <span>
            This permanently removes your account, saved addresses and cart. This cannot be undone.
          </span>
        </div>
        {error && (
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <PasswordField
          id="deletePassword"
          label="Confirm with your password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError("");
          }}
          autoComplete="current-password"
        />
      </form>
    </Modal>
  );
};

export default DeleteAccountModal;
