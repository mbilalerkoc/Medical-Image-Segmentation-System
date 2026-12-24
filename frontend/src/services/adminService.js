import api from "./api";

// Dashboard
export const getAdminStats = async (params = {}) => {
  const { data } = await api.get("/admin/stats", { params });
  return data;
};

// Klinikler
export const getAdminClinics = async (params = {}) => {
  const { data } = await api.get("/admin/clinics", { params });
  return data;
};

export const createAdminClinic = async (payload) => {
  const { data } = await api.post("/admin/clinics", payload);
  return data;
};

export const updateAdminClinic = async (id, payload) => {
  const { data } = await api.put(`/admin/clinics/${id}`, payload);
  return data;
};

export const archiveAdminClinic = async (id) => {
  const { data } = await api.patch(`/admin/clinics/${id}/archive`);
  return data;
};

export const restoreAdminClinic = async (id) => {
  const { data } = await api.patch(`/admin/clinics/${id}/restore`);
  return data;
};

// Doktorlar
export const getAdminDoctors = async (params = {}) => {
  const { data } = await api.get("/admin/doctors", { params });
  return data;
};

export const createAdminDoctor = async (payload) => {
  const { data } = await api.post("/admin/doctors", payload);
  return data;
};

export const updateAdminDoctor = async (id, payload) => {
  const { data } = await api.put(`/admin/doctors/${id}`, payload);
  return data;
};

export const archiveAdminDoctor = async (id) => {
  const { data } = await api.patch(`/admin/doctors/${id}/archive`);
  return data;
};

export const restoreAdminDoctor = async (id) => {
  const { data } = await api.patch(`/admin/doctors/${id}/restore`);
  return data;
};

// Hastalar & Devir
export const getAdminPatients = async (params = {}) => {
  const { data } = await api.get("/admin/patients", { params });
  return data;
};

export const createAdminPatient = async (payload) => {
  const { data } = await api.post("/admin/patients", payload);
  return data;
};

export const updateAdminPatient = async (id, payload) => {
  const { data } = await api.put(`/admin/patients/${id}`, payload);
  return data;
};

export const transferAdminPatient = async (id, payload) => {
  const { data } = await api.patch(`/admin/patients/${id}/transfer`, payload);
  return data;
};

export const archiveAdminPatient = async (id) => {
  const { data } = await api.patch(`/admin/patients/${id}/archive`);
  return data;
};

export const restoreAdminPatient = async (id) => {
  const { data } = await api.patch(`/admin/patients/${id}/restore`);
  return data;
};

// Randevular
export const getAdminAppointments = async (params = {}) => {
  const { data } = await api.get("/admin/appointments", { params });
  return data;
};

export const updateAdminAppointmentStatus = async (id, payload) => {
  const { data } = await api.patch(`/admin/appointments/${id}/status`, payload);
  return data;
};

// Analizler (KVKK Salt-Okunur)
export const getAdminAnalyses = async (params = {}) => {
  const { data } = await api.get("/admin/analyses", { params });
  return data;
};

export const getAdminAnalysisDetail = async (id) => {
  const { data } = await api.get(`/admin/analyses/${id}`);
  return data;
};

// Oturumlar & Denetim Kayıtları
export const getAdminSessions = async (params = {}) => {
  const { data } = await api.get("/admin/sessions", { params });
  return data;
};

export const terminateAdminSession = async (id) => {
  const { data } = await api.patch(`/admin/sessions/${id}/terminate`);
  return data;
};

export const getAdminAuditLogs = async (params = {}) => {
  const { data } = await api.get("/admin/audit-logs", { params });
  return data;
};

export const exportAdminAuditLogs = async (params = {}) => {
  const response = await api.get("/admin/audit-logs/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};
