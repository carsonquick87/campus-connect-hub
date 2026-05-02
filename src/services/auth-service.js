import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import {
  createUserRecord,
  findUserByEmail,
  findUserById,
  listPublicUsers,
  updateUserPasswordByEmail,
  updateUserRecord,
} from "../data/repository.js";
import { hashPassword, signJwt, verifyPassword } from "../utils/security.js";
import { sendOtpEmail } from "../utils/mailer.js";
import {
  ValidationError,
  requireEmail,
  requirePassword,
  requireString,
} from "../utils/validation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, "../../data/uploads");

const otpStore = new Map();
const OTP_EXPIRY_MS = 10 * 60 * 1000;

const generateOtp = () => `${Math.floor(100000 + Math.random() * 900000)}`;

export const sanitizeUser = (user) => ({
  id: user.id,
  firstName: user.firstName,
  lastName: user.lastName,
  name: user.name,
  email: user.email,
  role: "user",
  profilePictureUrl: user.profilePictureUrl ?? "",
  bannerUrl: user.bannerUrl ?? "",
  bio: user.bio ?? "",
  createdAt: user.createdAt,
});

export const registerUser = async ({ firstName, lastName, email, password, confirmPassword }) => {
  const normalizedFirstName = requireString(firstName, "firstName", { min: 2, max: 40 });
  const normalizedLastName = requireString(lastName, "lastName", { min: 2, max: 40 });
  const normalizedEmail = requireEmail(email);
  const normalizedPassword = requirePassword(password);

  if (await findUserByEmail(normalizedEmail)) {
    throw new ValidationError("email is already registered.");
  }

  if (confirmPassword !== undefined && normalizedPassword !== requirePassword(confirmPassword)) {
    throw new ValidationError("Passwords do not match.");
  }

  const user = await createUserRecord({
    firstName: normalizedFirstName,
    lastName: normalizedLastName,
    name: `${normalizedFirstName} ${normalizedLastName}`,
    email: normalizedEmail,
    passwordHash: hashPassword(normalizedPassword),
    role: "user",
    bio: "",
    bannerUrl: "",
  });

  return {
    token: signJwt({ sub: user.id, email: user.email, role: user.role }),
    user: sanitizeUser(user),
  };
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = requireEmail(email);
  const candidate = await findUserByEmail(normalizedEmail);

  if (!candidate || !verifyPassword(requirePassword(password), candidate.passwordHash)) {
    throw new ValidationError("Invalid email or password.");
  }

  return {
    token: signJwt({ sub: candidate.id, email: candidate.email, role: candidate.role }),
    user: sanitizeUser(candidate),
  };
};

export const requestPasswordResetOtp = async ({ email }) => {
  const normalizedEmail = requireEmail(email);
  const user = await findUserByEmail(normalizedEmail);

  if (!user) {
    throw new ValidationError("No account found for this IU email.");
  }

  const otp = generateOtp();
  otpStore.set(normalizedEmail, {
    otp,
    expiresAt: Date.now() + OTP_EXPIRY_MS,
  });

  const delivery = await sendOtpEmail({
    to: normalizedEmail,
    otp,
  });

  return {
    message: delivery.message,
    ...(delivery.previewOtp ? { previewOtp: delivery.previewOtp } : {}),
  };
};

export const forgotPassword = async ({ email, otp, newPassword }) => {
  const normalizedEmail = requireEmail(email);
  const record = otpStore.get(normalizedEmail);

  if (!record) {
    throw new ValidationError("No OTP request found for this IU email.");
  }

  if (record.expiresAt < Date.now()) {
    otpStore.delete(normalizedEmail);
    throw new ValidationError("OTP has expired. Please request a new one.");
  }

  if (requireString(otp, "otp", { min: 6, max: 6 }) !== record.otp) {
    throw new ValidationError("Invalid OTP.");
  }

  const user = await findUserByEmail(normalizedEmail);

  if (!user) {
    otpStore.delete(normalizedEmail);
    throw new ValidationError("No account found for this IU email.");
  }

  await updateUserPasswordByEmail(
    normalizedEmail,
    hashPassword(requirePassword(newPassword)),
  );
  otpStore.delete(normalizedEmail);

  return {
    message: "Password updated successfully. You can log in with your new password.",
  };
};

export const updateAccount = async ({ firstName, lastName, email, profilePictureUrl, bio, bannerUrl }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  const updates = {};

  if (firstName !== undefined) {
    updates.firstName = requireString(firstName, "firstName", { min: 2, max: 40 });
  }

  if (lastName !== undefined) {
    updates.lastName = requireString(lastName, "lastName", { min: 2, max: 40 });
  }

  if (email !== undefined) {
    const normalizedEmail = requireEmail(email);
    if (normalizedEmail !== currentUser.email) {
      if (await findUserByEmail(normalizedEmail)) {
        throw new ValidationError("email is already registered.");
      }
      updates.email = normalizedEmail;
    }
  }

  if (profilePictureUrl !== undefined) {
    updates.profilePictureUrl = typeof profilePictureUrl === "string" ? profilePictureUrl.trim() : "";
  }

  if (bio !== undefined) {
    updates.bio = typeof bio === "string" ? bio.trim().slice(0, 240) : "";
  }

  if (bannerUrl !== undefined) {
    updates.bannerUrl = typeof bannerUrl === "string" ? bannerUrl.trim() : "";
  }

  const updated = await updateUserRecord(currentUser.id, updates);
  return sanitizeUser(updated);
};

export const changePassword = async ({ currentPassword, newPassword }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  const fullUser = await findUserById(currentUser.id);

  if (!verifyPassword(requirePassword(currentPassword), fullUser.passwordHash)) {
    throw new ValidationError("Current password is incorrect.");
  }

  await updateUserRecord(currentUser.id, {
    passwordHash: hashPassword(requirePassword(newPassword)),
  });

  return { message: "Password updated successfully." };
};

export const listUsers = async (currentUser, query = {}) => {
  const users = await listPublicUsers(query.q?.trim().toLowerCase() ?? "");
  return users.map(sanitizeUser);
};

const MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

export const uploadAvatar = async ({ avatar }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  if (typeof avatar !== "string" || !avatar.startsWith("data:image/")) {
    throw new ValidationError("avatar must be a valid image data URL.");
  }

  if (avatar.length > 7 * 1024 * 1024) {
    throw new ValidationError("Image is too large. Maximum size is about 5MB.");
  }

  const match = avatar.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!match) {
    throw new ValidationError("avatar must be a valid base64 image data URL.");
  }

  const ext = MIME_TO_EXT[match[1]] ?? "jpg";
  const buffer = Buffer.from(match[2], "base64");

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const filename = `${currentUser.id}-${Date.now()}.${ext}`;
  const filepath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(filepath, buffer);

  // Remove old avatar if it was previously uploaded to this server.
  const existingUser = await findUserById(currentUser.id);
  if (existingUser?.profilePictureUrl?.startsWith("/uploads/")) {
    const oldPath = path.join(UPLOADS_DIR, path.basename(existingUser.profilePictureUrl));
    if (fs.existsSync(oldPath) && oldPath !== filepath) {
      fs.unlinkSync(oldPath);
    }
  }

  const updated = await updateUserRecord(currentUser.id, { profilePictureUrl: `/uploads/${filename}` });
  return sanitizeUser(updated);
};
