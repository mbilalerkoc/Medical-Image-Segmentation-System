const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Session = sequelize.define(
  "Session",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    ip: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    giris_tarihi: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    son_islem_tarihi: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    bitis_tarihi: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    kapanis_tarihi: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    kapanis_nedeni: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
  },
  {
    tableName: "sessions",
    timestamps: false,
  }
);

module.exports = Session;