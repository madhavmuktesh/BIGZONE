import { useState } from "react";

const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;
const RATING_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

const ReviewForm = ({ idPrefix, initial, submitLabel, submitting, onSubmit, onCancel }) => {
  const [rating, setRating] = useState(initial?.rating || 0);
  const [text, setText] = useState(initial?.review || "");
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    const next = {};
    if (!rating) next.rating = "Please choose a star rating.";
    if (trimmed.length < MIN_LENGTH) next.review = `Write at least ${MIN_LENGTH} characters.`;
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({ rating, review: trimmed });
  };

  const textId = `${idPrefix}-text`;

  return (
    <form className="pd-form stack" onSubmit={handleSubmit} noValidate>
      <fieldset className="pd-rate" aria-describedby={errors.rating ? `${idPrefix}-rating-error` : undefined}>
        <legend className="label">
          Your rating <span className="req">*</span>
        </legend>
        <div className="row">
          <div className="pd-rate-stars">
            {RATING_LABELS.map((label, i) => {
              const value = i + 1;
              return (
                <label key={value} className={`pd-rate-star ${value <= rating ? "is-on" : ""}`}>
                  <input
                    type="radio"
                    name={`${idPrefix}-rating`}
                    className="sr-only"
                    value={value}
                    checked={rating === value}
                    onChange={() => setRating(value)}
                  />
                  <i className="fas fa-star" aria-hidden="true" />
                  <span className="sr-only">
                    {value} {value === 1 ? "star" : "stars"} - {label}
                  </span>
                </label>
              );
            })}
          </div>
          {rating > 0 && <span className="muted text-sm">{RATING_LABELS[rating - 1]}</span>}
        </div>
        {errors.rating && (
          <p className="field-error" id={`${idPrefix}-rating-error`} role="alert">
            {errors.rating}
          </p>
        )}
      </fieldset>

      <div className="field">
        <label className="label" htmlFor={textId}>
          Your review <span className="req">*</span>
        </label>
        <textarea
          id={textId}
          className={`textarea ${errors.review ? "is-invalid" : ""}`}
          value={text}
          maxLength={MAX_LENGTH}
          onChange={(event) => setText(event.target.value)}
          placeholder="What did you like or dislike? How did you use it?"
          aria-invalid={Boolean(errors.review)}
          aria-describedby={errors.review ? `${textId}-error` : undefined}
        />
        <div className="row row-between">
          {errors.review ? (
            <p className="field-error" id={`${textId}-error`} role="alert">
              {errors.review}
            </p>
          ) : (
            <span className="field-help">Minimum {MIN_LENGTH} characters</span>
          )}
          <span className="field-help">
            {text.length}/{MAX_LENGTH}
          </span>
        </div>
      </div>

      <div className="row row-wrap">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <span className="spinner" aria-hidden="true" />}
          {submitting ? "Saving" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default ReviewForm;
