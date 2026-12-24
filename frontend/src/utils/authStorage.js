const TOKEN_KEY = "token";
const USER_KEY = "user";

export const clearLegacyAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

export const getUser = () => {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    clearAuth();
    return null;
  }
};

export const setAuth = (token, user) => {
  clearLegacyAuth();
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
};

export const setUser = (user) => {
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(USER_KEY);
  }
};

export const clearAuth = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  clearLegacyAuth();
};

export const getHomePathByRole = (rol) => {
  if (rol === "doktor") return "/dashboard";
  if (rol === "hasta") return "/patient/dashboard";
  if (rol === "superadmin") return "/admin/dashboard";
  return "/login";
};
