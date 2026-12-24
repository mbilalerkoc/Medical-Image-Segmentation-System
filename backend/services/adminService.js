const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { sequelize } = require("../config/db");

const adminRepository = require("../repositories/adminRepository");
const userRepository = require("../repositories/userRepository");
const patientRepository = require("../repositories/patientRepository");
const sessionRepository = require("../repositories/sessionRepository");

const authService = require("./authService");
const mailService = require("./mailService");
const auditLogService = require("./auditLogService");

const ALLOWED_TITLES = ["Prof.Dr", "Doc.Dr", "Dr", "Uzm.Dr"];
const ALLOWED_ORGANS = ["beyin", "bobrek"];
const ALLOWED_APPOINTMENT_STATUSES = [
  "bekliyor",
  "onaylandi",
  "tamamlandi",
  "iptal_edildi",
  "gelmedi",
];

const serviceError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// =======================
// 1. KLİNİK YÖNETİMİ
// =======================
const listClinics = async (filters) => {
  const [clinics, doctorCounts, patientCounts] = await Promise.all([
    adminRepository.findClinics(filters),
    adminRepository.getActiveDoctorCountsByClinic(),
    adminRepository.getActivePatientCountsByClinic(),
  ]);

  return clinics.map((c) => ({
    id: c.id,
    ad: c.ad,
    adres: c.adres,
    telefon: c.telefon,
    email: c.email,
    olusturulma_tarihi: c.olusturulma_tarihi,
    arsiv_tarihi: c.arsiv_tarihi,
    aktif_doktor_sayisi: doctorCounts.get(Number(c.id)) || 0,
    aktif_hasta_sayisi: patientCounts.get(Number(c.id)) || 0,
  }));
};
const normalizeCinsiyet = (value) => {
  if (value === undefined) return undefined;
  if (value === null) return null;

  const cleaned = String(value)
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i");

  if (!cleaned) return null;
  if (cleaned === "erkek" || cleaned === "kadin") return cleaned;

  throw serviceError(400, "Cinsiyet değeri 'erkek' veya 'kadin' olmalıdır.");
  
};
const createClinic = async (data, actor, meta) => {
  const { ad, adres, telefon, email } = data;

  if (!ad || !ad.trim()) {
    throw serviceError(400, "Klinik adı zorunludur.");
  }

  const clinic = await adminRepository.createClinic({
    ad: ad.trim(),
    adres: adres?.trim() || null,
    telefon: telefon?.trim() || null,
    email: email?.trim() || null,
  });

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "KLINIK_OLUSTURULDU",
    hedefTablo: "clinics",
    hedefId: clinic.id,
    detay: { ad: clinic.ad },
    ip: meta.ip,
  });

  return clinic;
};

const updateClinic = async (id, data, actor, meta) => {
  const clinic = await adminRepository.findClinicById(id);
  if (!clinic) {
    throw serviceError(404, "Klinik bulunamadı.");
  }

  const { ad, adres, telefon, email } = data;
  if (ad !== undefined) {
    if (!ad.trim()) {
      throw serviceError(400, "Klinik adı boş bırakılamaz.");
    }
    clinic.ad = ad.trim();
  }
  if (adres !== undefined) clinic.adres = adres?.trim() || null;
  if (telefon !== undefined) clinic.telefon = telefon?.trim() || null;
  if (email !== undefined) clinic.email = email?.trim() || null;

  await clinic.save();

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "KLINIK_GUNCELLENDI",
    hedefTablo: "clinics",
    hedefId: clinic.id,
    detay: { ad: clinic.ad },
    ip: meta.ip,
  });

  return clinic;
};

const archiveClinic = async (id, actor, meta) => {
  const clinic = await adminRepository.findClinicById(id);
  if (!clinic) {
    throw serviceError(404, "Klinik bulunamadı.");
  }

  if (clinic.arsiv_tarihi) {
    throw serviceError(400, "Bu klinik zaten arşivlenmiş.");
  }

  const activeDoctors = await adminRepository.countActiveDoctorsInClinic(
    clinic.id,
  );
  if (activeDoctors > 0) {
    throw serviceError(
      400,
      `Bu kliniğe bağlı ${activeDoctors} aktif doktor bulunuyor. Önce doktorları başka bir kliniğe taşıyın veya arşivleyin.`,
    );
  }

  clinic.arsiv_tarihi = new Date();
  await clinic.save();

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "KLINIK_ARSIVLENDI",
    hedefTablo: "clinics",
    hedefId: clinic.id,
    detay: { ad: clinic.ad },
    ip: meta.ip,
  });

  return clinic;
};

