import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  getAdminClinics,
  getAdminDoctors,
  getAdminAppointments,
  updateAdminAppointmentStatus,
} from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const STATUS_LABELS = {
  bekliyor: { label: "Bekliyor", cls: "badgeWarning" },
  onaylandi: { label: "Onaylandı", cls: "badgeInfo" },
  tamamlandi: { label: "Tamamlandı", cls: "badgeSuccess" },
  iptal_edildi: { label: "İptal Edildi", cls: "badgeDanger" },
  gelmedi: { label: "Gelmedi", cls: "badgeDanger" },
};

const AdminAppointments = () => {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    klinik_id: "",
    doktor_id: "",
    durum: "",
    baslangic_tarihi: "",
    bitis_tarihi: "",
  });

  useEffect(() => {
    Promise.all([getAdminClinics(), getAdminDoctors()])
      .then(([cRes, dRes]) => {
        if (cRes.basarili) setClinics(cRes.klinikler || []);
        if (dRes.basarili) setDoctors(dRes.doktorlar || []);
      })
      .catch(() => {});
  }, []);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });

      const res = await getAdminAppointments(params);
      if (!res.basarili) {
        toast.error(res.mesaj || "Randevular alınamadı.");
        return;
      }
      setAppointments(res.randevular || []);
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Randevular yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleStatusChange = async (id, yeniDurum) => {
    try {
      const res = await updateAdminAppointmentStatus(id, { durum: yeniDurum });
      if (!res.basarili) {
        toast.error(res.mesaj);
        return;
      }
      toast.success(res.mesaj);
      await fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Durum güncellenemedi.");
    }
  };

  return (
    <DashboardLayout title="Randevu Yönetimi">
      <div className={styles.pageWrapper}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Sistem Geneli Randevular</h2>
              <p className={styles.cardSubtitle}>
                Tüm klinik ve doktorlara ait randevuları filtreleyin ve durumlarını yönetin.
              </p>
            </div>
          </div>

          <div className={styles.filterBar}>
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
              value={filters.durum}
              onChange={(e) =>
                setFilters((p) => ({ ...p, durum: e.target.value }))
              }
            >
              <option value="">Tüm Durumlar</option>
              {Object.entries(STATUS_LABELS).map(([key, info]) => (
                <option key={key} value={key}>
                  {info.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              className={styles.filterSelect}
              value={filters.baslangic_tarihi}
              onChange={(e) =>
                setFilters((p) => ({ ...p, baslangic_tarihi: e.target.value }))
              }
            />

            <input
              type="date"
              className={styles.filterSelect}
              value={filters.bitis_tarihi}
              onChange={(e) =>
                setFilters((p) => ({ ...p, bitis_tarihi: e.target.value }))
              }
            />
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Tarih / Saat</th>
                  <th className={styles.th}>Hasta</th>
                  <th className={styles.th}>Doktor / Klinik</th>
                  <th className={styles.th}>Randevu Nedeni</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>Durum</th>
                  <th className={`${styles.th} ${styles.textRight}`}>Durum Değiştir</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Randevular yükleniyor...
                    </td>
                  </tr>
                ) : appointments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Randevu bulunamadı.
                    </td>
                  </tr>
                ) : (
                  appointments.map((a) => {
                    const st = STATUS_LABELS[a.durum] || {
                      label: a.durum,
                      cls: "badgeInfo",
                    };
                    return (
                      <tr key={a.id} className={styles.tr}>
                        <td className={styles.td}>
                          <span className={styles.strongText}>
                            {new Date(a.tarih_saat).toLocaleString("tr-TR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </span>
                          <span className={styles.subText}>{a.sure_dakika} dk</span>
                        </td>
                        <td className={styles.td}>
                          {a.hasta_adi}
                          <span className={styles.subText}>{a.hasta_tc}</span>
                        </td>
                        <td className={styles.td}>
                          {a.doktor_adi}
                          <span className={styles.subText}>{a.klinik_adi}</span>
                        </td>
                        <td className={styles.td}>{a.randevu_nedeni || "-"}</td>
                        <td className={`${styles.td} ${styles.textCenter}`}>
                          <span className={styles[st.cls]}>{st.label}</span>
                        </td>
                        <td className={`${styles.td} ${styles.textRight}`}>
                          <select
                            className={styles.filterSelect}
                            style={{ minWidth: 135 }}
                            value={a.durum}
                            onChange={(e) =>
                              handleStatusChange(a.id, e.target.value)
                            }
                          >
                            {Object.entries(STATUS_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminAppointments;