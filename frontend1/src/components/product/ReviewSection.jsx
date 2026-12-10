import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import Stars from "../ui/Stars.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiRequest } from "../../services/api.js";
import ReviewForm from "./ReviewForm.jsx";

const PAGE_SIZE = 5;

const sameId = (a, b) => Boolean(a) && Boolean(b) && String(a) === String(b);

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const RatingSummary = ({ stats }) => {
  const total = stats?.totalReviews || 0;
  const distribution = stats?.ratingDistribution || {};

  return (
    <div className="pd-summary">
      <div className="pd-summary-score">
        <span className="pd-summary-avg">{Number(stats?.averageRating || 0).toFixed(1)}</span>
        <Stars rating={stats?.averageRating || 0} size="1rem" />
        <span className="muted text-sm">
          {total} {total === 1 ? "review" : "reviews"}
        </span>
      </div>
      <ul className="pd-bars" aria-label="Rating distribution">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = distribution[star] || 0;
          const percent = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={star} className="pd-bar-row">
              <span className="pd-bar-label">{star} star</span>
              <div className="progress" aria-hidden="true">
                <span className="pd-bar-fill" style={{ width: `${percent}%` }} />
              </div>
              <span className="pd-bar-count">{count}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const ReviewItem = ({ review, isOwn, helped, busy, onHelpful, onEdit, onDelete }) => {
  const name = review.user?.fullname || "Anonymous";

  return (
    <li className="pd-review">
      <div className="row">
        <span className="avatar" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="grow">
          <p className="fw-600">
            {name} {isOwn && <span className="badge badge-primary">Your review</span>}
          </p>
          <div className="row row-wrap pd-review-meta">
            <Stars rating={review.rating} />
            <span className="muted text-xs">{formatDate(review.createdAt)}</span>
          </div>
        </div>
      </div>
      <p className="pd-review-text">{review.review}</p>
      <div className="row row-wrap">
        {!isOwn && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onHelpful(review._id)}
            disabled={helped || busy}
            aria-pressed={helped}
          >
            <i className={`${helped ? "fas" : "far"} fa-thumbs-up`} aria-hidden="true" />
            {helped ? "Marked helpful" : "Helpful"}
          </button>
        )}
        {review.helpfulCount > 0 && (
          <span className="muted text-sm">
            {review.helpfulCount} {review.helpfulCount === 1 ? "person" : "people"} found this helpful
          </span>
        )}
        {isOwn && (
          <span className="pd-review-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>
              <i className="fas fa-pen" aria-hidden="true" /> Edit
            </button>
            <button type="button" className="btn btn-danger-outline btn-sm" onClick={onDelete}>
              <i className="fas fa-trash" aria-hidden="true" /> Delete
            </button>
          </span>
        )}
      </div>
    </li>
  );
};

const ReviewSection = ({ product, onProductChange }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [helpedIds, setHelpedIds] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const userId = isAuthenticated ? user?._id || user?.id : null;
  const reviews = [...(product.productreviews || [])].sort((a, b) => {
    const aOwn = sameId(a.user?._id, userId);
    const bOwn = sameId(b.user?._id, userId);
    if (aOwn !== bOwn) return aOwn ? -1 : 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  const ownReview = reviews.find((r) => sameId(r.user?._id, userId));
  const base = `/products/${product._id}/reviews`;

  const saveReview = async (payload, reviewId) => {
    setSubmitting(true);
    try {
      const data = await apiRequest(reviewId ? `${base}/${reviewId}` : base, {
        method: reviewId ? "PUT" : "POST",
        body: payload,
      });
      onProductChange(data.product);
      setEditingId(null);
      toast.success(reviewId ? "Review updated" : "Thanks for sharing your review");
    } catch (error) {
      toast.error(error.message || "Could not save your review");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const data = await apiRequest(`${base}/${deleteTarget}`, { method: "DELETE" });
      onProductChange(data.product);
      setDeleteTarget(null);
      toast.success("Review deleted");
    } catch (error) {
      toast.error(error.message || "Could not delete the review");
    } finally {
      setDeleting(false);
    }
  };

  const markHelpful = async (reviewId) => {
    if (!isAuthenticated) {
      toast.error("Please sign in to mark a review as helpful");
      return;
    }
    setBusyId(reviewId);
    try {
      const data = await apiRequest(`${base}/${reviewId}/helpful`, { method: "POST" });
      setHelpedIds((ids) => [...ids, reviewId]);
      if (data.helpfulCount === undefined) {
        toast("You already marked this review as helpful");
        return;
      }
      onProductChange({
        ...product,
        productreviews: product.productreviews.map((r) =>
          r._id === reviewId ? { ...r, helpfulCount: data.helpfulCount } : r
        ),
      });
      toast.success("Thanks for your feedback");
    } catch (error) {
      toast.error(error.message || "Could not record your vote");
    } finally {
      setBusyId(null);
    }
  };

  const rememberLocation = () => sessionStorage.setItem("redirectAfterLogin", location.pathname + location.search);

  return (
    <section className="pd-card" aria-labelledby="pd-reviews-title">
      <h2 id="pd-reviews-title" className="pd-section-title">
        Customer reviews
      </h2>

      <div className="pd-reviews-layout">
        <div className="stack pd-reviews-side">
          <RatingSummary stats={product.reviewStats} />

          {!isAuthenticated && (
            <div className="alert alert-info" role="note">
              <i className="fas fa-circle-info" aria-hidden="true" />
              <span>
                <Link to="/login" onClick={rememberLocation} className="fw-600">
                  Sign in
                </Link>{" "}
                to write a review or mark reviews as helpful.
              </span>
            </div>
          )}

          {isAuthenticated && !ownReview && (
            <div className="pd-write stack">
              <h3>Write a review</h3>
              <ReviewForm
                idPrefix="pd-new-review"
                submitLabel="Submit review"
                submitting={submitting}
                onSubmit={(payload) => saveReview(payload)}
              />
            </div>
          )}
        </div>

        <div>
          {reviews.length === 0 ? (
            <p className="muted pd-no-reviews">
              <i className="far fa-comment-dots" aria-hidden="true" /> No reviews yet. Be the first to share your
              experience.
            </p>
          ) : (
            <>
              <ul className="pd-review-list">
                {reviews.slice(0, visible).map((review) => {
                  const isOwn = sameId(review.user?._id, userId);
                  if (isOwn && editingId === review._id) {
                    return (
                      <li key={review._id} className="pd-review stack">
                        <h3>Edit your review</h3>
                        <ReviewForm
                          idPrefix={`pd-edit-${review._id}`}
                          initial={review}
                          submitLabel="Save changes"
                          submitting={submitting}
                          onSubmit={(payload) => saveReview(payload, review._id)}
                          onCancel={() => setEditingId(null)}
                        />
                      </li>
                    );
                  }
                  return (
                    <ReviewItem
                      key={review._id}
                      review={review}
                      isOwn={isOwn}
                      helped={
                        helpedIds.includes(review._id) ||
                        (review.helpfulUsers || []).some((helper) => sameId(helper, userId))
                      }
                      busy={busyId === review._id}
                      onHelpful={markHelpful}
                      onEdit={() => setEditingId(review._id)}
                      onDelete={() => setDeleteTarget(review._id)}
                    />
                  );
                })}
              </ul>
              {visible < reviews.length && (
                <button
                  type="button"
                  className="btn btn-secondary mt-4"
                  onClick={() => setVisible((count) => count + PAGE_SIZE)}
                >
                  Show more reviews ({reviews.length - visible} remaining)
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete your review?"
        message="This removes your review and rating from the product. This cannot be undone."
        confirmLabel="Delete review"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
};

export default ReviewSection;