const restoreClinic = async (id, actor, meta) => {
  const clinic = await adminRepository.findClinicById(id);
  if (!clinic) {
    throw serviceError(404, "Klinik bulunamadı.");
  }

  if (!clinic.arsiv_tarihi) {
    throw serviceError(400, "Bu klinik zaten aktif durumda.");
  }

  clinic.arsiv_tarihi = null;
  await clinic.save();

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "KLINIK_ARSIVDEN_CIKARILDI",
    hedefTablo: "clinics",
    hedefId: clinic.id,
    detay: { ad: clinic.ad },
    ip: meta.ip,
  });

  return clinic;
};

// =======================
// 2. DOKTOR YÖNETİMİ
// =======================
const listDoctors = async (filters) => {
  const [doctors, patientCounts, analysisCounts] = await Promise.all([
    adminRepository.findDoctors(filters),
    adminRepository.getActivePatientCountsByDoctor(),
    adminRepository.getAnalysisCountsByDoctor(),
  ]);

  return doctors.map((d) => ({
    id: d.id,
    user_id: d.user_id,
    ad: d.User?.ad || "",
    soyad: d.User?.soyad || "",
    email: d.User?.email || "",
    tc_kimlik: d.User?.tc_kimlik || "",
    telefon: d.User?.telefon || "",
    aktif: d.User?.aktif || false,
    arsiv_tarihi: d.User?.arsiv_tarihi || null,
    unvan: d.unvan,
    uzmanlik: d.uzmanlik,
    organ: d.organ,
    biyografi: d.biyografi || "",
    klinik_id: d.klinik_id,
    klinik_adi: d.Klinik?.ad || "Klinik Atanmamış",
    aktif_hasta_sayisi: patientCounts.get(Number(d.id)) || 0,
    analiz_sayisi: analysisCounts.get(Number(d.id)) || 0,
  }));
};

const createDoctor = async (data, actor, meta) => {
  if (data.unvan && !ALLOWED_TITLES.includes(data.unvan)) {
    throw serviceError(
      400,
      `Geçersiz unvan. İzin verilen değerler: ${ALLOWED_TITLES.join(", ")}`,
    );
  }
  if (data.organ && !ALLOWED_ORGANS.includes(data.organ)) {
    throw serviceError(400, "Organ alanı 'beyin' veya 'bobrek' olmalıdır.");
  }

  if (data.klinik_id) {
    const clinic = await adminRepository.findClinicById(data.klinik_id);
    if (!clinic) {
      throw serviceError(404, "Seçilen klinik bulunamadı.");
    }
    if (clinic.arsiv_tarihi) {
      throw serviceError(400, "Arşivlenmiş bir kliniğe doktor atanamaz.");
    }
  }

  return authService.createDoctor(data, actor, meta);
};

