const { Op, fn, col } = require("sequelize");
const initAssociations = require("../models/Associations");

const User = require("../models/User");
const Klinik = require("../models/Klinik");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const Analysis = require("../models/Analysis");
const AnalysisSlice = require("../models/AnalysisSlice");
const Report = require("../models/Report");
const Session = require("../models/Session");
const AuditLog = require("../models/AuditLog");

initAssociations();

// --- KLİNİKLER ---
const findClinics = async ({ durum = "aktif", q } = {}) => {
  const where = {};

  if (durum === "aktif") {
    where.arsiv_tarihi = null;
  } else if (durum === "arsiv") {
    where.arsiv_tarihi = { [Op.ne]: null };
  }

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    where[Op.or] = [
      { ad: { [Op.iLike]: term } },
      { adres: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
      { telefon: { [Op.iLike]: term } },
    ];
  }

  return Klinik.findAll({
    where,
    order: [["id", "DESC"]],
  });
};

const findClinicById = (id, transaction = null) => {
  return Klinik.findByPk(id, transaction ? { transaction } : {});
};

const createClinic = (data, transaction = null) => {
  return Klinik.create(data, transaction ? { transaction } : {});
};

const getActiveDoctorCountsByClinic = async () => {
  const rows = await Doctor.findAll({
    attributes: ["klinik_id", [fn("COUNT", col("Doctor.id")), "sayi"]],
    include: [
      {
        model: User,
        attributes: [],
        where: { arsiv_tarihi: null },
        required: true,
      },
    ],
    where: { klinik_id: { [Op.ne]: null } },
    group: ["Doctor.klinik_id"],
    raw: true,
  });

  const map = new Map();
  rows.forEach((r) => map.set(Number(r.klinik_id), Number(r.sayi)));
  return map;
};

const getActivePatientCountsByClinic = async () => {
  const rows = await Patient.findAll({
    attributes: [
      [col("Doctor.klinik_id"), "klinik_id"],
      [fn("COUNT", col("Patient.id")), "sayi"],
    ],
    include: [
      {
        model: User,
        attributes: [],
        where: { arsiv_tarihi: null },
        required: true,
      },
      {
        model: Doctor,
        attributes: [],
        where: { klinik_id: { [Op.ne]: null } },
        required: true,
      },
    ],
    group: ["Doctor.klinik_id"],
    raw: true,
  });

  const map = new Map();
  rows.forEach((r) => map.set(Number(r.klinik_id), Number(r.sayi)));
  return map;
};

const countActiveDoctorsInClinic = (klinikId, transaction = null) => {
  return Doctor.count({
    where: { klinik_id: klinikId },
    include: [
      {
        model: User,
        attributes: [],
        where: { arsiv_tarihi: null },
        required: true,
      },
    ],
    ...(transaction ? { transaction } : {}),
  });
};

// --- DOKTORLAR ---
const findDoctors = async ({ klinik_id, durum = "aktif", organ, q } = {}) => {
  const doctorWhere = {};
  const userWhere = {};

  if (klinik_id) {
    doctorWhere.klinik_id = Number(klinik_id);
  }
  if (organ) {
    doctorWhere.organ = organ;
  }

  if (durum === "aktif") {
    userWhere.arsiv_tarihi = null;
  } else if (durum === "arsiv") {
    userWhere.arsiv_tarihi = { [Op.ne]: null };
  }

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    userWhere[Op.or] = [
      { ad: { [Op.iLike]: term } },
      { soyad: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
      { tc_kimlik: { [Op.iLike]: term } },
    ];
  }

  return Doctor.findAll({
    where: doctorWhere,
    include: [
      {
        model: User,
        attributes: { exclude: ["sifre"] },
        where: userWhere,
        required: true,
      },
      {
        model: Klinik,
        attributes: ["id", "ad", "arsiv_tarihi"],
        required: false,
      },
    ],
    order: [["id", "DESC"]],
  });
};

const findDoctorByIdWithDetails = (id, transaction = null) => {
  return Doctor.findByPk(id, {
    include: [
      {
        model: User,
        attributes: { exclude: ["sifre"] },
      },
      {
        model: Klinik,
        attributes: ["id", "ad", "arsiv_tarihi"],
      },
    ],
    ...(transaction ? { transaction } : {}),
  });
};

const getActivePatientCountsByDoctor = async () => {
  const rows = await Patient.findAll({
    attributes: ["doktor_id", [fn("COUNT", col("Patient.id")), "sayi"]],
    include: [
      {
        model: User,
        attributes: [],
        where: { arsiv_tarihi: null },
        required: true,
      },
    ],
    group: ["Patient.doktor_id"],
    raw: true,
  });

  const map = new Map();
  rows.forEach((r) => map.set(Number(r.doktor_id), Number(r.sayi)));
  return map;
};

const getAnalysisCountsByDoctor = async () => {
  const rows = await Analysis.findAll({
    attributes: ["doktor_id", [fn("COUNT", col("id")), "sayi"]],
    group: ["doktor_id"],
    raw: true,
  });

  const map = new Map();
  rows.forEach((r) => map.set(Number(r.doktor_id), Number(r.sayi)));
  return map;
};

