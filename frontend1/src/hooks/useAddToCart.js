import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

export const useAddToCart = () => {
  const { isAuthenticated } = useAuth();
  const { addItemToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingId, setPendingId] = useState(null);

  const requireLogin = useCallback(
    (message = "Please sign in to continue") => {
      toast.error(message);
      sessionStorage.setItem("redirectAfterLogin", location.pathname + location.search);
      navigate("/login");
    },
    [location, navigate]
  );

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!isAuthenticated) {
        requireLogin("Please sign in to add items to your cart");
        return false;
      }

      setPendingId(product._id);
      try {
        await addItemToCart(product._id, quantity);
        toast.success(`Added "${product.productname}" to your cart`);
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
