import React, { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import api from "../services/api";
import {
  clearAuth,
  clearLegacyAuth,
  getHomePathByRole,
  getToken,
  getUser,
  setUser,
} from "../utils/authStorage";

const RoleRoute = ({ allowedRoles, verifySession = false }) => {
  const token = getToken();
  const [status, setStatus] = useState(
    !token ? "unauthorized" : verifySession ? "checking" : "ready",
  );

  useEffect(() => {
    clearLegacyAuth();

    if (!token) {
      clearAuth();
      setStatus("unauthorized");
      return;
    }

    if (!verifySession) {
      setStatus("ready");
      return;
    }

    let cancelled = false;

    api
      .get("/auth/me")
      .then((res) => {
        if (cancelled) return;
        const verifiedUser = res.data?.kullanici;
        if (!verifiedUser) {
          clearAuth();
          setStatus("unauthorized");
          return;
        }
        setUser(verifiedUser);
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        clearAuth();
        setStatus("unauthorized");
      });

    return () => {
      cancelled = true;
    };
  }, [token, verifySession]);

  if (status === "checking") {
    return null;
  }

  const user = getUser();

  if (status === "unauthorized" || !token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return <Navigate to={getHomePathByRole(user.rol)} replace />;
  }

  return <Outlet />;
};

export default RoleRoute;