const updateDoctor = async (id, data, actor, meta) => {
  const doctor = await adminRepository.findDoctorByIdWithDetails(id);
  if (!doctor) {
    throw serviceError(404, "Doktor bulunamadı.");
  }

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
    biyografi,
  } = data;

  if (unvan !== undefined && !ALLOWED_TITLES.includes(unvan)) {
    throw serviceError(
      400,
      `Geçersiz unvan. İzin verilen değerler: ${ALLOWED_TITLES.join(", ")}`,
    );
  }
  if (organ !== undefined && !ALLOWED_ORGANS.includes(organ)) {
    throw serviceError(400, "Organ alanı 'beyin' veya 'bobrek' olmalıdır.");
  }

  let newClinic = null;
  if (klinik_id !== undefined && klinik_id !== null) {
    newClinic = await adminRepository.findClinicById(klinik_id);
    if (!newClinic) {
      throw serviceError(404, "Seçilen klinik bulunamadı.");
    }
    if (newClinic.arsiv_tarihi) {
      throw serviceError(400, "Arşivlenmiş bir kliniğe atama yapılamaz.");
    }
  }

  const transaction = await sequelize.transaction();
  try {
    const user = await userRepository.findById(doctor.user_id, {}, transaction);

    if (email !== undefined && email !== user.email) {
      const existing = await userRepository.findByEmail(email, transaction);
      if (existing && Number(existing.id) !== Number(user.id)) {
        throw serviceError(
          400,
          "Bu e-posta adresi başka bir kullanıcıda kayıtlı.",
        );
      }
      user.email = email.trim();
    }

    if (ad !== undefined) user.ad = ad.trim();
    if (soyad !== undefined) user.soyad = soyad.trim();
    if (tc_kimlik !== undefined) user.tc_kimlik = tc_kimlik || null;
    if (telefon !== undefined) user.telefon = telefon || null;

    await user.save({ transaction });

    const eskiKlinikId = doctor.klinik_id;
    if (unvan !== undefined) doctor.unvan = unvan;
    if (uzmanlik !== undefined) doctor.uzmanlik = uzmanlik.trim();
    if (organ !== undefined) doctor.organ = organ;
    if (klinik_id !== undefined) doctor.klinik_id = klinik_id || null;
    if (biyografi !== undefined) doctor.biyografi = biyografi;

    await doctor.save({ transaction });
    await transaction.commit();

    await auditLogService.log({
      kullaniciId: actor.id,
      rol: actor.rol,
      islem: "DOKTOR_GUNCELLENDI",
      hedefTablo: "doctors",
      hedefId: doctor.id,
      detay: {
        user_id: user.id,
        eski_klinik_id: eskiKlinikId,
        yeni_klinik_id: doctor.klinik_id,
      },
      ip: meta.ip,
    });

    return adminRepository.findDoctorByIdWithDetails(doctor.id);
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    throw error;
  }
};

const archiveDoctor = async (id, actor, meta) => {
  const doctor = await adminRepository.findDoctorByIdWithDetails(id);
  if (!doctor) {
    throw serviceError(404, "Doktor bulunamadı.");
  }

  if (doctor.User?.arsiv_tarihi) {
    throw serviceError(400, "Bu doktor zaten arşivlenmiş.");
  }

  const activePatients = await adminRepository.countActivePatientsByDoctor(
    doctor.id,
  );
  if (activePatients > 0) {
    throw serviceError(
      400,
      `Bu doktora bağlı ${activePatients} aktif hasta bulunuyor. Arşivlemeden önce hastaları başka bir doktora devredin.`,
    );
  }

  const transaction = await sequelize.transaction();
  try {
    const user = await userRepository.findById(doctor.user_id, {}, transaction);
    user.arsiv_tarihi = new Date();
    user.aktif = false;
    await user.save({ transaction });

    await sessionRepository.closeAllActiveByUserId(
      user.id,
      "arsiv",
      transaction,
    );

    await transaction.commit();

    await auditLogService.log({
      kullaniciId: actor.id,
      rol: actor.rol,
      islem: "DOKTOR_ARSIVLENDI",
      hedefTablo: "doctors",
      hedefId: doctor.id,
      detay: {
        user_id: user.id,
        ad_soyad: `${user.ad} ${user.soyad}`,
      },
      ip: meta.ip,
    });

    return { id: doctor.id, arsiv_tarihi: user.arsiv_tarihi };
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    throw error;
  }
};

const restoreDoctor = async (id, actor, meta) => {
  const doctor = await adminRepository.findDoctorByIdWithDetails(id);
  if (!doctor) {
    throw serviceError(404, "Doktor bulunamadı.");
  }

  if (!doctor.User?.arsiv_tarihi) {
    throw serviceError(400, "Bu doktor zaten aktif durumda.");
  }

  if (doctor.Klinik?.arsiv_tarihi) {
    throw serviceError(
      400,
      "Doktorun bağlı olduğu klinik arşivlenmiş. Önce kliniği arşivden çıkarın veya doktoru başka bir kliniğe atayın.",
    );
  }

  const user = await userRepository.findById(doctor.user_id);
  user.arsiv_tarihi = null;
  user.aktif = Boolean(user.sifre);
  await user.save();

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "DOKTOR_ARSIVDEN_CIKARILDI",
    hedefTablo: "doctors",
    hedefId: doctor.id,
    detay: {
      user_id: user.id,
      ad_soyad: `${user.ad} ${user.soyad}`,
    },
    ip: meta.ip,
  });

  return { id: doctor.id, aktif: user.aktif };
};

