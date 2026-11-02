const { sequelize } = require("../config/db");

const userRepository = require("../repositories/userRepository");
const doctorRepository = require("../repositories/doctorRepository");
const patientRepository = require("../repositories/patientRepository");
const appointmentRepository = require("../repositories/appointmentRepository");

const serviceError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
};

const formatResult = (user) => ({
  id: user.id,
  ad: user.ad,
  soyad: user.soyad,
  rol: user.rol,
  arsiv_tarihi: user.arsiv_tarihi,
});

const archiveUser = async (userId) => {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw serviceError(404, "Kullanıcı bulunamadı.");
  }

  if (user.rol === "superadmin") {
    throw serviceError(403, "Süper admin arşivlenemez.");
  }

  if (user.arsiv_tarihi) {
    throw serviceError(400, "Kullanıcı zaten arşivde.");
  }

  if (user.rol === "doktor") {
    const doctor = await doctorRepository.findByUserId(user.id);

    if (doctor) {
      const aktifHastaSayisi = await patientRepository.countByDoctorId(
        doctor.id,
      );

      if (aktifHastaSayisi > 0) {
        throw serviceError(
          409,
          `Bu doktorun ${aktifHastaSayisi} aktif hastası var. Önce hastaları başka bir doktora devredin.`,
        );
      }
    }
  }

  user.arsiv_tarihi = new Date();
  await userRepository.save(user);

  return formatResult(user);
};

const restoreUser = async (userId) => {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw serviceError(404, "Kullanıcı bulunamadı.");
  }

  if (!user.arsiv_tarihi) {
    throw serviceError(400, "Kullanıcı arşivde değil.");
  }

  user.arsiv_tarihi = null;
  await userRepository.save(user);

  return formatResult(user);
};

const getTransferOptions = async (userId) => {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw serviceError(404, "Kullanıcı bulunamadı.");
  }

  if (user.rol !== "doktor") {
    throw serviceError(400, "Seçilen kullanıcı doktor değil.");
  }

  if (user.arsiv_tarihi) {
    throw serviceError(400, "Doktor zaten arşivde.");
  }

  const doctor = await doctorRepository.findByUserId(user.id);

  if (!doctor) {
    throw serviceError(404, "Doktor kaydı bulunamadı.");
  }

  if (!doctor.klinik_id) {
    throw serviceError(
      409,
      "Doktorun kliniği tanımlı olmadığı için devir yapılamaz.",
    );
  }

  const candidates = await doctorRepository.findTransferCandidatesByClinic(
    doctor.klinik_id,
    doctor.id,
  );

  return candidates.map((candidate) => ({
    id: candidate.id,
    user_id: candidate.user_id,
    ad: candidate.User.ad,
    soyad: candidate.User.soyad,
    unvan: candidate.unvan,
    uzmanlik: candidate.uzmanlik,
  }));
};

const transferDoctorPatients = async (userId, newDoctorId) => {
  const targetDoctorId = Number(newDoctorId);

  if (!Number.isInteger(targetDoctorId) || targetDoctorId <= 0) {
    throw serviceError(400, "Geçerli bir yeni doktor seçmelisiniz.");
  }

  return sequelize.transaction(async (transaction) => {
    const user = await userRepository.findById(userId, null, transaction);

    if (!user) {
      throw serviceError(404, "Kullanıcı bulunamadı.");
    }

    if (user.rol !== "doktor") {
      throw serviceError(400, "Seçilen kullanıcı doktor değil.");
    }

    if (user.arsiv_tarihi) {
      throw serviceError(400, "Doktor zaten arşivde.");
    }

    const oldDoctor = await doctorRepository.findByUserId(
      user.id,
      transaction,
      true,
    );

    if (!oldDoctor) {
      throw serviceError(404, "Doktor kaydı bulunamadı.");
    }

    if (!oldDoctor.klinik_id) {
      throw serviceError(409, "Doktorun kliniği tanımlı değil.");
    }

    const newDoctor = await doctorRepository.findTransferCandidateById(
      targetDoctorId,
      oldDoctor.klinik_id,
      transaction,
    );

    if (!newDoctor || newDoctor.id === oldDoctor.id) {
      throw serviceError(
        409,
        "Seçilen doktor aynı klinikte değil veya devir için uygun değil.",
      );
    }

    const patients = await patientRepository.findByDoctorIdWithUser(
      oldDoctor.id,
      transaction,
    );

    const patientIds = patients.map((patient) => patient.id);

    if (patientIds.length === 0) {
      throw serviceError(
        400,
        "Aktarılacak aktif hasta bulunamadı. Doktoru doğrudan arşivleyebilirsiniz.",
      );
    }

    const transferDate = new Date();

    await patientRepository.updateDoctorByIds(
      patientIds,
      newDoctor.id,
      transaction,
    );

    const [transferredAppointmentCount] =
      await appointmentRepository.transferUpcomingByDoctorAndPatientIds(
        oldDoctor.id,
        newDoctor.id,
        patientIds,
        transferDate,
        transaction,
      );

    user.arsiv_tarihi = transferDate;
    await userRepository.save(user, transaction);

    return {
      eskiDoktor: {
        id: oldDoctor.id,
        ad: user.ad,
        soyad: user.soyad,
      },
      yeniDoktor: {
        id: newDoctor.id,
        ad: newDoctor.User.ad,
        soyad: newDoctor.User.soyad,
      },
      aktarilanHastaSayisi: patientIds.length,
      aktarilanRandevuSayisi: transferredAppointmentCount,
      devirTarihi: transferDate,
      arsiv_tarihi: transferDate,
    };
  });
};

module.exports = {
  archiveUser,
  restoreUser,
  getTransferOptions,
  transferDoctorPatients,
};
