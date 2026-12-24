const { Op } = require("sequelize");
const Session = require("../models/Session");

const create = (data, transaction = null) => {
  return Session.create(data, transaction ? { transaction } : {});
};

const findById = (id) => {
  return Session.findByPk(id);
};

const touchLastActivity = (id, date = new Date()) => {
  return Session.update(
    { son_islem_tarihi: date },
    { where: { id, kapanis_tarihi: null } },
  );
};

const closeById = (id, reason = "cikis", transaction = null) => {
  return Session.update(
    {
      kapanis_tarihi: new Date(),
      kapanis_nedeni: reason,
    },
    {
      where: {
        id,
        kapanis_tarihi: null,
      },
      ...(transaction ? { transaction } : {}),
    },
  );
};

const closeAllActiveByUserId = (
  userId,
  reason = "arsiv",
  transaction = null,
) => {
  return Session.update(
    {
      kapanis_tarihi: new Date(),
      kapanis_nedeni: reason,
    },
    {
      where: {
        user_id: userId,
        kapanis_tarihi: null,
        bitis_tarihi: { [Op.gt]: new Date() },
      },
      ...(transaction ? { transaction } : {}),
    },
  );
};

module.exports = {
  create,
  findById,
  touchLastActivity,
  closeById,
  closeAllActiveByUserId,
};
