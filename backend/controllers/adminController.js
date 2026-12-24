const adminService = require("../services/adminService");
const adminStatsService = require("../services/adminStatsService");
const { getRequestMeta } = require("../utils/requestMeta");

const handleError = (res, error, defaultMessage, logLabel) => {
  console.error(`${logLabel}:`, error.message);
  return res.status(error.status || 500).json({
    basarili: false,
    mesaj: error.status ? error.message : defaultMessage,
    ...(error.status ? {} : { hata: error.message }),
  });
};

// --- KLİNİKLER ---
exports.getClinics = async (req, res) => {
  try {
    const klinikler = await adminService.listClinics(req.query);
    return res.status(200).json({ basarili: true, klinikler });
  } catch (error) {
    return handleError(res, error, "Klinikler listelenemedi.", "ADMIN CLINIC LIST");
  }
};

exports.createClinic = async (req, res) => {
  try {
    const klinik = await adminService.createClinic(
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(201).json({
      basarili: true,
      mesaj: "Klinik başarıyla oluşturuldu.",
      klinik,
    });
  } catch (error) {
    return handleError(res, error, "Klinik oluşturulamadı.", "ADMIN CLINIC CREATE");
  }
};

exports.updateClinic = async (req, res) => {
  try {
    const klinik = await adminService.updateClinic(
      req.params.id,
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Klinik bilgileri güncellendi.",
      klinik,
    });
  } catch (error) {
    return handleError(res, error, "Klinik güncellenemedi.", "ADMIN CLINIC UPDATE");
  }
};

exports.archiveClinic = async (req, res) => {
  try {
    const klinik = await adminService.archiveClinic(
      req.params.id,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Klinik arşivlendi.",
      klinik,
    });
  } catch (error) {
    return handleError(res, error, "Klinik arşivlenemedi.", "ADMIN CLINIC ARCHIVE");
  }
};

exports.restoreClinic = async (req, res) => {
  try {
    const klinik = await adminService.restoreClinic(
      req.params.id,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Klinik arşivden çıkarıldı.",
      klinik,
    });
  } catch (error) {
    return handleError(res, error, "Klinik geri alınamadı.", "ADMIN CLINIC RESTORE");
  }
};

// --- DOKTORLAR ---
exports.getDoctors = async (req, res) => {
  try {
    const doktorlar = await adminService.listDoctors(req.query);
    return res.status(200).json({ basarili: true, doktorlar });
  } catch (error) {
    return handleError(res, error, "Doktorlar listelenemedi.", "ADMIN DOCTOR LIST");
  }
};

exports.createDoctor = async (req, res) => {
  try {
    const result = await adminService.createDoctor(
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(201).json({
      basarili: true,
      mesaj: result.mailSent
        ? "Doktor oluşturuldu ve davet e-postası gönderildi."
        : "Doktor oluşturuldu ancak davet e-postası gönderilemedi.",
      doktor: result.doktor,
      mail_gonderildi: result.mailSent,
      invite_link: result.inviteLink,
    });
  } catch (error) {
    return handleError(res, error, "Doktor oluşturulamadı.", "ADMIN DOCTOR CREATE");
  }
};

exports.updateDoctor = async (req, res) => {
  try {
    const doktor = await adminService.updateDoctor(
      req.params.id,
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Doktor bilgileri güncellendi.",
      doktor,
    });
  } catch (error) {
    return handleError(res, error, "Doktor güncellenemedi.", "ADMIN DOCTOR UPDATE");
  }
};

exports.archiveDoctor = async (req, res) => {
  try {
    const sonuc = await adminService.archiveDoctor(
      req.params.id,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Doktor arşivlendi ve açık oturumları sonlandırıldı.",
      sonuc,
    });
  } catch (error) {
    return handleError(res, error, "Doktor arşivlenemedi.", "ADMIN DOCTOR ARCHIVE");
  }
};

exports.restoreDoctor = async (req, res) => {
  try {
    const sonuc = await adminService.restoreDoctor(
      req.params.id,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Doktor arşivden çıkarıldı.",
      sonuc,
    });
  } catch (error) {
    return handleError(res, error, "Doktor geri alınamadı.", "ADMIN DOCTOR RESTORE");
  }
};

// --- HASTALAR & DEVİR ---
exports.getPatients = async (req, res) => {
  try {
    const hastalar = await adminService.listPatients(req.query);
    return res.status(200).json({ basarili: true, hastalar });
  } catch (error) {
    return handleError(res, error, "Hastalar listelenemedi.", "ADMIN PATIENT LIST");
  }
};

exports.createPatient = async (req, res) => {
  try {
    const result = await adminService.createPatient(
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(201).json({
      basarili: true,
      mesaj: result.mailSent
        ? "Hasta kaydedildi ve davet e-postası gönderildi."
        : "Hasta kaydedildi ancak davet e-postası gönderilemedi.",
      hasta: result.hasta,
      mail_gonderildi: result.mailSent,
      invite_link: result.inviteLink,
    });
  } catch (error) {
    return handleError(res, error, "Hasta oluşturulamadı.", "ADMIN PATIENT CREATE");
  }
};

exports.updatePatient = async (req, res) => {
  try {
    const hasta = await adminService.updatePatient(
      req.params.id,
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Hasta bilgileri güncellendi.",
      hasta,
    });
  } catch (error) {
    return handleError(res, error, "Hasta güncellenemedi.", "ADMIN PATIENT UPDATE");
  }
};