// =======================
// 3. HASTA YÖNETİMİ & DEVİR
// =======================
const listPatients = async (filters) => {
  const [patients, analysisCounts] = await Promise.all([
    adminRepository.findPatients(filters),
    adminRepository.getAnalysisCountsByPatient(),
  ]);

  return patients.map((p) => ({
    id: p.id,
    user_id: p.user_id,
    tc_kimlik: p.tc_kimlik,
    ad: p.User?.ad || "",
    soyad: p.User?.soyad || "",
    email: p.User?.email || "",
    telefon: p.User?.telefon || "",
    dogum_tarihi: p.User?.dogum_tarihi || null,
    cinsiyet: p.cinsiyet || null,
    kan_grubu: p.kan_grubu || null,
    adres: p.adres || "",
    aktif: p.User?.aktif || false,
    arsiv_tarihi: p.User?.arsiv_tarihi || null,
    doktor_id: p.doktor_id,
    doktor_adi: p.Doctor?.User
      ? `${p.Doctor.User.ad} ${p.Doctor.User.soyad}`
      : "Doktor Atanmamış",
    klinik_id: p.Doctor?.klinik_id || null,
    klinik_adi: p.Doctor?.Klinik?.ad || "Klinik Atanmamış",
    analiz_sayisi: analysisCounts.get(Number(p.id)) || 0,
  }));
};