const countActivePatientsByDoctor = (doktorId, transaction = null) => {
  return Patient.count({
    where: { doktor_id: doktorId },
    include: [
      {
        model: User,
        attributes: [],
        where: { arsiv_tarihi: null },
        required: true,
      },
    ],
    ...(transaction ? { transaction } : {}),
  });
};

// --- HASTALAR ---
const findPatients = async ({ klinik_id, doktor_id, durum = "aktif", q } = {}) => {
  const patientWhere = {};
  const userWhere = {};
  const doctorWhere = {};

  if (doktor_id) {
    patientWhere.doktor_id = Number(doktor_id);
  }
  if (klinik_id) {
    doctorWhere.klinik_id = Number(klinik_id);
  }

  if (durum === "aktif") {
    userWhere.arsiv_tarihi = null;
  } else if (durum === "arsiv") {
    userWhere.arsiv_tarihi = { [Op.ne]: null };
  }

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    userWhere[Op.or] = [
      { ad: { [Op.iLike]: term } },
      { soyad: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
      { tc_kimlik: { [Op.iLike]: term } },
    ];
  }

  return Patient.findAll({
    where: patientWhere,
    include: [
      {
        model: User,
        attributes: { exclude: ["sifre"] },
        where: userWhere,
        required: true,
      },
      {
        model: Doctor,
        where: Object.keys(doctorWhere).length ? doctorWhere : undefined,
        required: Boolean(klinik_id),
        include: [
          {
            model: User,
            attributes: ["id", "ad", "soyad"],
          },
          {
            model: Klinik,
            attributes: ["id", "ad"],
          },
        ],
      },
    ],
    order: [["id", "DESC"]],
  });
};

const findPatientByIdWithDetails = (id, transaction = null) => {
  return Patient.findByPk(id, {
    include: [
      {
        model: User,
        attributes: { exclude: ["sifre"] },
      },
      {
        model: Doctor,
        include: [
          {
            model: User,
            attributes: ["id", "ad", "soyad"],
          },
          {
            model: Klinik,
            attributes: ["id", "ad"],
          },
        ],
      },
    ],
    ...(transaction ? { transaction } : {}),
  });
};

const getAnalysisCountsByPatient = async () => {
  const rows = await Analysis.findAll({
    attributes: ["hasta_id", [fn("COUNT", col("id")), "sayi"]],
    group: ["hasta_id"],
    raw: true,
  });

  const map = new Map();
  rows.forEach((r) => map.set(Number(r.hasta_id), Number(r.sayi)));
  return map;
};

const transferOpenAppointmentsOfPatient = (
  hastaId,
  yeniDoktorId,
  yeniKlinikId,
  transaction = null
) => {
  const updateData = { doktor_id: yeniDoktorId };
  if (yeniKlinikId) {
    updateData.klinik_id = yeniKlinikId;
  }

  return Appointment.update(updateData, {
    where: {
      hasta_id: hastaId,
      durum: { [Op.in]: ["bekliyor", "onaylandi"] },
    },
    ...(transaction ? { transaction } : {}),
  });
};

// --- RANDEVULAR ---
const findAppointments = async ({
  klinik_id,
  doktor_id,
  hasta_id,
  durum,
  baslangic_tarihi,
  bitis_tarihi,
} = {}) => {
  const where = {};

  if (klinik_id) where.klinik_id = Number(klinik_id);
  if (doktor_id) where.doktor_id = Number(doktor_id);
  if (hasta_id) where.hasta_id = Number(hasta_id);
  if (durum) where.durum = durum;

  if (baslangic_tarihi || bitis_tarihi) {
    where.tarih_saat = {};
    if (baslangic_tarihi) {
      where.tarih_saat[Op.gte] = new Date(baslangic_tarihi);
    }
    if (bitis_tarihi) {
      const end = new Date(bitis_tarihi);
      end.setHours(23, 59, 59, 999);
      where.tarih_saat[Op.lte] = end;
    }
  }

  return Appointment.findAll({
    where,
    include: [
      {
        model: Patient,
        include: [{ model: User, attributes: ["id", "ad", "soyad", "tc_kimlik", "telefon"] }],
      },
      {
        model: Doctor,
        include: [{ model: User, attributes: ["id", "ad", "soyad"] }],
      },
      {
        model: Klinik,
        attributes: ["id", "ad"],
      },
    ],
    order: [["tarih_saat", "DESC"]],
  });
};

const findAppointmentById = (id) => {
  return Appointment.findByPk(id);
};

