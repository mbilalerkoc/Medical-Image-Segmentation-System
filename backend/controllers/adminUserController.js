const adminUserService = require("../services/adminUserService");

const handleError = (res, error, fallback) => {
  console.error(`${fallback}:`, error.message);

  return res.status(error.statusCode || 500).json({
    basarili: false,
    mesaj: error.statusCode ? error.message : fallback,
    ...(error.statusCode ? {} : { hata: error.message }),
  });
};

exports.archiveUser = async (req, res) => {
  try {
    const kullanici = await adminUserService.archiveUser(req.params.id);

    return res.status(200).json({
      basarili: true,
      mesaj: "Kullanıcı arşive alındı.",
      kullanici,
    });
  } catch (error) {
    return handleError(res, error, "Kullanıcı arşivlenemedi.");
  }
};

exports.restoreUser = async (req, res) => {
  try {
    const kullanici = await adminUserService.restoreUser(req.params.id);

    return res.status(200).json({
      basarili: true,
      mesaj: "Kullanıcı arşivden çıkarıldı.",
      kullanici,
    });
  } catch (error) {
    return handleError(res, error, "Kullanıcı arşivden çıkarılamadı.");
  }
};

exports.getTransferOptions = async (req, res) => {
  try {
    const doktorlar = await adminUserService.getTransferOptions(req.params.id);

    return res.status(200).json({
      basarili: true,
      doktorlar,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Devir yapılabilecek doktorlar getirilemedi.",
    );
  }
};

exports.transferDoctorPatients = async (req, res) => {
  try {
    const devir = await adminUserService.transferDoctorPatients(
      req.params.id,
      req.body.yeniDoktorId,
    );

    return res.status(200).json({
      basarili: true,
      mesaj:
        "Hastalar ve ileri tarihli randevular yeni doktora aktarıldı. Eski doktor arşivlendi.",
      devir,
    });
  } catch (error) {
    return handleError(res, error, "Doktor devir işlemi gerçekleştirilemedi.");
  }
};
