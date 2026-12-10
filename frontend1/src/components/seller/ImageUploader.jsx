import { useEffect, useRef, useState } from "react";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGES,
  keptImageCount,
  uid,
} from "./productFormUtils.js";

const formatSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const NewImageTile = ({ file, onRemove }) => {
  const [src, setSrc] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <li className="pf-tile">
      {src && <img src={src} alt={`Preview of ${file.name}`} />}
      <span className="pf-tile-meta" title={file.name}>
        {formatSize(file.size)}
      </span>
      <button type="button" className="pf-tile-btn" aria-label={`Remove ${file.name}`} onClick={onRemove}>
        <i className="fas fa-times" aria-hidden="true" />
      </button>
    </li>
  );
};

const ExistingImageTile = ({ image, index, removed, onToggle }) => (
  <li className={`pf-tile ${removed ? "is-removed" : ""}`}>
    <img src={image.url} alt={`Current product image ${index + 1}`} />
    <span className="pf-tile-meta">{removed ? "Will be removed" : "Saved"}</span>
    <button
      type="button"
      className="pf-tile-btn"
      aria-label={removed ? `Keep image ${index + 1}` : `Remove image ${index + 1}`}
      aria-pressed={removed}
      onClick={onToggle}
    >
      <i className={`fas ${removed ? "fa-rotate-left" : "fa-trash"}`} aria-hidden="true" />
    </button>
  </li>
);

const ImageUploader = ({ id, product, error, onChange }) => {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");
  const kept = keptImageCount(product);

  const addFiles = (fileList) => {
    const problems = [];
    const accepted = [];
    let room = MAX_IMAGES - kept;

    Array.from(fileList).forEach((file) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type) || !ALLOWED_IMAGE_EXTENSIONS.test(file.name)) {
        problems.push(`${file.name} is not a JPG, PNG, WebP or GIF image`);
      } else if (file.size > MAX_FILE_SIZE) {
        problems.push(`${file.name} is larger than 10 MB`);
      } else if (room <= 0) {
        problems.push(`${file.name} was skipped, the limit is ${MAX_IMAGES} images`);
      } else {
        accepted.push({ id: uid(), file });
        room -= 1;
      }
    });

    setNotice(problems.join(". "));
    if (accepted.length) onChange({ newImages: [...product.newImages, ...accepted] });
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) addFiles(event.dataTransfer.files);
  };

  const onPick = (event) => {
    if (event.target.files?.length) addFiles(event.target.files);
    event.target.value = "";
  };

  const toggleExisting = (publicId) => {
    const removedIds = product.removedIds.includes(publicId)
      ? product.removedIds.filter((idValue) => idValue !== publicId)
      : [...product.removedIds, publicId];
    onChange({ removedIds });
  };

  const removeNew = (imageId) => onChange({ newImages: product.newImages.filter((img) => img.id !== imageId) });

  return (
    <div className="field">
      <span className="label" id={`${id}-label`}>
        Images <span className="req" aria-hidden="true">*</span>
      </span>
      <div
        className={`pf-drop ${dragging ? "is-dragging" : ""} ${error ? "is-invalid" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <i className="fas fa-cloud-arrow-up pf-drop-icon" aria-hidden="true" />
        <p className="fw-600">Drag and drop images here</p>
        <p className="muted text-sm">JPG, PNG, WebP or GIF, up to 10 MB each. {kept} of {MAX_IMAGES} used.</p>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={kept >= MAX_IMAGES}
          onClick={() => inputRef.current?.click()}
        >
          <i className="fas fa-images" aria-hidden="true" /> Choose files
        </button>
        <input
          ref={inputRef}
          id={id}
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          onChange={onPick}
        />
      </div>

      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
      {notice && (
        <span className="field-error" role="status">
          {notice}
        </span>
      )}

      {(product.existingImages.length > 0 || product.newImages.length > 0) && (
        <ul className="pf-tiles" aria-label="Product images">
          {product.existingImages.map((image, index) => (
            <ExistingImageTile
              key={image.public_id}
              image={image}
              index={index}
              removed={product.removedIds.includes(image.public_id)}
              onToggle={() => toggleExisting(image.public_id)}
            />
          ))}
          {product.newImages.map((image) => (
            <NewImageTile key={image.id} file={image.file} onRemove={() => removeNew(image.id)} />
          ))}
        </ul>
      )}
    </div>
  );
};

export default ImageUploader;
