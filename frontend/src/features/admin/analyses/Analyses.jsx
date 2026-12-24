import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  getAdminClinics,
  getAdminDoctors,
  getAdminAnalyses,
  getAdminAnalysisDetail,
} from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const AdminAnalyses = () => {
  const toast = useToast();
  const [analyses, setAnalyses] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    klinik_id: "",
    doktor_id: "",
    organ: "",
    model: "",
    q: "",
  });

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    Promise.all([getAdminClinics(), getAdminDoctors()])
      .then(([cRes, dRes]) => {
        if (cRes.basarili) setClinics(cRes.klinikler || []);
        if (dRes.basarili) setDoctors(dRes.doktorlar || []);
      })
      .catch(() => {});
  }, []);

  const fetchAnalyses = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });

      const res = await getAdminAnalyses(params);
      if (!res.basarili) {
        toast.error(res.mesaj || "Analizler yüklenemedi.");
        return;
      }
      setAnalyses(res.analizler || []);
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Analizler alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchAnalyses();
  }, [fetchAnalyses]);

  const handleInspect = async (id) => {
    try {
      setDetailLoading(true);
      const res = await getAdminAnalysisDetail(id);
      if (!res.basarili) {
        toast.error(res.mesaj || "Analiz detayı alınamadı.");
        return;
      }
      setSelectedDetail(res.analiz);
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Detay yüklenemedi.");
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <DashboardLayout title="Analiz ve Rapor Denetimi">
      <div className={styles.pageWrapper}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>
                AI Segmentasyon Analizleri (KVKK Salt-Okunur Denetim)
              </h2>
              <p className={styles.cardSubtitle}>
                Tıbbi görüntüler ve raporlar üzerinde değişiklik yapılamaz; her detay görüntüleme işlemi denetim kaydına işlenir.
              </p>
            </div>
            <span className={styles.badgeInfo}>Salt-Okunur Mod</span>
          </div>

          <div className={styles.filterBar}>
            <input
              type="text"
              className={styles.filterInput}
              placeholder="Analiz adı ara..."
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
            />

            <select
              className={styles.filterSelect}
              value={filters.klinik_id}
              onChange={(e) =>
                setFilters((p) => ({ ...p, klinik_id: e.target.value }))
              }
            >
              <option value="">Tüm Klinikler</option>
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.ad}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={filters.doktor_id}
              onChange={(e) =>
                setFilters((p) => ({ ...p, doktor_id: e.target.value }))
              }
            >
              <option value="">Tüm Doktorlar</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.unvan} {d.ad} {d.soyad}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={filters.organ}
              onChange={(e) =>
                setFilters((p) => ({ ...p, organ: e.target.value }))
              }
            >
              <option value="">Tüm Organlar</option>
              <option value="beyin">Beyin</option>
              <option value="bobrek">Böbrek</option>
            </select>

            <select
              className={styles.filterSelect}
              value={filters.model}
              onChange={(e) =>
                setFilters((p) => ({ ...p, model: e.target.value }))
              }
            >
              <option value="">Tüm Modeller</option>
              <option value="unet">U-Net</option>
              <option value="unet_plus">U-Net++</option>
            </select>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Analiz</th>
                  <th className={styles.th}>Hasta</th>
                  <th className={styles.th}>Doktor / Klinik</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>Organ / Model</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>Rapor</th>
                  <th className={`${styles.th} ${styles.textRight}`}>Denetim</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Analizler yükleniyor...
                    </td>
                  </tr>
                ) : analyses.length === 0 ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Analiz kaydı bulunamadı.
                    </td>
                  </tr>
                ) : (
                  analyses.map((a) => (
                    <tr key={a.id} className={styles.tr}>
                      <td className={`${styles.td} ${styles.strongText}`}>
                        {a.analiz_adi}
                      </td>
                      <td className={styles.td}>
                        {a.hasta_adi}
                        <span className={styles.subText}>{a.hasta_tc}</span>
                      </td>
                      <td className={styles.td}>
                        {a.doktor_adi}
                        <span className={styles.subText}>{a.klinik_adi}</span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        <span className={styles.badgeInfo}>
                          {a.organ === "beyin" ? "Beyin" : "Böbrek"} •{" "}
                          {a.model === "unet_plus" ? "U-Net++" : "U-Net"}
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        {a.rapor_sayisi > 0 ? (
                          <span className={styles.badgeSuccess}>
                            {a.rapor_sayisi} Rapor
                          </span>
                        ) : (
                          <span className={styles.badgeWarning}>Rapor Yok</span>
                        )}
                      </td>
                      <td className={`${styles.td} ${styles.textRight}`}>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          disabled={detailLoading}
                          onClick={() => handleInspect(a.id)}
                        >
                          Salt-Okunur İncele
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ANALİZ DETAY ÖNİZLEME MODALI */}
      {selectedDetail && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} ${styles.modalWide}`}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {selectedDetail.analiz_adi} — KVKK Denetim Görünümü
              </h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setSelectedDetail(null)}
              >
                ×
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.kpiGrid}>
                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>Hasta</span>
                  <strong>{selectedDetail.hasta?.ad_soyad || "-"}</strong>
                  <span className={styles.subText}>
                    TC: {selectedDetail.hasta?.tc_kimlik || "-"}
                  </span>
                </div>

                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>Sorumlu Doktor</span>
                  <strong>
                    {selectedDetail.doktor?.unvan}{" "}
                    {selectedDetail.doktor?.ad_soyad || "-"}
                  </strong>
                  <span className={styles.subText}>
                    {selectedDetail.klinik?.ad || "-"}
                  </span>
                </div>

                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>Model & Organ</span>
                  <strong>
                    {selectedDetail.organ === "beyin" ? "Beyin" : "Böbrek"} /{" "}
                    {selectedDetail.model === "unet_plus" ? "U-Net++" : "U-Net"}
                  </strong>
                  <span className={styles.subText}>
                    Kesit Sayısı: {selectedDetail.kesitler?.length || 0}
                  </span>
                </div>
              </div>

              <h4>Kesitler ve Segmentasyon Maskeleri</h4>
              <div className={styles.sliceGrid}>
                {(selectedDetail.kesitler || []).map((s) => (
                  <div key={s.id} className={styles.sliceCard}>
                    <strong>Kesit #{s.sira_no}</strong>
                    <div className={styles.sliceImages}>
                      {s.original_image && (
                        <img src={s.original_image} alt={`Kesit ${s.sira_no}`} />
                      )}
                      {s.mask_image && (
                        <img src={s.mask_image} alt={`Maske ${s.sira_no}`} />
                      )}
                    </div>
                    <div className={styles.subText}>
                      Patoloji: %{s.patoloji_yuzdesi ?? 0} • Alan:{" "}
                      {Number(s.alan_mm2 || 0).toFixed(2)} mm² • Güven: %
                      {((Number(s.guven_skoru) || 0) * 100).toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>

              {selectedDetail.raporlar?.length > 0 && (
                <div>
                  <h4>Doktor Rapor Notları</h4>
                  {selectedDetail.raporlar.map((r) => (
                    <div key={r.id} className={styles.sliceCard}>
                      <span className={styles.subText}>
                        Oluşturulma:{" "}
                        {new Date(r.olusturulma_tarihi).toLocaleString("tr-TR")}
                      </span>
                      <p style={{ margin: "6px 0 0" }}>
                        {r.doktor_notu || "Doktor notu girilmemiş."}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setSelectedDetail(null)}
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminAnalyses;