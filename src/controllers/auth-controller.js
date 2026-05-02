import {
  changePassword,
  forgotPassword,
  listUsers,
  loginUser,
  registerUser,
  requestPasswordResetOtp,
  updateAccount,
  uploadAvatar,
} from "../services/auth-service.js";

export const register = async (body) => registerUser(body);

export const login = async (body) => loginUser(body);

export const requestResetOtp = async (body) => requestPasswordResetOtp(body);

export const resetPassword = async (body) => forgotPassword(body);

export const updateAccountInfo = async (body, currentUser) => updateAccount(body, currentUser);

export const changeAccountPassword = async (body, currentUser) => changePassword(body, currentUser);

export const getUsers = async (currentUser, query) => listUsers(currentUser, query);

export const uploadAccountAvatar = async (body, currentUser) => uploadAvatar(body, currentUser);