// --- ANALİZLER (SALT OKUNUR) ---
const findAnalyses = async ({
  klinik_id,
  doktor_id,
  hasta_id,
  organ,
  model,
  durum,
  q,
} = {}) => {
  const where = {};

  if (klinik_id) where.klinik_id = Number(klinik_id);
  if (doktor_id) where.doktor_id = Number(doktor_id);
  if (hasta_id) where.hasta_id = Number(hasta_id);
  if (organ) where.organ = organ;
  if (model) where.model = model;
  if (durum) where.durum = durum;

  if (q && q.trim()) {
    where.analiz_adi = { [Op.iLike]: `%${q.trim()}%` };
  }

  return Analysis.findAll({
    where,
    include: [
      {
        model: Patient,
        include: [{ model: User, attributes: ["id", "ad", "soyad", "tc_kimlik"] }],
      },
      {
        model: Doctor,
        include: [{ model: User, attributes: ["id", "ad", "soyad"] }],
      },
      {
        model: Klinik,
        attributes: ["id", "ad"],
      },
      {
        model: Report,
        attributes: ["id", "olusturulma_tarihi"],
        required: false,
      },
    ],
    order: [["id", "DESC"]],
  });
};

const findAnalysisByIdFull = (id) => {
  return Analysis.findByPk(id, {
    include: [
      {
        model: Patient,
        include: [{ model: User, attributes: ["id", "ad", "soyad", "tc_kimlik", "email"] }],
      },
      {
        model: Doctor,
        include: [{ model: User, attributes: ["id", "ad", "soyad", "email"] }],
      },
      {
        model: Klinik,
        attributes: ["id", "ad"],
      },
      {
        model: AnalysisSlice,
        required: false,
      },
      {
        model: Report,
        required: false,
      },
    ],
    order: [[AnalysisSlice, "sira_no", "ASC"]],
  });
};

// --- OTURUMLAR ---
const findSessions = async ({ durum = "tumu", user_id, rol, q } = {}) => {
  const where = {};
  const userWhere = {};
  const now = new Date();

  if (user_id) {
    where.user_id = Number(user_id);
  }

  if (durum === "aktif") {
    where.kapanis_tarihi = null;
    where.bitis_tarihi = { [Op.gt]: now };
  } else if (durum === "kapali") {
    where[Op.or] = [
      { kapanis_tarihi: { [Op.ne]: null } },
      { bitis_tarihi: { [Op.lte]: now } },
    ];
  }

  if (rol) {
    userWhere.rol = rol;
  }

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    userWhere[Op.or] = [
      { ad: { [Op.iLike]: term } },
      { soyad: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
    ];
  }

  return Session.findAll({
    where,
    include: [
      {
        model: User,
        attributes: ["id", "ad", "soyad", "email", "rol", "arsiv_tarihi"],
        where: Object.keys(userWhere).length ? userWhere : undefined,
        required: true,
      },
    ],
    order: [["giris_tarihi", "DESC"]],
    limit: 200,
  });
};

// --- DENETİM KAYITLARI ---
const findAuditLogs = async ({
  islem,
  rol,
  kullanici_id,
  hedef_tablo,
  basarili,
  baslangic_tarihi,
  bitis_tarihi,
  q,
  page = 1,
  limit = 50,
} = {}) => {
  const where = {};

  if (islem) where.islem = islem;
  if (rol) where.rol = rol;
  if (kullanici_id) where.kullanici_id = Number(kullanici_id);
  if (hedef_tablo) where.hedef_tablo = hedef_tablo;

  if (basarili !== undefined && basarili !== "") {
    where.basarili = basarili === true || basarili === "true";
  }

  if (baslangic_tarihi || bitis_tarihi) {
    where.tarih = {};
    if (baslangic_tarihi) {
      where.tarih[Op.gte] = new Date(baslangic_tarihi);
    }
    if (bitis_tarihi) {
      const end = new Date(bitis_tarihi);
      end.setHours(23, 59, 59, 999);
      where.tarih[Op.lte] = end;
    }
  }

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    where[Op.or] = [
      { islem: { [Op.iLike]: term } },
      { hedef_tablo: { [Op.iLike]: term } },
      { ip: { [Op.iLike]: term } },
    ];
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 500);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const { rows, count } = await AuditLog.findAndCountAll({
    where,
    include: [
      {
        model: User,
        attributes: ["id", "ad", "soyad", "email", "rol"],
        required: false,
      },
    ],
    order: [["tarih", "DESC"]],
    limit: safeLimit,
    offset,
  });

  return {
    kayitlar: rows,
    toplam: count,
    sayfa: safePage,
    toplam_sayfa: Math.ceil(count / safeLimit) || 1,
  };
};

module.exports = {
  findClinics,
  findClinicById,
  createClinic,
  getActiveDoctorCountsByClinic,
  getActivePatientCountsByClinic,
  countActiveDoctorsInClinic,
  findDoctors,
  findDoctorByIdWithDetails,
  getActivePatientCountsByDoctor,
  getAnalysisCountsByDoctor,
  countActivePatientsByDoctor,
  findPatients,
  findPatientByIdWithDetails,
  getAnalysisCountsByPatient,
  transferOpenAppointmentsOfPatient,
  findAppointments,
  findAppointmentById,
  findAnalyses,
  findAnalysisByIdFull,
  findSessions,
  findAuditLogs,
};