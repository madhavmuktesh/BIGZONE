import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    country: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, match: [/^\d{10}$/, "Mobile must be 10 digits"] },
    location: { type: String, trim: true, default: "" },
    house: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true, match: [/^\d{6}$/, "Pincode must be 6 digits"] },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    makeDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Address", addressSchema);
