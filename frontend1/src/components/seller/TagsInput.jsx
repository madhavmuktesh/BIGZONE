import { useState } from "react";
import { MAX_TAG_LENGTH } from "./productFormUtils.js";

const TagsInput = ({ id, tags, onChange }) => {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  const commit = (raw) => {
    const value = raw.trim().toLowerCase();
    if (!value) return;
    if (value.length > MAX_TAG_LENGTH) {
      setError(`A tag can have at most ${MAX_TAG_LENGTH} characters`);
      return;
    }
    if (tags.includes(value)) {
      setError("That tag is already added");
      return;
    }
    onChange([...tags, value]);
    setDraft("");
    setError("");
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
    } else if (event.key === "Backspace" && !draft && tags.length) {
      onChange(tags.slice(0, -1));
    }
  };

  const removeTag = (tag) => onChange(tags.filter((t) => t !== tag));

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        Tags
      </label>
      <div className="row">
        <input
          id={id}
          className={`input ${error ? "is-invalid" : ""}`}
          value={draft}
          placeholder="Type a tag and press Enter"
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-help`}
          onChange={(e) => {
            setDraft(e.target.value);
            setError("");
          }}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="btn btn-secondary" onClick={() => commit(draft)} disabled={!draft.trim()}>
          Add
        </button>
      </div>
      {error ? (
        <span id={`${id}-help`} className="field-error" role="alert">
          {error}
        </span>
      ) : (
        <span id={`${id}-help`} className="field-help">
          Tags help buyers find your product. Up to {MAX_TAG_LENGTH} characters each, saved in lowercase.
        </span>
      )}
      {tags.length > 0 && (
        <ul className="pf-tags" aria-label="Added tags">
          {tags.map((tag) => (
            <li key={tag} className="badge badge-primary pf-tag">
              {tag}
              <button type="button" className="pf-tag-remove" aria-label={`Remove tag ${tag}`} onClick={() => removeTag(tag)}>
                <i className="fas fa-times" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TagsInput;
