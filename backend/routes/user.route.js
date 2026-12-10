import express from "express";
import {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  updateProfilePhoto,
  addAddress,
  updateAddress,
  deleteAddress,
  forgotPassword,
  resetPassword,
  changePassword,
  getAllUsers,
  deleteAccount,
} from "../controllers/user.controller.js";
import { isAuthenticated, requireRole } from "../middlewares/isAuthenticated.js";
import upload, { cleanupFiles, handleMulterError } from "../middlewares/multer.js";
import { authLimiter } from "../middlewares/rateLimiter.js";
import { validateIdParam } from "../middlewares/validation.js";

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPassword);

router.use(isAuthenticated);

router.get("/me", getProfile);
router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.put(
  "/profile-photo",
  upload.single("profilePhoto"),
  handleMulterError,
  cleanupFiles,
  updateProfilePhoto
);

router.post("/change-password", changePassword);
router.delete("/account", deleteAccount);

router.post("/address", addAddress);
router.put("/address/:addressId", validateIdParam("addressId"), updateAddress);
router.delete("/address/:addressId", validateIdParam("addressId"), deleteAddress);

router.get("/", requireRole("admin"), getAllUsers);

export default router;
