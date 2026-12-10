import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { toastAddedToCart } from "../utils/cartToast.js";

export const PENDING_CART_KEY = "pendingCartAdd";
export const AUTH_NOTICE_KEY = "authNotice";

export const useAddToCart = () => {
  const { isAuthenticated } = useAuth();
  const { addItemToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingId, setPendingId] = useState(null);

  const requireLogin = useCallback(
    (notice = "Sign in to continue.") => {
      sessionStorage.setItem(AUTH_NOTICE_KEY, notice);
      sessionStorage.setItem("redirectAfterLogin", location.pathname + location.search);
      navigate("/login");
    },
    [location, navigate]
  );

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!isAuthenticated) {
        sessionStorage.setItem(
          PENDING_CART_KEY,
          JSON.stringify({ productId: product._id, quantity, name: product.productname })
        );
        requireLogin(`Sign in to add "${product.productname}" to your cart. We will add it for you right after.`);
        return false;
      }

      setPendingId(product._id);
      try {
        await addItemToCart(product._id, quantity);
        toastAddedToCart(product.productname, quantity);
        return true;
      } catch (error) {
        toast.error(error.message || "Could not add item to cart");
        return false;
      } finally {
        setPendingId(null);
      }
    },
    [isAuthenticated, addItemToCart, requireLogin]
  );

  return { addToCart, pendingId, requireLogin, isAuthenticated };
};
