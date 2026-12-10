import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const userSchema = new mongoose.Schema(
  {
    fullname: { type: String, required: [true, "Full name is required."], trim: true },
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/\S+@\S+\.\S+/, "Email is invalid."],
    },
    phoneNumber: {
      type: String,
      required: [true, "Phone number is required."],
      unique: true,
      match: [/^\d{10}$/, "Please fill a valid 10-digit phone number."],
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      minlength: [6, "Password must be at least 6 characters long."],
      select: false,
    },
    role: { type: String, enum: ["user", "seller", "admin"], default: "user" },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
    profilePhoto: { url: String, public_id: String },
    isVerified: { type: Boolean, default: false },
    profile: {
      bio: { type: String, maxlength: 200 },
    },
    ecoStats: {
      totalEcoScore: { type: Number, default: 0, min: 0 },
      totalCo2SavedKg: { type: Number, default: 0, min: 0 },
      ecoOrderCount: { type: Number, default: 0, min: 0 },
      lastUpdated: { type: Date, default: null },
    },
    tokenVersion: { type: Number, default: 0 },
    resetPasswordToken: { type: String, select: false, index: { sparse: true } },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.statics.burnPasswordCheck = (candidatePassword) => bcrypt.compare(candidatePassword, DUMMY_HASH);

userSchema.methods.generateAuthToken = function () {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET is not defined.");
    return null;
  }

  return jwt.sign({ id: this._id, role: this.role, tv: this.tokenVersion || 0 }, secret, {
    algorithm: "HS256",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

userSchema.statics.hashResetToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");
  this.resetPasswordToken = this.constructor.hashResetToken(resetToken);
  this.resetPasswordExpires = Date.now() + 10 * 60 * 1000;
  return resetToken;
};

userSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.tokenVersion;
    return ret;
  },
});
userSchema.set("toObject", { virtuals: true });

export const User = mongoose.model("User", userSchema);
