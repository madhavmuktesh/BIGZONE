import { Link } from "react-router-dom";

const EmptyState = ({ icon = "fa-box-open", title, message, actionLabel, actionTo, onAction }) => (
  <div className="empty" role="status">
    <div className="empty-icon">
      <i className={`fas ${icon}`} aria-hidden="true" />
    </div>
    <h3>{title}</h3>
    {message && <p>{message}</p>}
    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn btn-primary">
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && !actionTo && (
      <button type="button" className="btn btn-primary" onClick={onAction}>
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
