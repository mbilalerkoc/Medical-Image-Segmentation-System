const auditLogRepository = require("../repositories/auditLogRepository");

const log = async ({
  kullaniciId = null,
  rol = null,
  islem,
  hedefTablo = null,
  hedefId = null,
  detay = null,
  ip = null,
  basarili = true,
}) => {
  try {
    await auditLogRepository.create({
      kullanici_id: kullaniciId,
      rol,
      islem,
      hedef_tablo: hedefTablo,
      hedef_id: hedefId,
      detay,
      ip,
      basarili,
    });
  } catch (error) {
    console.error("AUDIT LOG YAZMA HATASI:", error.message);
  }
};

module.exports = {
  log,
};