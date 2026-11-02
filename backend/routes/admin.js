const express = require("express");

const router = express.Router();

const {
  archiveUser,
  restoreUser,
  getTransferOptions,
  transferDoctorPatients,
} = require("../controllers/adminUserController");

const { protect, authorize } = require("../middlewares/authMiddleware");

router.use(protect, authorize("superadmin"));

router.get("/users/:id/transfer-options", getTransferOptions);
router.patch("/users/:id/transfer", transferDoctorPatients);

router.patch("/users/:id/archive", archiveUser);
router.patch("/users/:id/restore", restoreUser);

module.exports = router;