const createPatient = async (data, actor, meta) => {
  const {
    ad,
    soyad,
    email,
    tc_kimlik,
    doktor_id,
    telefon,
    dogum_tarihi,
    cinsiyet,
    kan_grubu,
    adres,
  } = data;

  if (!ad || !soyad || !email || !tc_kimlik || !doktor_id) {
    throw serviceError(
      400,
      "Ad, soyad, e-posta, TC Kimlik ve sorumlu doktor seçimi zorunludur.",
    );
  }

  const doctor = await adminRepository.findDoctorByIdWithDetails(doktor_id);
  if (!doctor || doctor.User?.arsiv_tarihi) {
    throw serviceError(400, "Seçilen doktor bulunamadı veya arşivlenmiş.");
  }

  const transaction = await sequelize.transaction();
  try {
    const existingTc = await userRepository.findByTcKimlik(
      tc_kimlik,
      transaction,
    );
    if (existingTc) {
      throw serviceError(400, "Bu TC Kimlik numarası sistemde zaten kayıtlı.");
    }

    const existingEmail = await userRepository.findByEmail(email, transaction);
    if (existingEmail) {
      throw serviceError(400, "Bu e-posta adresi sistemde zaten kayıtlı.");
    }

    const newUser = await userRepository.create(
      {
        ad: ad.trim(),
        soyad: soyad.trim(),
        email: email.trim(),
        tc_kimlik: tc_kimlik.trim(),
        telefon: telefon || null,
        dogum_tarihi: dogum_tarihi || null,
        rol: "hasta",
        aktif: false,
        sifre: null,
      },
      transaction,
    );

    const newPatient = await patientRepository.create(
      {
        user_id: newUser.id,
        doktor_id: doctor.id,
        tc_kimlik: tc_kimlik.trim(),
        cinsiyet: normalizeCinsiyet(cinsiyet) ?? null,
        kan_grubu: kan_grubu || null,
        adres: adres || "",
      },
      transaction,
    );

    await transaction.commit();

    const inviteToken = jwt.sign(
      { id: newUser.id, purpose: "invite" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const inviteLink = `${frontendUrl}/set-password?token=${inviteToken}`;

    let mailSent = false;
    try {
      await mailService.sendPatientInvitation({
        email: newUser.email,
        ad: newUser.ad,
        soyad: newUser.soyad,
        inviteLink,
      });
      mailSent = true;
    } catch (mailError) {
      console.error("HASTA DAVET MAİLİ GÖNDERİLEMEDİ:", mailError.message);
    }

    await auditLogService.log({
      kullaniciId: actor.id,
      rol: actor.rol,
      islem: "HASTA_OLUSTURULDU",
      hedefTablo: "patients",
      hedefId: newPatient.id,
      detay: {
        user_id: newUser.id,
        doktor_id: doctor.id,
        mail_gonderildi: mailSent,
      },
      ip: meta.ip,
    });

    return {
      hasta: newPatient,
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

const updatePatient = async (id, data, actor, meta) => {
  const patient = await adminRepository.findPatientByIdWithDetails(id);
  if (!patient) {
    throw serviceError(404, "Hasta bulunamadı.");
  }

  const {
    ad,
    soyad,
    email,
    tc_kimlik,
    telefon,
    dogum_tarihi,
    cinsiyet,
    kan_grubu,
    adres,
  } = data;

  const transaction = await sequelize.transaction();
  try {
    const user = await userRepository.findById(
      patient.user_id,
      {},
      transaction,
    );

    if (email !== undefined && email !== user.email) {
      const existingEmail = await userRepository.findByEmail(
        email,
        transaction,
      );
      if (existingEmail && Number(existingEmail.id) !== Number(user.id)) {
        throw serviceError(
          400,
          "Bu e-posta adresi başka bir kullanıcıda kayıtlı.",
        );
      }
      user.email = email.trim();
    }

    if (tc_kimlik !== undefined && tc_kimlik !== user.tc_kimlik) {
      const existingTc = await userRepository.findByTcKimlik(
        tc_kimlik,
        transaction,
      );
      if (existingTc && Number(existingTc.id) !== Number(user.id)) {
        throw serviceError(
          400,
          "Bu TC Kimlik numarası başka bir kullanıcıda kayıtlı.",
        );
      }
      user.tc_kimlik = tc_kimlik.trim();
      patient.tc_kimlik = tc_kimlik.trim();
    }

    if (ad !== undefined) user.ad = ad.trim();
    if (soyad !== undefined) user.soyad = soyad.trim();
    if (telefon !== undefined) user.telefon = telefon || null;
    if (dogum_tarihi !== undefined) user.dogum_tarihi = dogum_tarihi || null;

    await user.save({ transaction });

    if (cinsiyet !== undefined) patient.cinsiyet = normalizeCinsiyet(cinsiyet);
    if (kan_grubu !== undefined) patient.kan_grubu = kan_grubu || null;
    if (adres !== undefined) patient.adres = adres;

    await patient.save({ transaction });
    await transaction.commit();

    await auditLogService.log({
      kullaniciId: actor.id,
      rol: actor.rol,
      islem: "HASTA_GUNCELLENDI",
      hedefTablo: "patients",
      hedefId: patient.id,
      detay: { user_id: user.id },
      ip: meta.ip,
    });

    return adminRepository.findPatientByIdWithDetails(patient.id);
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    throw error;
  }
};

const transferPatient = async (id, data, actor, meta) => {
  const { hedef_doktor_id, randevulari_aktar = true } = data;

  if (!hedef_doktor_id) {
    throw serviceError(400, "Hedef doktor seçimi zorunludur.");
  }

  const patient = await adminRepository.findPatientByIdWithDetails(id);
  if (!patient) {
    throw serviceError(404, "Hasta bulunamadı.");
  }

  if (Number(patient.doktor_id) === Number(hedef_doktor_id)) {
    throw serviceError(400, "Hasta zaten seçilen doktora bağlı.");
  }

  const targetDoctor =
    await adminRepository.findDoctorByIdWithDetails(hedef_doktor_id);
  if (!targetDoctor || targetDoctor.User?.arsiv_tarihi) {
    throw serviceError(400, "Hedef doktor bulunamadı veya arşivlenmiş.");
  }

  const transaction = await sequelize.transaction();
  try {
    const eskiDoktorId = patient.doktor_id;
    patient.doktor_id = targetDoctor.id;
    await patient.save({ transaction });

    if (randevulari_aktar) {
      await adminRepository.transferOpenAppointmentsOfPatient(
        patient.id,
        targetDoctor.id,
        targetDoctor.klinik_id,
        transaction,
      );
    }

    await transaction.commit();

    await auditLogService.log({
      kullaniciId: actor.id,
      rol: actor.rol,
      islem: "HASTA_DEVREDILDI",
      hedefTablo: "patients",
      hedefId: patient.id,
      detay: {
        eski_doktor_id: eskiDoktorId,
        yeni_doktor_id: targetDoctor.id,
        randevular_aktarildi: Boolean(randevulari_aktar),
      },
      ip: meta.ip,
    });

    return adminRepository.findPatientByIdWithDetails(patient.id);
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    throw error;
  }
};

const archivePatient = async (id, actor, meta) => {
  const patient = await adminRepository.findPatientByIdWithDetails(id);
  if (!patient) {
    throw serviceError(404, "Hasta bulunamadı.");
  }

  if (patient.User?.arsiv_tarihi) {
    throw serviceError(400, "Bu hasta zaten arşivlenmiş.");
  }

  const transaction = await sequelize.transaction();
  try {
    const user = await userRepository.findById(
      patient.user_id,
      {},
      transaction,
    );
    user.arsiv_tarihi = new Date();
    user.aktif = false;
    await user.save({ transaction });

    await sessionRepository.closeAllActiveByUserId(
      user.id,
      "arsiv",
      transaction,
    );
    await transaction.commit();

    await auditLogService.log({
      kullaniciId: actor.id,
      rol: actor.rol,
      islem: "HASTA_ARSIVLENDI",
      hedefTablo: "patients",
      hedefId: patient.id,
      detay: {
        user_id: user.id,
        ad_soyad: `${user.ad} ${user.soyad}`,
      },
      ip: meta.ip,
    });

    return { id: patient.id, arsiv_tarihi: user.arsiv_tarihi };
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    throw error;
  }
};

const restorePatient = async (id, actor, meta) => {
  const patient = await adminRepository.findPatientByIdWithDetails(id);
  if (!patient) {
    throw serviceError(404, "Hasta bulunamadı.");
  }

  if (!patient.User?.arsiv_tarihi) {
    throw serviceError(400, "Bu hasta zaten aktif durumda.");
  }

  const user = await userRepository.findById(patient.user_id);
  user.arsiv_tarihi = null;
  user.aktif = Boolean(user.sifre);
  await user.save();

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "HASTA_ARSIVDEN_CIKARILDI",
    hedefTablo: "patients",
    hedefId: patient.id,
    detay: {
      user_id: user.id,
      ad_soyad: `${user.ad} ${user.soyad}`,
    },
    ip: meta.ip,
  });

  return { id: patient.id, aktif: user.aktif };
};

// =======================
// 4. RANDEVU YÖNETİMİ
// =======================
const listAppointments = async (filters) => {
  const rows = await adminRepository.findAppointments(filters);

  return rows.map((a) => ({
    id: a.id,
    tarih_saat: a.tarih_saat,
    durum: a.durum,
    randevu_nedeni: a.randevu_nedeni || "",
    notlar: a.notlar || "",
    sure_dakika: a.sure_dakika,
    hasta_id: a.hasta_id,
    hasta_adi: a.Patient?.User
      ? `${a.Patient.User.ad} ${a.Patient.User.soyad}`
      : "-",
    hasta_tc: a.Patient?.User?.tc_kimlik || "",
    doktor_id: a.doktor_id,
    doktor_adi: a.Doctor?.User
      ? `${a.Doctor.User.ad} ${a.Doctor.User.soyad}`
      : "-",
    klinik_id: a.klinik_id,
    klinik_adi: a.Klinik?.ad || "-",
  }));
};

const updateAppointmentStatus = async (id, data, actor, meta) => {
  const { durum, notlar } = data;

  if (!durum || !ALLOWED_APPOINTMENT_STATUSES.includes(durum)) {
    throw serviceError(
      400,
      `Geçersiz randevu durumu. İzin verilenler: ${ALLOWED_APPOINTMENT_STATUSES.join(", ")}`,
    );
  }

  const appointment = await adminRepository.findAppointmentById(id);
  if (!appointment) {
    throw serviceError(404, "Randevu bulunamadı.");
  }

  const eskiDurum = appointment.durum;
  appointment.durum = durum;
  if (notlar !== undefined) {
    appointment.notlar = notlar;
  }

  await appointment.save();

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "RANDEVU_DURUM_GUNCELLENDI",
    hedefTablo: "appointments",
    hedefId: appointment.id,
    detay: { eski_durum: eskiDurum, yeni_durum: durum },
    ip: meta.ip,
  });

  return appointment;
};

// =======================
// 5. ANALİZ & RAPOR DENETİMİ (KVKK SALT-OKUNUR)
// =======================
const listAnalyses = async (filters) => {
  const rows = await adminRepository.findAnalyses(filters);

  return rows.map((a) => ({
    id: a.id,
    analiz_adi: a.analiz_adi || `Analiz #${a.id}`,
    organ: a.organ,
    model: a.model,
    durum: a.durum,
    hasta_id: a.hasta_id,
    hasta_adi: a.Patient?.User
      ? `${a.Patient.User.ad} ${a.Patient.User.soyad}`
      : "-",
    hasta_tc: a.Patient?.User?.tc_kimlik || "",
    doktor_id: a.doktor_id,
    doktor_adi: a.Doctor?.User
      ? `${a.Doctor.User.ad} ${a.Doctor.User.soyad}`
      : "-",
    klinik_id: a.klinik_id,
    klinik_adi: a.Klinik?.ad || "-",
    rapor_sayisi: Array.isArray(a.Reports) ? a.Reports.length : 0,
  }));
};

const getAnalysisDetailReadOnly = async (id, baseUrl, actor, meta) => {
  const analysis = await adminRepository.findAnalysisByIdFull(id);
  if (!analysis) {
    throw serviceError(404, "Analiz bulunamadı.");
  }

  // KVKK Gereği: Admin'in tıbbi veri görüntülemesi denetim kaydına işlenir
  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "ANALIZ_GORUNTULENDI",
    hedefTablo: "analyses",
    hedefId: analysis.id,
    detay: {
      hasta_id: analysis.hasta_id,
      organ: analysis.organ,
      model: analysis.model,
    },
    ip: meta.ip,
  });

  const kesitler = (analysis.AnalysisSlices || []).map((s) => ({
    id: s.id,
    sira_no: s.sira_no,
    patoloji_yuzdesi: s.patoloji_yuzdesi,
    alan_mm2: s.alan_mm2,
    cevre_mm: s.cevre_mm,
    guven_skoru: s.guven_skoru,
    dice_skoru: s.dice_skoru,
    iou_skoru: s.iou_skoru,
    original_image: s.goruntu_yolu
      ? `${baseUrl}/uploads/${s.goruntu_yolu}`
      : null,
    mask_image: s.maske_yolu
      ? s.maske_yolu.startsWith("data:image")
        ? s.maske_yolu
        : `data:image/png;base64,${s.maske_yolu}`
      : null,
  }));

  return {
    id: analysis.id,
    analiz_adi: analysis.analiz_adi || `Analiz #${analysis.id}`,
    organ: analysis.organ,
    model: analysis.model,
    durum: analysis.durum,
    hasta: analysis.Patient
      ? {
          id: analysis.Patient.id,
          ad_soyad:
            `${analysis.Patient.User?.ad || ""} ${analysis.Patient.User?.soyad || ""}`.trim(),
          tc_kimlik: analysis.Patient.tc_kimlik,
        }
      : null,
    doktor: analysis.Doctor
      ? {
          id: analysis.Doctor.id,
          ad_soyad:
            `${analysis.Doctor.User?.ad || ""} ${analysis.Doctor.User?.soyad || ""}`.trim(),
          unvan: analysis.Doctor.unvan,
        }
      : null,
    klinik: analysis.Klinik
      ? { id: analysis.Klinik.id, ad: analysis.Klinik.ad }
      : null,
    kesitler,
    raporlar: analysis.Reports || [],
  };
};

