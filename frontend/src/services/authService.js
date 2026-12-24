import api from "./api";
import { clearAuth } from "../utils/authStorage";

export const loginUser = async (email, sifre) => {
  const response = await api.post("/auth/login", {
    email,
    sifre,
  });

  return response.data;
};

export const setPassword = async (token, sifre) => {
  const response = await api.post("/auth/set-password", {
    token,
    sifre,
  });

  return response.data;
};

export const logoutUser = () => {
  clearAuth();
};