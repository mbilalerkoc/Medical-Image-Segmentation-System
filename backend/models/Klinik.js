const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Klinik = sequelize.define(
  "Klinik",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    ad: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    adres: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    telefon: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    olusturulma_tarihi: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    arsiv_tarihi: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "clinics",
    timestamps: false,
  }
);

module.exports = Klinik;