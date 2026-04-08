import { loginUser, registerUser } from "../services/auth-service.js";

export const register = async (body) => registerUser(body);

export const login = async (body) => loginUser(body);
