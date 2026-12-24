const { QueryTypes } = require("sequelize");
const { sequelize } = require("../config/db");

let cachedDateColumns = null;

const detectDateColumns = async () => {
  if (cachedDateColumns) return cachedDateColumns;

  const rows = await sequelize.query(
    `
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('analyses', 'users', 'patients')
      AND column_name IN ('olusturulma_tarihi', 'created_at', 'olusturulma_tarihi')
    `,
    { type: QueryTypes.SELECT },
  );

  const pick = (table) => {
    const found = rows.find((r) => r.table_name === table);
    return found ? found.column_name : null;
  };

  cachedDateColumns = {
    analyses: pick("analyses"),
    users: pick("users"),
    patients: pick("patients"),
  };

  return cachedDateColumns;
};

const getSummaryCounts = async ({ klinikId } = {}) => {
  const clinicFilterDoctor = klinikId ? "AND d.klinik_id = :klinikId" : "";
  const clinicFilterPatient = klinikId ? "AND d.klinik_id = :klinikId" : "";
  const clinicFilterAnalysis = klinikId ? "AND a.klinik_id = :klinikId" : "";
  const clinicFilterAppointment = klinikId
    ? "AND ap.klinik_id = :klinikId"
    : "";
  const clinicFilterClinic = klinikId ? "AND c.id = :klinikId" : "";

  const [aktif] = await sequelize.query(
    `
    SELECT
      (SELECT COUNT(*)::int FROM clinics c WHERE c.arsiv_tarihi IS NULL ${clinicFilterClinic}) AS aktif_klinik,
      (SELECT COUNT(*)::int FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.arsiv_tarihi IS NULL ${clinicFilterDoctor}) AS aktif_doktor,
      (SELECT COUNT(*)::int FROM patients p JOIN users u ON u.id = p.user_id LEFT JOIN doctors d ON d.id = p.doktor_id WHERE u.arsiv_tarihi IS NULL ${clinicFilterPatient}) AS aktif_hasta,
      (SELECT COUNT(*)::int FROM analyses a WHERE 1=1 ${clinicFilterAnalysis}) AS toplam_analiz,
      (SELECT COUNT(*)::int FROM appointments ap WHERE 1=1 ${clinicFilterAppointment}) AS toplam_randevu,
      (SELECT COUNT(*)::int FROM sessions s WHERE s.kapanis_tarihi IS NULL AND s.bitis_tarihi > NOW()) AS aktif_oturum
    `,
    {
      replacements: { klinikId },
      type: QueryTypes.SELECT,
    },
  );

  const [arsiv] = await sequelize.query(
    `
    SELECT
      (SELECT COUNT(*)::int FROM clinics WHERE arsiv_tarihi IS NOT NULL) AS arsiv_klinik,
      (SELECT COUNT(*)::int FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.arsiv_tarihi IS NOT NULL) AS arsiv_doktor,
      (SELECT COUNT(*)::int FROM patients p JOIN users u ON u.id = p.user_id WHERE u.arsiv_tarihi IS NOT NULL) AS arsiv_hasta
    `,
    { type: QueryTypes.SELECT },
  );

  return { aktif, arsiv };
};

const getAnalysesOverTime = async ({ klinikId, startDate, endDate }) => {
  const dateCols = await detectDateColumns();
  const analysisDateCol = dateCols.analyses;
  const clinicClause = klinikId ? "AND a.klinik_id = :klinikId" : "";

  // analyses tablosunda tarih kolonu varsa doğrudan onu, yoksa reports / audit_logs üzerinden tarih serisi üret
  if (analysisDateCol) {
    return sequelize.query(
      `
      WITH gunler AS (
        SELECT generate_series(CAST(:startDate AS DATE), CAST(:endDate AS DATE), INTERVAL '1 day')::date AS gun
      ),
      sayim AS (
        SELECT DATE(a.${analysisDateCol}) AS gun, COUNT(*)::int AS adet
        FROM analyses a
        WHERE DATE(a.${analysisDateCol}) BETWEEN CAST(:startDate AS DATE) AND CAST(:endDate AS DATE)
          ${clinicClause}
        GROUP BY DATE(a.${analysisDateCol})
      )
      SELECT TO_CHAR(g.gun, 'YYYY-MM-DD') AS tarih, COALESCE(s.adet, 0)::int AS analiz_sayisi
      FROM gunler g
      LEFT JOIN sayim s ON s.gun = g.gun
      ORDER BY g.gun ASC
      `,
      {
        replacements: { klinikId, startDate, endDate },
        type: QueryTypes.SELECT,
      },
    );
  }

  return sequelize.query(
    `
    WITH gunler AS (
      SELECT generate_series(CAST(:startDate AS DATE), CAST(:endDate AS DATE), INTERVAL '1 day')::date AS gun
    ),
    sayim AS (
      SELECT DATE(r.olusturulma_tarihi) AS gun, COUNT(DISTINCT a.id)::int AS adet
      FROM analyses a
      JOIN reports r ON r.analiz_id = a.id
      WHERE DATE(r.olusturulma_tarihi) BETWEEN CAST(:startDate AS DATE) AND CAST(:endDate AS DATE)
        ${clinicClause}
      GROUP BY DATE(r.olusturulma_tarihi)
    )
    SELECT TO_CHAR(g.gun, 'YYYY-MM-DD') AS tarih, COALESCE(s.adet, 0)::int AS analiz_sayisi
    FROM gunler g
    LEFT JOIN sayim s ON s.gun = g.gun
    ORDER BY g.gun ASC
    `,
    {
      replacements: { klinikId, startDate, endDate },
      type: QueryTypes.SELECT,
    },
  );
};