// =======================
// 6. OTURUM YÖNETİMİ
// =======================
const listSessions = async (filters, currentSessionId) => {
  const rows = await adminRepository.findSessions(filters);
  const now = new Date();

  return rows.map((s) => {
    const isExpired = new Date(s.bitis_tarihi) <= now;
    const aktif = !s.kapanis_tarihi && !isExpired;

    return {
      id: s.id,
      mevcut_oturum: Number(s.id) === Number(currentSessionId),
      aktif,
      user_id: s.user_id,
      kullanici_adi: s.User ? `${s.User.ad} ${s.User.soyad}` : "-",
      email: s.User?.email || "-",
      rol: s.User?.rol || "-",
      ip: s.ip || "-",
      user_agent: s.user_agent || "-",
      giris_tarihi: s.giris_tarihi,
      son_islem_tarihi: s.son_islem_tarihi,
      bitis_tarihi: s.bitis_tarihi,
      kapanis_tarihi: s.kapanis_tarihi,
      kapanis_nedeni: s.kapanis_nedeni || (isExpired ? "suresi_doldu" : null),
    };
  });
};

const terminateSession = async (id, actor, currentSessionId, meta) => {
  if (Number(id) === Number(currentSessionId)) {
    throw serviceError(
      400,
      "Kendi aktif oturumunuzu buradan sonlandıramazsınız. Çıkış yap butonunu kullanın.",
    );
  }

  const session = await sessionRepository.findById(id);
  if (!session) {
    throw serviceError(404, "Oturum kaydı bulunamadı.");
  }

  if (session.kapanis_tarihi) {
    throw serviceError(400, "Bu oturum zaten sonlandırılmış.");
  }

  await sessionRepository.closeById(session.id, "admin");

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "OTURUM_SONLANDIRILDI",
    hedefTablo: "sessions",
    hedefId: session.id,
    detay: { hedef_user_id: session.user_id },
    ip: meta.ip,
  });

  return { id: session.id };
};

