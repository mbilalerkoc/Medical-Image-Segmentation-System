const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const AuditLog = sequelize.define(
  "AuditLog",
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    kullanici_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    rol: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    islem: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    hedef_tablo: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    hedef_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    detay: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    ip: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    basarili: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    tarih: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "audit_logs",
    timestamps: false,
  },
);

module.exports = AuditLog;
