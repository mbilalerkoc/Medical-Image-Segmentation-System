const jwt = require("jsonwebtoken");
const userRepository = require("../repositories/userRepository");
const sessionRepository = require("../repositories/sessionRepository");

const CLOSED_SESSION_MESSAGES = {
  cikis: "Oturumunuz kapatılmış. Lütfen tekrar giriş yapın.",
  admin: "Oturumunuz yönetici tarafından sonlandırıldı.",
  arsiv: "Hesabınız arşivlendiği için oturumunuz sonlandırıldı.",
  suresi_doldu: "Oturum süreniz doldu. Lütfen tekrar giriş yapın.",
};

exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      basarili: false,
      mesaj: "Lütfen giriş yapın.",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.purpose || !decoded.sessionId) {
      return res.status(401).json({
        basarili: false,
        mesaj: "Geçersiz veya güncel olmayan oturum. Lütfen tekrar giriş yapın.",
      });
    }

    const session = await sessionRepository.findById(decoded.sessionId);

    if (!session || Number(session.user_id) !== Number(decoded.id)) {
      return res.status(401).json({
        basarili: false,
        mesaj: "Oturum kaydı bulunamadı. Lütfen tekrar giriş yapın.",
      });
    }

    if (session.kapanis_tarihi) {
      return res.status(401).json({
        basarili: false,
        mesaj:
          CLOSED_SESSION_MESSAGES[session.kapanis_nedeni] ||
          "Oturumunuz sonlandırılmış. Lütfen tekrar giriş yapın.",
      });
    }

    const now = new Date();
    if (new Date(session.bitis_tarihi) <= now) {
      await sessionRepository.closeById(session.id, "suresi_doldu");
      return res.status(401).json({
        basarili: false,
        mesaj: CLOSED_SESSION_MESSAGES.suresi_doldu,
      });
    }

    req.user = await userRepository.findById(decoded.id, {
      exclude: ["sifre"],
    });

    if (!req.user) {
      return res.status(401).json({
        basarili: false,
        mesaj: "Bu tokena ait kullanıcı bulunamadı.",
      });
    }

    if (req.user.arsiv_tarihi) {
      await sessionRepository.closeAllActiveByUserId(req.user.id, "arsiv");
      return res.status(401).json({
        basarili: false,
        mesaj: "Hesabınız arşivlenmiştir.",
      });
    }

    if (!req.user.aktif) {
      return res.status(403).json({
        basarili: false,
        mesaj: "Hesabınız aktif değil.",
      });
    }

    // Her istekte DB yazmamak için son işlem zamanını en az 60 sn aralıkla güncelle
    const lastActivity = new Date(session.son_islem_tarihi).getTime();
    if (now.getTime() - lastActivity > 60 * 1000) {
      sessionRepository.touchLastActivity(session.id, now).catch(() => {});
    }

    req.sessionId = session.id;
    next();
  } catch (error) {
    return res.status(401).json({
      basarili: false,
      mesaj: "Geçersiz veya süresi dolmuş token.",
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.rol)) {
      return res.status(403).json({
        basarili: false,
        mesaj: `Bu işlemi yapmaya yetkiniz yok. Gerekli rol: ${roles.join(" veya ")}`,
      });
    }

    next();
  };
};