const getOrganDistribution = async ({ klinikId }) => {
  const clinicClause = klinikId ? "WHERE a.klinik_id = :klinikId" : "";

  return sequelize.query(
    `
    SELECT a.organ, COUNT(*)::int AS sayi
    FROM analyses a
    ${clinicClause}
    GROUP BY a.organ
    ORDER BY sayi DESC
    `,
    {
      replacements: { klinikId },
      type: QueryTypes.SELECT,
    },
  );
};

const getModelDistribution = async ({ klinikId }) => {
  const clinicClause = klinikId ? "WHERE a.klinik_id = :klinikId" : "";

  return sequelize.query(
    `
    SELECT a.model, COUNT(*)::int AS sayi
    FROM analyses a
    ${clinicClause}
    GROUP BY a.model
    ORDER BY sayi DESC
    `,
    {
      replacements: { klinikId },
      type: QueryTypes.SELECT,
    },
  );
};

const getClinicBreakdown = async () => {
  return sequelize.query(
    `
    SELECT
      c.id,
      c.ad AS klinik_adi,
      (
        SELECT COUNT(*)::int
        FROM doctors d
        JOIN users u ON u.id = d.user_id
        WHERE d.klinik_id = c.id AND u.arsiv_tarihi IS NULL
      ) AS doktor_sayisi,
      (
        SELECT COUNT(*)::int
        FROM patients p
        JOIN users u ON u.id = p.user_id
        JOIN doctors d ON d.id = p.doktor_id
        WHERE d.klinik_id = c.id AND u.arsiv_tarihi IS NULL
      ) AS hasta_sayisi,
      (
        SELECT COUNT(*)::int
        FROM analyses a
        WHERE a.klinik_id = c.id
      ) AS analiz_sayisi,
      (
        SELECT COUNT(*)::int
        FROM appointments ap
        WHERE ap.klinik_id = c.id
      ) AS randevu_sayisi
    FROM clinics c
    WHERE c.arsiv_tarihi IS NULL
    ORDER BY analiz_sayisi DESC, c.id ASC
    `,
    { type: QueryTypes.SELECT },
  );
};

const getAppointmentStatusDistribution = async ({
  klinikId,
  startDate,
  endDate,
}) => {
  const clinicClause = klinikId ? "AND ap.klinik_id = :klinikId" : "";

  return sequelize.query(
    `
    SELECT ap.durum, COUNT(*)::int AS sayi
    FROM appointments ap
    WHERE DATE(ap.tarih_saat) BETWEEN CAST(:startDate AS DATE) AND CAST(:endDate AS DATE)
      ${clinicClause}
    GROUP BY ap.durum
    ORDER BY sayi DESC
    `,
    {
      replacements: { klinikId, startDate, endDate },
      type: QueryTypes.SELECT,
    },
  );
};

const getTopDoctorsByAnalyses = async ({ klinikId, limit = 8 }) => {
  const clinicClause = klinikId ? "AND d.klinik_id = :klinikId" : "";

  return sequelize.query(
    `
    SELECT
      d.id AS doktor_id,
      TRIM(CONCAT(d.unvan, ' ', u.ad, ' ', u.soyad)) AS doktor_adi,
      COALESCE(c.ad, 'Atanmamış') AS klinik_adi,
      COUNT(a.id)::int AS analiz_sayisi
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    LEFT JOIN clinics c ON c.id = d.klinik_id
    LEFT JOIN analyses a ON a.doktor_id = d.id
    WHERE u.arsiv_tarihi IS NULL
      ${clinicClause}
    GROUP BY d.id, d.unvan, u.ad, u.soyad, c.ad
    ORDER BY analiz_sayisi DESC, d.id ASC
    LIMIT :limit
    `,
    {
      replacements: { klinikId, limit },
      type: QueryTypes.SELECT,
    },
  );
};

