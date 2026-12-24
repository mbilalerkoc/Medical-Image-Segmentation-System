const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const { sequelize } = require("../config/db");

const userRepository = require("../repositories/userRepository");
const doctorRepository = require("../repositories/doctorRepository");
const patientRepository = require("../repositories/patientRepository");
const sessionRepository = require("../repositories/sessionRepository");

const notificationService = require("./notificationService");
const mailService = require("./mailService");
const auditLogService = require("./auditLogService");

const SESSION_DURATION_MS = 30 * 60 * 1000; // 30 dakika

const serviceError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const createSessionAndToken = async (user, meta = {}) => {
  const now = new Date();
  const session = await sessionRepository.create({
    user_id: user.id,
    ip: meta.ip || null,
    user_agent: meta.userAgent || null,
    giris_tarihi: now,
    son_islem_tarihi: now,
    bitis_tarihi: new Date(now.getTime() + SESSION_DURATION_MS),
  });

  const token = jwt.sign(
    {
      id: user.id,
      rol: user.rol,
      sessionId: session.id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "30m", // 30 dakika
    },
  );

  return { token, session };
};

const formatUserResponse = (user, doctor = null) => {
  const kullanici = {
    id: user.id,
    ad: user.ad,
    soyad: user.soyad,
    email: user.email,
    rol: user.rol,
  };

  if (user.rol === "doktor" && doctor) {
    kullanici.klinik_id = doctor.klinik_id;
    kullanici.klinik_adi = doctor.Klinik?.ad || "Klinik Atanmamış";
    kullanici.unvan = doctor.unvan;
  }

  return kullanici;
};

const login = async (email, sifre, meta = {}) => {
  if (!email || !sifre) {
    throw serviceError(400, "E-posta ve şifre zorunludur.");
  }

  const user = await userRepository.findByEmail(email);

  if (!user) {
    await auditLogService.log({
      islem: "GIRIS_BASARISIZ",
      hedefTablo: "users",
      detay: { email, neden: "kullanici_bulunamadi" },
      ip: meta.ip,
      basarili: false,
    });
    throw serviceError(401, "Geçersiz e-posta veya şifre.");
  }

  if (!user.sifre) {
    await auditLogService.log({
      kullaniciId: user.id,
      rol: user.rol,
      islem: "GIRIS_BASARISIZ",
      hedefTablo: "users",
      hedefId: user.id,
      detay: { email, neden: "sifre_belirlenmemis" },
      ip: meta.ip,
      basarili: false,
    });
    throw serviceError(
      403,
      "Şifrenizi henüz belirlemediniz. Lütfen e-postanızı kontrol edin.",
    );
  }

  const isMatch = await bcrypt.compare(sifre, user.sifre);

  if (!isMatch) {
    await auditLogService.log({
      kullaniciId: user.id,
      rol: user.rol,
      islem: "GIRIS_BASARISIZ",
      hedefTablo: "users",
      hedefId: user.id,
      detay: { email, neden: "hatali_sifre" },
      ip: meta.ip,
      basarili: false,
    });
    throw serviceError(401, "Geçersiz e-posta veya şifre.");
  }

  if (user.arsiv_tarihi) {
    await auditLogService.log({
      kullaniciId: user.id,
      rol: user.rol,
      islem: "GIRIS_BASARISIZ",
      hedefTablo: "users",
      hedefId: user.id,
      detay: { email, neden: "hesap_arsivli" },
      ip: meta.ip,
      basarili: false,
    });
    throw serviceError(
      403,
      "Hesabınız arşivlenmiştir. Lütfen yöneticiyle iletişime geçin.",
    );
  }

  if (!user.aktif) {
    await auditLogService.log({
      kullaniciId: user.id,
      rol: user.rol,
      islem: "GIRIS_BASARISIZ",
      hedefTablo: "users",
      hedefId: user.id,
      detay: { email, neden: "hesap_pasif" },
      ip: meta.ip,
      basarili: false,
    });
    throw serviceError(
      403,
      "Hesabınız aktif değil. Lütfen yöneticiyle iletişime geçin.",
    );
  }

  let doctor = null;
  if (user.rol === "doktor") {
    doctor = await doctorRepository.findByUserIdWithClinic(user.id);
  }

  const { token, session } = await createSessionAndToken(user, meta);

  await auditLogService.log({
    kullaniciId: user.id,
    rol: user.rol,
    islem: "GIRIS_BASARILI",
    hedefTablo: "sessions",
    hedefId: session.id,
    detay: { email: user.email },
    ip: meta.ip,
    basarili: true,
  });

  return {
    token,
    kullanici: formatUserResponse(user, doctor),
  };
};

const logout = async (user, sessionId, meta = {}) => {
  if (sessionId) {
    await sessionRepository.closeById(sessionId, "cikis");
  }

  if (user) {
    await auditLogService.log({
      kullaniciId: user.id,
      rol: user.rol,
      islem: "CIKIS",
      hedefTablo: "sessions",
      hedefId: sessionId || null,
      ip: meta.ip,
      basarili: true,
    });
  }
};

