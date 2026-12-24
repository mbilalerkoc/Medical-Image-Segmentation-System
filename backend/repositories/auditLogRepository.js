const AuditLog = require("../models/AuditLog");

const create = (data) => {
  return AuditLog.create(data);
};

module.exports = {
  create,
};
