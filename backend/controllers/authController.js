const authService = require("../services/authService");
const { getRequestMeta } = require("../utils/requestMeta");

const handleError = (res, error, defaultMessage, logLabel) => {
  console.error(`${logLabel}:`, error.message);

  return res.status(error.status || 500).json({
    basarili: false,
    mesaj: error.status ? error.message : defaultMessage,
    ...(error.status
      ? {}
      : {
          hata: error.message,
        }),
  });
};

exports.login = async (req, res) => {
  try {
    const { email, sifre } = req.body;
    const meta = getRequestMeta(req);

    const result = await authService.login(email, sifre, meta);

    return res.status(200).json({
      basarili: true,
      token: result.token,
      kullanici: result.kullanici,
    });
  } catch (error) {
    return handleError(res, error, "Giriş işlemi başarısız.", "LOGIN HATASI");
  }
};

exports.logout = async (req, res) => {
  try {
    const meta = getRequestMeta(req);
    await authService.logout(req.user, req.sessionId, meta);

    return res.status(200).json({
      basarili: true,
      mesaj: "Oturum başarıyla kapatıldı.",
    });
  } catch (error) {
    return handleError(res, error, "Çıkış işlemi başarısız.", "LOGOUT HATASI");
  }
};

exports.setPassword = async (req, res) => {
  try {
    const { token, sifre } = req.body;
    const meta = getRequestMeta(req);

    const result = await authService.setPassword(token, sifre, meta);

    return res.status(200).json({
      basarili: true,
      token: result.token,
      kullanici: result.kullanici,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Şifre belirlenirken hata oluştu.",
      "ŞİFRE BELİRLEME HATASI",
    );
  }
};

exports.createDoctor = async (req, res) => {
  try {
    const meta = getRequestMeta(req);
    const result = await authService.createDoctor(req.body, req.user, meta);

    return res.status(201).json({
      basarili: true,
      mesaj: result.mailSent
        ? "Doktor kaydı oluşturuldu ve davet e-postası gönderildi."
        : "Doktor kaydı oluşturuldu ancak davet e-postası gönderilemedi.",
      doktor: result.doktor,
      mail_gonderildi: result.mailSent,
      invite_link: result.inviteLink,
    });
  } catch (error) {
    console.error("DOKTOR KAYIT HATASI:", error.message);

    return res.status(error.status || 500).json({
      basarili: false,
      mesaj: error.status
        ? error.message
        : "Doktor kaydı sırasında bir hata oluştu.",
      ...(error.status
        ? {}
        : {
            hata: error.errors
              ? error.errors.map((e) => e.message)
              : error.message,
          }),
    });
  }
};
exports.me = (req, res) => {
  return res.status(200).json({
    basarili: true,
    kullanici: req.user,
  });
};