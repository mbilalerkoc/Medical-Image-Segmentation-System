const express = require("express");
const { protect, authorize } = require("../middlewares/authMiddleware");
const adminController = require("../controllers/adminController");

const router = express.Router();

// Tüm /api/admin/* uç noktaları yalnızca aktif oturumlu superadmin rolüne açıktır
router.use(protect, authorize("superadmin"));

// Dashboard İstatistikleri
router.get("/stats", adminController.getDashboardStats);

// Klinikler
router.get("/clinics", adminController.getClinics);
router.post("/clinics", adminController.createClinic);
router.put("/clinics/:id", adminController.updateClinic);
router.patch("/clinics/:id/archive", adminController.archiveClinic);
router.patch("/clinics/:id/restore", adminController.restoreClinic);

// Doktorlar
router.get("/doctors", adminController.getDoctors);
router.post("/doctors", adminController.createDoctor);
router.put("/doctors/:id", adminController.updateDoctor);
router.patch("/doctors/:id/archive", adminController.archiveDoctor);
router.patch("/doctors/:id/restore", adminController.restoreDoctor);

// Hastalar & Devir
router.get("/patients", adminController.getPatients);
router.post("/patients", adminController.createPatient);
router.put("/patients/:id", adminController.updatePatient);
router.patch("/patients/:id/transfer", adminController.transferPatient);
router.patch("/patients/:id/archive", adminController.archivePatient);
router.patch("/patients/:id/restore", adminController.restorePatient);

// Randevular
router.get("/appointments", adminController.getAppointments);
router.patch(
  "/appointments/:id/status",
  adminController.updateAppointmentStatus,
);

// Analizler (Salt-okunur KVKK denetimi)
router.get("/analyses", adminController.getAnalyses);
router.get("/analyses/:id", adminController.getAnalysisDetail);

// Oturumlar
router.get("/sessions", adminController.getSessions);
router.patch("/sessions/:id/terminate", adminController.terminateSession);

// Denetim Kayıtları
router.get("/audit-logs", adminController.getAuditLogs);
router.get("/audit-logs/export", adminController.exportAuditLogs);

module.exports = router;
