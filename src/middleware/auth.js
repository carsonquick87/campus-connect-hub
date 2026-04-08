import { findUserById } from "../data/repository.js";
import { getBearerToken } from "../utils/http.js";
import { verifyJwt } from "../utils/security.js";

export const getAuthenticatedUser = async (req) => {
  const token = getBearerToken(req);

  if (!token) {
    return null;
  }

  const payload = verifyJwt(token);
  return findUserById(payload.sub);
};