const setPassword = async (token, sifre, meta = {}) => {
  if (!token || !sifre) {
    throw serviceError(400, "Token ve şifre zorunludur.");
  }

  if (sifre.length < 6) {
    throw serviceError(400, "Şifre en az 6 karakter olmalıdır.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw serviceError(400, "Geçersiz veya süresi dolmuş link.");
  }

  if (decoded.purpose !== "invite") {
    throw serviceError(400, "Geçersiz veya süresi dolmuş link.");
  }

  const user = await userRepository.findById(decoded.id);

  if (!user) {
    throw serviceError(404, "Kullanıcı bulunamadı.");
  }

  if (user.arsiv_tarihi) {
    throw serviceError(
      403,
      "Hesabınız arşivlenmiştir. Lütfen yöneticiyle iletişime geçin.",
    );
  }

  if (user.sifre) {
    throw serviceError(
      400,
      "Bu hesabın şifresi zaten belirlenmiş. Giriş yapabilirsiniz.",
    );
  }

  const salt = await bcrypt.genSalt(10);
  user.sifre = await bcrypt.hash(sifre, salt);
  user.aktif = true;

  await userRepository.save(user);

  if (user.rol === "hasta") {
    try {
      const patient = await patientRepository.findByUserId(user.id);
      if (patient) {
        const doctor = await doctorRepository.findById(patient.doktor_id);
        if (doctor?.user_id) {
          await notificationService.createFromEvent({
            kullaniciId: doctor.user_id,
            tip: "patient_account_activated",
            data: {
              hastaAdi: `${user.ad} ${user.soyad}`.trim(),
            },
            link: `/patients/${patient.id}`,
            metadata: {
              patient_id: patient.id,
              user_id: user.id,
            },
          });
        }
      }
    } catch (notificationError) {
      console.error(
        "Hasta aktivasyon bildirimi oluşturulamadı:",
        notificationError.message,
      );
    }
  }

  let doctor = null;
  if (user.rol === "doktor") {
    doctor = await doctorRepository.findByUserIdWithClinic(user.id);
  }

  const { token: authToken, session } = await createSessionAndToken(user, meta);

  await auditLogService.log({
    kullaniciId: user.id,
    rol: user.rol,
    islem: "SIFRE_BELIRLENDI",
    hedefTablo: "users",
    hedefId: user.id,
    detay: { session_id: session.id },
    ip: meta.ip,
    basarili: true,
  });

  return {
    token: authToken,
    kullanici: formatUserResponse(user, doctor),
  };
};

const createDoctor = async (data, actor = null, meta = {}) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      ad,
      soyad,
      email,
      tc_kimlik,
      telefon,
      unvan,
      uzmanlik,
      organ,
      klinik_id,
    } = data;

    if (!ad || !soyad || !email || !unvan || !uzmanlik || !organ) {
      throw serviceError(400, "Eksik bilgi girdiniz.");
    }

    const existingUser = await userRepository.findByEmail(email, transaction);
    if (existingUser) {
      throw serviceError(400, "Bu e-posta adresi sistemde zaten kayıtlı.");
    }

    const ALLOWED_TITLES = ["Prof.Dr", "Doc.Dr", "Dr", "Uzm.Dr"];
    if (!ALLOWED_TITLES.includes(unvan)) {
      throw serviceError(
        400,
        `Geçersiz unvan. İzin verilen değerler: ${ALLOWED_TITLES.join(", ")}`,
      );
    }

    const newDoctorUser = await userRepository.create(
      {
        ad,
        soyad,
        email,
        sifre: null,
        rol: "doktor",
        tc_kimlik: tc_kimlik || null,
        telefon: telefon || null,
        aktif: false,
      },
      transaction,
    );

    const newDoctor = await doctorRepository.create(
      {
        user_id: newDoctorUser.id,
        unvan,
        uzmanlik,
        organ,
        klinik_id: klinik_id || null,
      },
      transaction,
    );

    await transaction.commit();

    const inviteToken = jwt.sign(
      {
        id: newDoctorUser.id,
        purpose: "invite",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const inviteLink = `${frontendUrl}/set-password?token=${inviteToken}`;

    let mailSent = false;
    try {
      await mailService.sendDoctorInvitation({
        email: newDoctorUser.email,
        ad: newDoctorUser.ad,
        soyad: newDoctorUser.soyad,
        unvan,
        inviteLink,
      });
      mailSent = true;
    } catch (mailError) {
      console.error("DOKTOR DAVET MAİLİ GÖNDERİLEMEDİ:", mailError.message);
    }

    await auditLogService.log({
      kullaniciId: actor?.id || null,
      rol: actor?.rol || "superadmin",
      islem: "DOKTOR_OLUSTURULDU",
      hedefTablo: "doctors",
      hedefId: newDoctor.id,
      detay: {
        user_id: newDoctorUser.id,
        email: newDoctorUser.email,
        klinik_id: klinik_id || null,
        mail_gonderildi: mailSent,
      },
      ip: meta.ip,
      basarili: true,
    });

    return {
      doktor: {
        id: newDoctor.id,
        user_id: newDoctorUser.id,
        ad: newDoctorUser.ad,
        soyad: newDoctorUser.soyad,
        email: newDoctorUser.email,
        unvan,
        uzmanlik,
        organ,
        klinik_id: klinik_id || null,
      },
      mailSent,
      inviteLink,
    };
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    throw error;
  }
};

module.exports = {
  login,
  logout,
  setPassword,
  createDoctor,
};
