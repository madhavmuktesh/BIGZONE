import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext.jsx";

const WishlistContext = createContext(null);

const storageKey = (userId) => `bz-wishlist:${userId || "guest"}`;

const readIds = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const key = storageKey(user?._id);
  const [ids, setIds] = useState(() => readIds(key));

  useEffect(() => {
    const own = readIds(key);
    if (!user?._id) {
      setIds(own);
      return;
    }

    const guestKey = storageKey(null);
    const guestIds = readIds(guestKey);
    const merged = [...new Set([...own, ...guestIds])];
    setIds(merged);
    if (guestIds.length) {
      try {
        localStorage.setItem(key, JSON.stringify(merged));
        localStorage.removeItem(guestKey);
      } catch {
        setIds(own);
      }
    }
  }, [key, user?._id]);

  const persist = useCallback(
    (next) => {
      setIds(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        toast.error("Could not save your wishlist on this device");
      }
    },
    [key]
  );

  const toggle = useCallback(
    (product) => {
      const id = product._id;
      if (ids.includes(id)) {
        persist(ids.filter((item) => item !== id));
        toast.success("Removed from wishlist");
      } else {
        persist([id, ...ids]);
        toast.success("Saved to wishlist");
      }
    },
    [ids, persist]
  );

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      has: (id) => ids.includes(id),
      toggle,
      remove: (id) => persist(ids.filter((item) => item !== id)),
      prune: (gone) => persist(ids.filter((item) => !gone.includes(item))),
    }),
    [ids, toggle, persist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within a WishlistProvider");
  return context;
};
