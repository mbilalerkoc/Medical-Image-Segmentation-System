const { Op } = require("sequelize");

const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Klinik = require("../models/Klinik");
const findByUserId = async (userId, transaction = null, lock = false) => {
  const options = {
    where: {
      user_id: userId,
    },
    transaction,
  };

  if (lock && transaction) {
    options.lock = transaction.LOCK.UPDATE;
  }

  return Doctor.findOne(options);
};

const findByUserIdWithClinic = async (userId, transaction = null) => {
  return Doctor.findOne({
    where: {
      user_id: userId,
    },
    include: [
      {
        model: Klinik,
        attributes: ["ad"],
      },
    ],
    transaction,
  });
};

const findById = async (doctorId, transaction = null) => {
  return Doctor.findByPk(doctorId, {
    transaction,
  });
};

const create = async (data, transaction = null) => {
  return Doctor.create(data, {
    transaction,
  });
};

const findByIdsWithUserAndClinic = async (doctorIds) => {
  if (!doctorIds.length) {
    return [];
  }

  return Doctor.findAll({
    where: {
      id: {
        [Op.in]: doctorIds,
      },
    },
    include: [
      {
        model: User,
        attributes: ["ad", "soyad"],
      },
      {
        model: Klinik,
        attributes: ["ad"],
      },
    ],
  });
};
const findByIdWithActiveUser = async (doctorId, transaction = null) =>
  Doctor.findByPk(doctorId, {
    include: [
      {
        model: User,
        attributes: ["id"],
        where: { arsiv_tarihi: null },
        required: true,
      },
    ],
    transaction,
  });

const findTransferCandidatesByClinic = async (clinicId, excludeDoctorId) => {
  return Doctor.findAll({
    where: {
      klinik_id: clinicId,
      id: {
        [Op.ne]: excludeDoctorId,
      },
    },
    attributes: ["id", "user_id", "klinik_id", "unvan", "uzmanlik"],
    include: [
      {
        model: User,
        attributes: ["id", "ad", "soyad"],
        where: {
          rol: "doktor",
          aktif: true,
          arsiv_tarihi: null,
        },
        required: true,
      },
    ],
    order: [["id", "ASC"]],
  });
};

const findTransferCandidateById = async (
  doctorId,
  clinicId,
  transaction = null,
) => {
  return Doctor.findOne({
    where: {
      id: doctorId,
      klinik_id: clinicId,
    },
    include: [
      {
        model: User,
        attributes: ["id", "ad", "soyad", "rol", "aktif", "arsiv_tarihi"],
        where: {
          rol: "doktor",
          aktif: true,
          arsiv_tarihi: null,
        },
        required: true,
      },
    ],
    transaction,
  });
};

module.exports = {
  findByUserId,
  findByUserIdWithClinic,
  findById,
  create,
  findByIdsWithUserAndClinic,
  findByIdWithActiveUser,
  findTransferCandidatesByClinic,
  findTransferCandidateById,
};
