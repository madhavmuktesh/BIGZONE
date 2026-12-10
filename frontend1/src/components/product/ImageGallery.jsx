import { useRef, useState } from "react";

const ImageGallery = ({ images = [], name }) => {
  const [index, setIndex] = useState(0);
  const thumbRefs = useRef([]);
  const count = images.length;
  const current = images[Math.min(index, Math.max(count - 1, 0))];

  if (!count) {
    return (
      <div className="pd-gallery">
        <div className="pd-stage pd-stage-empty">
          <i className="fas fa-image" aria-hidden="true" />
          <span>No image available</span>
        </div>
      </div>
    );
  }

  const goTo = (next) => {
    const target = (next + count) % count;
    setIndex(target);
    thumbRefs.current[target]?.focus();
  };

  const onThumbKeyDown = (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      goTo(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1);
    }
  };

  return (
    <div className="pd-gallery">
      <div className="pd-stage">
        <img src={current.url} alt={`${name} (${index + 1} of ${count})`} />
        {count > 1 && (
          <>
            <button
              type="button"
              className="pd-stage-nav pd-stage-prev"
              onClick={() => setIndex((index - 1 + count) % count)}
              aria-label="Previous image"
            >
              <i className="fas fa-chevron-left" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pd-stage-nav pd-stage-next"
              onClick={() => setIndex((index + 1) % count)}
              aria-label="Next image"
            >
              <i className="fas fa-chevron-right" aria-hidden="true" />
            </button>
            <span className="pd-stage-count" aria-hidden="true">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="pd-thumbs" role="group" aria-label="Product images">
          {images.map((image, i) => (
            <button
              key={image.public_id || image.url}
              type="button"
              ref={(node) => {
                thumbRefs.current[i] = node;
              }}
              className={`pd-thumb ${i === index ? "is-active" : ""}`}
              onClick={() => setIndex(i)}
              onKeyDown={onThumbKeyDown}
              aria-label={`Show image ${i + 1} of ${count}`}
              aria-pressed={i === index}
              tabIndex={i === index ? 0 : -1}
            >
              <img src={image.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageGallery;
