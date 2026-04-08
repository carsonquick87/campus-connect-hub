import { createUserRecord, findUserByEmail } from "../data/repository.js";
import { hashPassword, signJwt, verifyPassword } from "../utils/security.js";
import {
  ValidationError,
  requireEmail,
  requirePassword,
  requireString,
} from "../utils/validation.js";

export const sanitizeUser = (user) => ({
  id: user.id,
  firstName: user.firstName,
  lastName: user.lastName,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

export const registerUser = async ({
  firstName,
  lastName,
  email,
  password,
  role = "student",
}) => {
  const normalizedRole = requireString(role, "role", { min: 4, max: 32 });

  if (!["student", "org_admin", "admin"].includes(normalizedRole)) {
    throw new ValidationError("role must be student, org_admin, or admin.");
  }

  const normalizedFirstName = requireString(firstName, "firstName", { min: 2, max: 40 });
  const normalizedLastName = requireString(lastName, "lastName", { min: 2, max: 40 });
  const normalizedEmail = requireEmail(email);

  if (await findUserByEmail(normalizedEmail)) {
    throw new ValidationError("email is already registered.");
  }

  const user = await createUserRecord({
    firstName: normalizedFirstName,
    lastName: normalizedLastName,
    name: `${normalizedFirstName} ${normalizedLastName}`,
    email: normalizedEmail,
    passwordHash: hashPassword(requirePassword(password)),
    role: normalizedRole,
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
