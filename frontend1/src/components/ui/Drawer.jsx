import { useEffect, useRef } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap.js";

const Drawer = ({ open, onClose, title, side = "left", children }) => {
  const panelRef = useRef(null);
  useFocusTrap(open, panelRef, ".drawer-nav a");
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  return (
    <div className={`drawer ${open ? "is-open" : ""}`} inert={!open}>
      <div className="drawer-backdrop" role="presentation" onClick={onClose} />
      <aside ref={panelRef} tabIndex={-1} className={`drawer-panel drawer-${side}`} role="dialog" aria-modal={open} aria-label={title}>
        <div className="drawer-head">
          <strong>{title}</strong>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close menu">
            <i className="fas fa-times" aria-hidden="true" />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
};

export default Drawer;
