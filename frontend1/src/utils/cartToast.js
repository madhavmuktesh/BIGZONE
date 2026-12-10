import { createElement } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

export const toastAddedToCart = (name, quantity = 1) =>
  toast.success(
    createElement(
      "span",
      { className: "toast-action" },
      `Added ${quantity > 1 ? `${quantity} × ` : ""}${name}`,
      createElement(Link, { to: "/cart", className: "toast-link", onClick: () => toast.dismiss() }, "View cart")
    )
  );