// =======================
// 7. DENETİM KAYITLARI
// =======================
const listAuditLogs = async (filters) => {
  const result = await adminRepository.findAuditLogs(filters);

  return {
    ...result,
    kayitlar: result.kayitlar.map((l) => ({
      id: l.id,
      tarih: l.tarih,
      kullanici_id: l.kullanici_id,
      kullanici_adi: l.User
        ? `${l.User.ad} ${l.User.soyad}`
        : "Sistem / Anonim",
      email: l.User?.email || "-",
      rol: l.rol || l.User?.rol || "-",
      islem: l.islem,
      hedef_tablo: l.hedef_tablo || "-",
      hedef_id: l.hedef_id,
      detay: l.detay,
      ip: l.ip || "-",
      basarili: l.basarili,
    })),
  };
};

const exportAuditLogsCsv = async (filters, actor, meta) => {
  const { kayitlar } = await listAuditLogs({
    ...filters,
    page: 1,
    limit: 500,
  });

  await auditLogService.log({
    kullaniciId: actor.id,
    rol: actor.rol,
    islem: "DENETIM_KAYITLARI_DISA_AKTARILDI",
    hedefTablo: "audit_logs",
    detay: { kayit_sayisi: kayitlar.length },
    ip: meta.ip,
  });

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return "";
    const str = typeof val === "object" ? JSON.stringify(val) : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headers = [
    "ID",
    "Tarih",
    "Kullanici",
    "E-posta",
    "Rol",
    "Islem",
    "Hedef Tablo",
    "Hedef ID",
    "Durum",
    "IP",
    "Detay",
  ];

  const lines = [
    headers.join(","),
    ...kayitlar.map((r) =>
      [
        r.id,
        r.tarih ? new Date(r.tarih).toISOString() : "",
        r.kullanici_adi,
        r.email,
        r.rol,
        r.islem,
        r.hedef_tablo,
        r.hedef_id ?? "",
        r.basarili ? "Basarili" : "Basarisiz",
        r.ip,
        r.detay,
      ]
        .map(escapeCsv)
        .join(","),
    ),
  ];

  return "\uFEFF" + lines.join("\n");
};

module.exports = {
  listClinics,
  createClinic,
  updateClinic,
  archiveClinic,
  restoreClinic,
  listDoctors,
  createDoctor,
  updateDoctor,
  archiveDoctor,
  restoreDoctor,
  listPatients,
  createPatient,
  updatePatient,
  transferPatient,
  archivePatient,
  restorePatient,
  listAppointments,
  updateAppointmentStatus,
  listAnalyses,
  getAnalysisDetailReadOnly,
  listSessions,
  terminateSession,
  listAuditLogs,
  exportAuditLogsCsv,
};
