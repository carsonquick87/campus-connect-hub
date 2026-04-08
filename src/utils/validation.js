const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const iuEmailPattern = /^[^\s@]+@([a-z0-9-]+\.)*iu\.edu$/i;

export class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = "ValidationError";
    this.details = details;
  }
}

export const requireString = (value, field, { min = 1, max = 255 } = {}) => {
  if (typeof value !== "string") {
    throw new ValidationError(`${field} must be a string.`);
  }

  const trimmed = value.trim();

  if (trimmed.length < min || trimmed.length > max) {
    throw new ValidationError(`${field} must be between ${min} and ${max} characters.`);
  }

  return trimmed;
};

export const requireEmail = (value) => {
  const email = requireString(value, "email", { min: 5, max: 255 }).toLowerCase();

  if (!emailPattern.test(email)) {
    throw new ValidationError("email must be a valid email address.");
  }

  if (!iuEmailPattern.test(email)) {
    throw new ValidationError("email must be an IU email address.");
  }

  return email;
};

export const requirePassword = (value) =>
  requireString(value, "password", { min: 8, max: 128 });

export const requireDate = (value, field) => {
  const dateString = requireString(value, field, { min: 10, max: 30 });
  const timestamp = Date.parse(dateString);

  if (Number.isNaN(timestamp)) {
    throw new ValidationError(`${field} must be a valid ISO date string.`);
  }

  return new Date(timestamp).toISOString();
};

export const requirePositiveInteger = (value, field) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`${field} must be a positive integer.`);
  }

  return value;
};
