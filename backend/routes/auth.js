const express = require("express");
const {
  login,
  logout,
  setPassword,
  createDoctor,
  me,
} = require("../controllers/authController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

// Sisteme Giriş
router.post("/login", login);

// Mevcut Oturumu Doğrula
router.get("/me", protect, me);

// Oturumu Kapat
router.post("/logout", protect, logout);

// Davet Linki ile Şifre Belirleme (Hasta & Doktor)
router.post("/set-password", setPassword);

// Süper Admin Doktor Kayıt & Davet Rotası
router.post("/create-doctor", protect, authorize("superadmin"), createDoctor);

module.exports = router;