const getNewPatientsOverTime = async ({ klinikId, startDate, endDate }) => {
  const dateCols = await detectDateColumns();
  const patientDateCol = dateCols.patients || dateCols.users;
  const clinicClause = klinikId ? "AND d.klinik_id = :klinikId" : "";

  if (patientDateCol) {
    const tableAlias = dateCols.patients ? "p" : "u";
    return sequelize.query(
      `
      WITH gunler AS (
        SELECT generate_series(CAST(:startDate AS DATE), CAST(:endDate AS DATE), INTERVAL '1 day')::date AS gun
      ),
      sayim AS (
        SELECT DATE(${tableAlias}.${patientDateCol}) AS gun, COUNT(*)::int AS adet
        FROM patients p
        JOIN users u ON u.id = p.user_id
        LEFT JOIN doctors d ON d.id = p.doktor_id
        WHERE DATE(${tableAlias}.${patientDateCol}) BETWEEN CAST(:startDate AS DATE) AND CAST(:endDate AS DATE)
          ${clinicClause}
        GROUP BY DATE(${tableAlias}.${patientDateCol})
      )
      SELECT TO_CHAR(g.gun, 'YYYY-MM-DD') AS tarih, COALESCE(s.adet, 0)::int AS hasta_sayisi
      FROM gunler g
      LEFT JOIN sayim s ON s.gun = g.gun
      ORDER BY g.gun ASC
      `,
      {
        replacements: { klinikId, startDate, endDate },
        type: QueryTypes.SELECT,
      },
    );
  }

  // Fallback: audit_logs içindeki HASTA_OLUSTURULDU kayıtlarından günlük dağılım
  return sequelize.query(
    `
    WITH gunler AS (
      SELECT generate_series(CAST(:startDate AS DATE), CAST(:endDate AS DATE), INTERVAL '1 day')::date AS gun
    ),
    sayim AS (
      SELECT DATE(al.tarih) AS gun, COUNT(*)::int AS adet
      FROM audit_logs al
      WHERE al.islem = 'HASTA_OLUSTURULDU'
        AND al.basarili = true
        AND DATE(al.tarih) BETWEEN CAST(:startDate AS DATE) AND CAST(:endDate AS DATE)
      GROUP BY DATE(al.tarih)
    )
    SELECT TO_CHAR(g.gun, 'YYYY-MM-DD') AS tarih, COALESCE(s.adet, 0)::int AS hasta_sayisi
    FROM gunler g
    LEFT JOIN sayim s ON s.gun = g.gun
    ORDER BY g.gun ASC
    `,
    {
      replacements: { startDate, endDate },
      type: QueryTypes.SELECT,
    },
  );
};

const getModelConfidenceStats = async ({ klinikId }) => {
  const clinicClause = klinikId ? "AND a.klinik_id = :klinikId" : "";

  return sequelize.query(
    `
    SELECT
      a.model,
      COUNT(s.id)::int AS kesit_sayisi,
      COALESCE(ROUND(AVG(s.guven_skoru)::numeric, 2), 0)::float AS ortalama_guven_skoru,
      COALESCE(ROUND(AVG(s.patoloji_yuzdesi)::numeric, 2), 0)::float AS ortalama_patoloji_yuzdesi
    FROM analyses a
    JOIN analysis_slices s ON s.analiz_id = a.id
    WHERE 1=1 ${clinicClause}
    GROUP BY a.model
    ORDER BY a.model ASC
    `,
    {
      replacements: { klinikId },
      type: QueryTypes.SELECT,
    },
  );
};

const getDailyLogins = async ({ startDate, endDate }) => {
  return sequelize.query(
    `
    WITH gunler AS (
      SELECT generate_series(CAST(:startDate AS DATE), CAST(:endDate AS DATE), INTERVAL '1 day')::date AS gun
    ),
    sayim AS (
      SELECT
        DATE(tarih) AS gun,
        COUNT(*) FILTER (WHERE islem = 'GIRIS_BASARILI')::int AS basarili_giris,
        COUNT(*) FILTER (WHERE islem = 'GIRIS_BASARISIZ')::int AS basarisiz_giris
      FROM audit_logs
      WHERE islem IN ('GIRIS_BASARILI', 'GIRIS_BASARISIZ')
        AND DATE(tarih) BETWEEN CAST(:startDate AS DATE) AND CAST(:endDate AS DATE)
      GROUP BY DATE(tarih)
    )
    SELECT
      TO_CHAR(g.gun, 'YYYY-MM-DD') AS tarih,
      COALESCE(s.basarili_giris, 0)::int AS basarili_giris,
      COALESCE(s.basarisiz_giris, 0)::int AS basarisiz_giris
    FROM gunler g
    LEFT JOIN sayim s ON s.gun = g.gun
    ORDER BY g.gun ASC
    `,
    {
      replacements: { startDate, endDate },
      type: QueryTypes.SELECT,
    },
  );
};

module.exports = {
  getSummaryCounts,
  getAnalysesOverTime,
  getOrganDistribution,
  getModelDistribution,
  getClinicBreakdown,
  getAppointmentStatusDistribution,
  getTopDoctorsByAnalyses,
  getNewPatientsOverTime,
  getModelConfidenceStats,
  getDailyLogins,
};
