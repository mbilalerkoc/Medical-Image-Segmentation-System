const adminStatsRepository = require("../repositories/adminStatsRepository");

const ORGAN_LABELS = {
  beyin: "Beyin (MR)",
  bobrek: "Böbrek (BT)",
};

const MODEL_LABELS = {
  unet: "U-Net",
  unet_plus: "U-Net++",
};

const APPOINTMENT_STATUS_LABELS = {
  bekliyor: "Bekliyor",
  onaylandi: "Onaylandı",
  tamamlandi: "Tamamlandı",
  iptal_edildi: "İptal Edildi",
  gelmedi: "Gelmedi",
};

const formatIsoDate = (date) => {
  return date.toISOString().slice(0, 10);
};

const resolveDateRange = (baslangic_tarihi, bitis_tarihi) => {
  const end = bitis_tarihi ? new Date(bitis_tarihi) : new Date();
  const start = baslangic_tarihi
    ? new Date(baslangic_tarihi)
    : new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);

  return {
    startDate: formatIsoDate(start),
    endDate: formatIsoDate(end),
  };
};

const getDashboardStats = async (query = {}) => {
  const klinikId = query.klinik_id ? Number(query.klinik_id) : null;
  const { startDate, endDate } = resolveDateRange(
    query.baslangic_tarihi,
    query.bitis_tarihi,
  );

  const filterParams = { klinikId, startDate, endDate };

  const [
    summary,
    analysesOverTime,
    organRaw,
    modelRaw,
    klinikKirilimi,
    appointmentRaw,
    enCokAnalizYapanDoktorlar,
    yeniHastaKayitlari,
    confidenceRaw,
    gunlukGirisler,
  ] = await Promise.all([
    adminStatsRepository.getSummaryCounts(filterParams),
    adminStatsRepository.getAnalysesOverTime(filterParams),
    adminStatsRepository.getOrganDistribution(filterParams),
    adminStatsRepository.getModelDistribution(filterParams),
    adminStatsRepository.getClinicBreakdown(),
    adminStatsRepository.getAppointmentStatusDistribution(filterParams),
    adminStatsRepository.getTopDoctorsByAnalyses(filterParams),
    adminStatsRepository.getNewPatientsOverTime(filterParams),
    adminStatsRepository.getModelConfidenceStats(filterParams),
    adminStatsRepository.getDailyLogins(filterParams),
  ]);

  const organDagilimi = ["beyin", "bobrek"].map((key) => {
    const found = organRaw.find((r) => r.organ === key);
    return {
      kod: key,
      ad: ORGAN_LABELS[key] || key,
      sayi: found ? found.sayi : 0,
    };
  });

  const modelKullanimi = ["unet", "unet_plus"].map((key) => {
    const found = modelRaw.find((r) => r.model === key);
    return {
      kod: key,
      ad: MODEL_LABELS[key] || key,
      sayi: found ? found.sayi : 0,
    };
  });

  const randevuDurumlari = Object.keys(APPOINTMENT_STATUS_LABELS).map((key) => {
    const found = appointmentRaw.find((r) => r.durum === key);
    return {
      kod: key,
      ad: APPOINTMENT_STATUS_LABELS[key],
      sayi: found ? found.sayi : 0,
    };
  });

  const modelGuvenSkorlari = ["unet", "unet_plus"].map((key) => {
    const found = confidenceRaw.find((r) => r.model === key);
    return {
      kod: key,
      ad: MODEL_LABELS[key] || key,
      kesit_sayisi: found ? found.kesit_sayisi : 0,
      ortalama_guven_skoru: found ? found.ortalama_guven_skoru : 0,
      ortalama_patoloji_yuzdesi: found ? found.ortalama_patoloji_yuzdesi : 0,
    };
  });

  return {
    filtreler: {
      klinik_id: klinikId,
      baslangic_tarihi: startDate,
      bitis_tarihi: endDate,
    },
    ozet: summary.aktif,
    arsiv_ozet: summary.arsiv,
    grafikler: {
      zaman_icinde_analiz: analysesOverTime,
      organ_dagilimi: organDagilimi,
      model_kullanimi: modelKullanimi,
      klinik_kirilimi: klinikKirilimi,
      randevu_durumlari: randevuDurumlari,
      en_cok_analiz_yapan_doktorlar: enCokAnalizYapanDoktorlar,
      yeni_hasta_kayitlari: yeniHastaKayitlari,
      model_guven_skorlari: modelGuvenSkorlari,
      gunluk_girisler: gunlukGirisler,
    },
  };
};

module.exports = {
  getDashboardStats,
};
