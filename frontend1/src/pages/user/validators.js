export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_REGEX = /^\d{10}$/;

export const passwordStrength = (password) => {
  if (!password) return { level: 0, label: "" };
  let level = 0;
  if (password.length >= 6) level += 1;
  if (password.length >= 10) level += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) level += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) level += 1;
  const labels = ["Weak", "Weak", "Fair", "Good", "Strong"];
  return { level: Math.max(level, 1), label: labels[Math.max(level, 1)] };
};

export const hasErrors = (errors) => Object.values(errors).some(Boolean);
