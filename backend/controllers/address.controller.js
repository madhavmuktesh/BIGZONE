import Address from "../models/Address.js";

const ADDRESS_FIELDS = [
  "country",
  "fullName",
  "mobile",
  "location",
  "house",
  "area",
  "pincode",
  "city",
  "state",
];

const MAX_ADDRESSES = 10;

const pickAddressFields = (body) => {
  const data = {};
  for (const field of ADDRESS_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  data.makeDefault = Boolean(body.makeDefault);
  return data;
};

const clearOtherDefaults = (userId, exceptId) =>
  Address.updateMany({ user: userId, _id: { $ne: exceptId } }, { makeDefault: false });

const validationResponse = (res, error) =>
  res.status(400).json({
    success: false,
    message: "Validation error",
    errors: Object.values(error.errors).map((e) => e.message),
  });

export const addAddress = async (req, res) => {
  try {
    const count = await Address.countDocuments({ user: req.id });
    if (count >= MAX_ADDRESSES) {
      return res
        .status(400)
        .json({ success: false, message: `You can save up to ${MAX_ADDRESSES} addresses.` });
    }

    const data = pickAddressFields(req.body);
    if (count === 0) data.makeDefault = true;

    const address = await Address.create({ ...data, user: req.id });
    if (address.makeDefault) await clearOtherDefaults(req.id, address._id);

    res.status(201).json({ success: true, address });
  } catch (error) {
    if (error.name === "ValidationError") return validationResponse(res, error);
    console.error("addAddress error:", error);
    res.status(500).json({ success: false, message: "Failed to save address" });
  }
};

export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.id }).sort({ makeDefault: -1, createdAt: -1 });
    res.json({ success: true, addresses });
  } catch (error) {
    console.error("getAddresses error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch addresses" });
  }
};

export const getAddressById = async (req, res) => {
  try {
    const address = await Address.findOne({ _id: req.params.id, user: req.id });
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });

    res.json({ success: true, address });
  } catch (error) {
    console.error("getAddressById error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch address" });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, user: req.id },
      pickAddressFields(req.body),
      { new: true, runValidators: true }
    );

    if (!address) return res.status(404).json({ success: false, message: "Address not found" });
    if (address.makeDefault) await clearOtherDefaults(req.id, address._id);

    res.json({ success: true, address });
  } catch (error) {
    if (error.name === "ValidationError") return validationResponse(res, error);
    console.error("updateAddress error:", error);
    res.status(500).json({ success: false, message: "Failed to update address" });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.id });
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });

    if (address.makeDefault) {
      const next = await Address.findOne({ user: req.id }).sort({ createdAt: -1 });
      if (next) await Address.updateOne({ _id: next._id }, { makeDefault: true });
    }

    res.json({ success: true, message: "Address deleted" });
  } catch (error) {
    console.error("deleteAddress error:", error);
    res.status(500).json({ success: false, message: "Failed to delete address" });
  }
};
