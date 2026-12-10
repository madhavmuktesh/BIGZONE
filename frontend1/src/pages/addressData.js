export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const ADDRESS_FIELDS = [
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

export const pickAddressPayload = (address, overrides = {}) => {
  const payload = {};
  ADDRESS_FIELDS.forEach((field) => {
    payload[field] = address[field] ?? "";
  });
  payload.makeDefault = Boolean(address.makeDefault);
  return { ...payload, ...overrides };
};

export const addressLines = (address) =>
  [
    [address.house, address.area].filter(Boolean).join(", "),
    address.location,
    [address.city, address.state].filter(Boolean).join(", ") + (address.pincode ? ` - ${address.pincode}` : ""),
    address.country,
  ].filter(Boolean);
