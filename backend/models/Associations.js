const User = require("./User");
const Klinik = require("./Klinik");
const Doctor = require("./Doctor");
const Patient = require("./Patient");
const Appointment = require("./Appointment");
const Analysis = require("./Analysis");
const AnalysisSlice = require("./AnalysisSlice");
const Report = require("./Report");
const Session = require("./Session");
const AuditLog = require("./AuditLog");

const initAssociations = () => {
  if (!Patient.associations.Doctor) {
    Patient.belongsTo(Doctor, { foreignKey: "doktor_id" });
    Doctor.hasMany(Patient, { foreignKey: "doktor_id" });
  }

  if (!Appointment.associations.Patient) {
    Appointment.belongsTo(Patient, { foreignKey: "hasta_id" });
    Patient.hasMany(Appointment, { foreignKey: "hasta_id" });
  }

  if (!Appointment.associations.Doctor) {
    Appointment.belongsTo(Doctor, { foreignKey: "doktor_id" });
    Doctor.hasMany(Appointment, { foreignKey: "doktor_id" });
  }

  if (!Appointment.associations.Klinik) {
    Appointment.belongsTo(Klinik, { foreignKey: "klinik_id" });
    Klinik.hasMany(Appointment, { foreignKey: "klinik_id" });
  }

  if (!Analysis.associations.Patient) {
    Analysis.belongsTo(Patient, { foreignKey: "hasta_id" });
    Patient.hasMany(Analysis, { foreignKey: "hasta_id" });
  }

  if (!Analysis.associations.Doctor) {
    Analysis.belongsTo(Doctor, { foreignKey: "doktor_id" });
    Doctor.hasMany(Analysis, { foreignKey: "doktor_id" });
  }

  if (!Analysis.associations.Klinik) {
    Analysis.belongsTo(Klinik, { foreignKey: "klinik_id" });
    Klinik.hasMany(Analysis, { foreignKey: "klinik_id" });
  }

  if (!Analysis.associations.AnalysisSlices) {
    Analysis.hasMany(AnalysisSlice, { foreignKey: "analiz_id" });
    AnalysisSlice.belongsTo(Analysis, { foreignKey: "analiz_id" });
  }

  if (!Analysis.associations.Reports) {
    Analysis.hasMany(Report, { foreignKey: "analiz_id" });
    Report.belongsTo(Analysis, { foreignKey: "analiz_id" });
  }

  if (!Session.associations.User) {
    Session.belongsTo(User, { foreignKey: "user_id" });
    User.hasMany(Session, { foreignKey: "user_id" });
  }

  if (!AuditLog.associations.User) {
    AuditLog.belongsTo(User, { foreignKey: "kullanici_id" });
    User.hasMany(AuditLog, { foreignKey: "kullanici_id" });
  }
};

module.exports = initAssociations;
