import cloudinary from "../config/cloudinary.js";
import { User } from "../models/user.model.js";
import { Cart } from "../models/cart.model.js";
import Address from "../models/Address.js";
import { asyncHandler, escapeRegex, getPagination, buildPagination } from "../utils/helpers.js";

const isProduction = process.env.NODE_ENV === "production";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const baseCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "None" : "Lax",
  path: "/",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const PINCODE_REGEX = /^\d{6}$/;

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const isValidPassword = (password) => typeof password === "string" && password.length >= 6;

const publicUser = (user) => ({
  _id: user._id,
  fullname: user.fullname,
  email: user.email,
  phoneNumber: user.phoneNumber,
  role: user.role,
  profilePhoto: user.profilePhoto,
  profile: user.profile,
  ecoStats: user.ecoStats,
  isVerified: user.isVerified,
  createdAt: user.createdAt,
});

const sendTokenResponse = (user, statusCode, res, message) => {
  const token = user.generateAuthToken();
  if (!token) return fail(res, 500, "Failed to generate authentication token");

  return res
    .status(statusCode)
    .cookie("token", token, { ...baseCookieOptions, maxAge: SEVEN_DAYS_MS })
    .json({ success: true, message, token, user: publicUser(user) });
};

export const register = asyncHandler(async (req, res) => {
  const { fullname, email, phoneNumber, password, role } = req.body;

  if (!fullname?.trim()) return fail(res, 400, "Full name is required.");
  if (!email?.trim()) return fail(res, 400, "Email is required.");
  if (!EMAIL_REGEX.test(email.trim())) return fail(res, 400, "Please provide a valid email address.");
  if (!phoneNumber?.trim()) return fail(res, 400, "Phone number is required.");
  if (!PHONE_REGEX.test(phoneNumber)) return fail(res, 400, "Please provide a valid 10-digit phone number.");
  if (!isValidPassword(password)) return fail(res, 400, "Password must be at least 6 characters long.");

  const normalizedEmail = email.trim().toLowerCase();

  const [existingEmail, existingPhone] = await Promise.all([
    User.exists({ email: normalizedEmail }),
    User.exists({ phoneNumber }),
  ]);
  if (existingEmail) return fail(res, 409, "An account with this email already exists.");
  if (existingPhone) return fail(res, 409, "An account with this phone number already exists.");

  const user = await User.create({
    fullname: fullname.trim(),
    email: normalizedEmail,
    phoneNumber,
    password,
    role: role === "seller" ? "seller" : "user",
  });

  return sendTokenResponse(user, 201, res, "Account created successfully.");
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email?.trim() || !password) return fail(res, 400, "Email and password are required.");

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return fail(res, 401, "Invalid email or password.");
  }
  if (!user.isActive) return fail(res, 401, "Account has been deactivated.");

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  return sendTokenResponse(user, 200, res, "Login successful.");
});

export const logout = (_req, res) => {
  res.clearCookie("token", baseCookieOptions);
  return res.status(200).json({ success: true, message: "Logged out successfully" });
};

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.id);
  if (!user) return fail(res, 404, "User not found.");

  return res.status(200).json({ success: true, user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullname, phoneNumber, bio } = req.body;
  const updateData = {};

  if (fullname !== undefined) {
    if (!fullname.trim()) return fail(res, 400, "Full name cannot be empty.");
    updateData.fullname = fullname.trim();
  }

  if (phoneNumber !== undefined) {
    if (!PHONE_REGEX.test(phoneNumber)) {
      return fail(res, 400, "Please provide a valid 10-digit phone number.");
    }
    if (await User.exists({ phoneNumber, _id: { $ne: req.id } })) {
      return fail(res, 409, "Phone number already in use.");
    }
    updateData.phoneNumber = phoneNumber;
  }

  if (bio !== undefined) updateData["profile.bio"] = bio.trim().slice(0, 200);

  const user = await User.findByIdAndUpdate(req.id, updateData, { new: true, runValidators: true });
  if (!user) return fail(res, 404, "User not found.");

  return res.status(200).json({ success: true, message: "Profile updated successfully.", user });
});

export const updateProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 400, "Profile photo is required.");

  const user = await User.findById(req.id);
  if (!user) return fail(res, 404, "User not found.");

  const result = await cloudinary.uploader.upload(req.file.path, {
    folder: "profile_photos",
    width: 300,
    height: 300,
    crop: "fill",
    quality: "auto",
  });

  const previousPublicId = user.profilePhoto?.public_id;
  user.profilePhoto = { url: result.secure_url, public_id: result.public_id };
  await user.save();

  if (previousPublicId) {
    cloudinary.uploader.destroy(previousPublicId).catch((error) => console.error(error.message));
  }

  return res.status(200).json({
    success: true,
    message: "Profile photo updated successfully.",
    profilePhoto: user.profilePhoto,
  });
});