exports.transferPatient = async (req, res) => {
  try {
    const hasta = await adminService.transferPatient(
      req.params.id,
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Hasta seçilen doktora devredildi.",
      hasta,
    });
  } catch (error) {
    return handleError(res, error, "Hasta devredilemedi.", "ADMIN PATIENT TRANSFER");
  }
};

exports.archivePatient = async (req, res) => {
  try {
    const sonuc = await adminService.archivePatient(
      req.params.id,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Hasta arşivlendi ve açık oturumları sonlandırıldı.",
      sonuc,
    });
  } catch (error) {
    return handleError(res, error, "Hasta arşivlenemedi.", "ADMIN PATIENT ARCHIVE");
  }
};

exports.restorePatient = async (req, res) => {
  try {
    const sonuc = await adminService.restorePatient(
      req.params.id,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Hasta arşivden çıkarıldı.",
      sonuc,
    });
  } catch (error) {
    return handleError(res, error, "Hasta geri alınamadı.", "ADMIN PATIENT RESTORE");
  }
};

// --- RANDEVULAR ---
exports.getAppointments = async (req, res) => {
  try {
    const randevular = await adminService.listAppointments(req.query);
    return res.status(200).json({ basarili: true, randevular });
  } catch (error) {
    return handleError(
      res,
      error,
      "Randevular listelenemedi.",
      "ADMIN APPOINTMENT LIST"
    );
  }
};

exports.updateAppointmentStatus = async (req, res) => {
  try {
    const randevu = await adminService.updateAppointmentStatus(
      req.params.id,
      req.body,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Randevu durumu güncellendi.",
      randevu,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Randevu durumu güncellenemedi.",
      "ADMIN APPOINTMENT STATUS"
    );
  }
};

// --- ANALİZLER (SALT-OKUNUR KVKK DENETİMİ) ---
exports.getAnalyses = async (req, res) => {
  try {
    const analizler = await adminService.listAnalyses(req.query);
    return res.status(200).json({ basarili: true, analizler });
  } catch (error) {
    return handleError(res, error, "Analizler listelenemedi.", "ADMIN ANALYSIS LIST");
  }
};

exports.getAnalysisDetail = async (req, res) => {
  try {
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const analiz = await adminService.getAnalysisDetailReadOnly(
      req.params.id,
      baseUrl,
      req.user,
      getRequestMeta(req)
    );
    return res.status(200).json({ basarili: true, analiz });
  } catch (error) {
    return handleError(
      res,
      error,
      "Analiz detayı getirilemedi.",
      "ADMIN ANALYSIS DETAIL"
    );
  }
};

// --- OTURUMLAR ---
exports.getSessions = async (req, res) => {
  try {
    const oturumlar = await adminService.listSessions(req.query, req.sessionId);
    return res.status(200).json({ basarili: true, oturumlar });
  } catch (error) {
    return handleError(res, error, "Oturumlar listelenemedi.", "ADMIN SESSION LIST");
  }
};

exports.terminateSession = async (req, res) => {
  try {
    const sonuc = await adminService.terminateSession(
      req.params.id,
      req.user,
      req.sessionId,
      getRequestMeta(req)
    );
    return res.status(200).json({
      basarili: true,
      mesaj: "Oturum başarıyla sonlandırıldı.",
      sonuc,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Oturum sonlandırılamadı.",
      "ADMIN SESSION TERMINATE"
    );
  }
};

// --- DENETİM KAYITLARI ---
exports.getAuditLogs = async (req, res) => {
  try {
    const data = await adminService.listAuditLogs(req.query);
    return res.status(200).json({ basarili: true, ...data });
  } catch (error) {
    return handleError(res, error, "Denetim kayıtları alınamadı.", "ADMIN AUDIT LIST");
  }
};

exports.exportAuditLogs = async (req, res) => {
  try {
    const csv = await adminService.exportAuditLogsCsv(
      req.query,
      req.user,
      getRequestMeta(req)
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="pathovision_audit_logs_${Date.now()}.csv"`
    );
    return res.status(200).send(csv);
  } catch (error) {
    return handleError(
      res,
      error,
      "Denetim kayıtları dışa aktarılamadı.",
      "ADMIN AUDIT EXPORT"
    );
  }
};

// --- DASHBOARD İSTATİSTİKLERİ ---
exports.getDashboardStats = async (req, res) => {
  try {
    const istatistikler = await adminStatsService.getDashboardStats(req.query);
    return res.status(200).json({ basarili: true, ...istatistikler });
  } catch (error) {
    return handleError(
      res,
      error,
      "Dashboard istatistikleri alınamadı.",
      "ADMIN DASHBOARD STATS"
    );
  }
};