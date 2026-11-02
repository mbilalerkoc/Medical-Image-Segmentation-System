require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./config/db");
const analyzeRoutes = require("./routes/analyze");
const authRoutes = require("./routes/auth");
const patientRoutes = require("./routes/patient");
const dashboardRoutes = require("./routes/dashboard");
const settingsRoutes = require("./routes/settings");
const appointmentRoutes = require("./routes/appointment");
const notificationRoutes = require("./routes/notification");
const reportRoutes = require("./routes/report");
const adminRoutes = require("./routes/admin");
const {
  sendAppointmentReminders,
} = require("./services/appointmentReminderService");

const app = express();
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  sendAppointmentReminders();

  setInterval(sendAppointmentReminders, 15 * 60 * 1000);
});

app.use(cors());
app.use(express.json());
app.use(
  express.urlencoded({
    extended: true,
  }),
);

app.use("/api/admin", adminRoutes);

app.use("/uploads", express.static("uploads"));

app.use("/api/auth", authRoutes);
app.use("/api/analyze", analyzeRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);

app.listen(PORT, () => {
  console.log(`🚀 PathоVision Backend ${PORT} portunda çalışıyor.`);

  console.log(`🔗 Python AI Servisi: ${process.env.PYTHON_API_URL}`);
});