const validateAddressFields = ({ mobileNumber, pincode }) => {
  if (mobileNumber !== undefined && !PHONE_REGEX.test(mobileNumber)) {
    return "Please provide a valid 10-digit mobile number.";
  }
  if (pincode !== undefined && !PINCODE_REGEX.test(pincode)) {
    return "Please provide a valid 6-digit pincode.";
  }
  return null;
};

export const addAddress = asyncHandler(async (req, res) => {
  const { name, mobileNumber, landmark, city, pincode, state } = req.body;

  if (![name, mobileNumber, landmark, city, pincode].every((value) => value?.trim())) {
    return fail(res, 400, "All address fields are required.");
  }

  const fieldError = validateAddressFields({ mobileNumber, pincode });
  if (fieldError) return fail(res, 400, fieldError);

  const user = await User.findById(req.id);
  if (!user) return fail(res, 404, "User not found.");
  if (user.profile.address.length >= 5) return fail(res, 400, "Maximum 5 addresses allowed.");

  user.profile.address.push({
    name: name.trim(),
    mobileNumber,
    landmark: landmark.trim(),
    city: city.trim(),
    pincode,
    state: state?.trim(),
  });
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Address added successfully.", addresses: user.profile.address });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const { name, mobileNumber, landmark, city, pincode, state } = req.body;

  const fieldError = validateAddressFields({ mobileNumber, pincode });
  if (fieldError) return fail(res, 400, fieldError);

  const user = await User.findById(req.id);
  if (!user) return fail(res, 404, "User not found.");

  const address = user.profile.address.id(req.params.addressId);
  if (!address) return fail(res, 404, "Address not found.");

  if (name !== undefined) address.name = name.trim();
  if (mobileNumber !== undefined) address.mobileNumber = mobileNumber;
  if (landmark !== undefined) address.landmark = landmark.trim();
  if (city !== undefined) address.city = city.trim();
  if (pincode !== undefined) address.pincode = pincode;
  if (state !== undefined) address.state = state?.trim();

  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Address updated successfully.", addresses: user.profile.address });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.id);
  if (!user) return fail(res, 404, "User not found.");

  const address = user.profile.address.id(req.params.addressId);
  if (!address) return fail(res, 404, "Address not found.");

  address.deleteOne();
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Address deleted successfully.", addresses: user.profile.address });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email?.trim()) return fail(res, 400, "Email is required.");

  const message = "If an account exists with that email, a reset link has been sent.";
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) return res.status(200).json({ success: true, message });

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  if (!isProduction) {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    console.log(`Password reset link for ${user.email}: ${frontendUrl}/reset-password/${resetToken}`);
  }

  return res.status(200).json({ success: true, message });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!isValidPassword(password)) return fail(res, 400, "Password must be at least 6 characters long.");

  const user = await User.findOne({
    resetPasswordToken: User.hashResetToken(req.params.token),
    resetPasswordExpires: { $gt: Date.now() },
  });
  if (!user) return fail(res, 400, "Invalid or expired password reset token.");

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return sendTokenResponse(user, 200, res, "Password reset successful.");
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return fail(res, 400, "Current password and new password are required.");
  }
  if (!isValidPassword(newPassword)) {
    return fail(res, 400, "New password must be at least 6 characters long.");
  }

  const user = await User.findById(req.id).select("+password");
  if (!user) return fail(res, 404, "User not found.");
  if (!(await user.comparePassword(currentPassword))) {
    return fail(res, 400, "Current password is incorrect.");
  }

  user.password = newPassword;
  await user.save();

  return res.status(200).json({ success: true, message: "Password changed successfully." });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, role, search } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ fullname: pattern }, { email: pattern }];
  }

  const { pageNumber, pageSize, skip } = getPagination(page, limit, { defaultLimit: 20 });

  const [users, totalUsers] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(pageSize),
    User.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    users,
    pagination: buildPagination(pageNumber, pageSize, totalUsers, "totalUsers"),
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password) return fail(res, 400, "Password is required to delete account.");

  const user = await User.findById(req.id).select("+password");
  if (!user) return fail(res, 404, "User not found.");
  if (!(await user.comparePassword(password))) return fail(res, 400, "Incorrect password.");

  if (user.profilePhoto?.public_id) {
    await cloudinary.uploader.destroy(user.profilePhoto.public_id).catch((error) => console.error(error.message));
  }

  await Promise.all([
    Cart.deleteOne({ user: user._id }),
    Address.deleteMany({ user: user._id }),
    user.deleteOne(),
  ]);

  res.clearCookie("token", baseCookieOptions);
  return res.status(200).json({ success: true, message: "Account deleted successfully." });
});
