import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  getAdminSessions,
  terminateAdminSession,
  getAdminAuditLogs,
  exportAdminAuditLogs,
} from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const SecurityLogs = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState("sessions");

  // Oturumlar State
  const [sessions, setSessions] = useState([]);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionFilters, setSessionFilters] = useState({
    durum: "aktif",
    rol: "",
    q: "",
  });

  // Denetim Kayıtları State
  const [logs, setLogs] = useState([]);
  const [logMeta, setLogMeta] = useState({ toplam: 0, sayfa: 1, toplam_sayfa: 1 });
  const [logLoading, setLogLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [logFilters, setLogFilters] = useState({
    rol: "",
    basarili: "",
    baslangic_tarihi: "",
    bitis_tarihi: "",
    q: "",
    page: 1,
  });

  const fetchSessions = useCallback(async () => {
    try {
      setSessionLoading(true);
      const params = { durum: sessionFilters.durum };
      if (sessionFilters.rol) params.rol = sessionFilters.rol;
      if (sessionFilters.q) params.q = sessionFilters.q;

      const res = await getAdminSessions(params);
      if (res.basarili) {
        setSessions(res.oturumlar || []);
      }
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Oturumlar alınamadı.");
    } finally {
      setSessionLoading(false);
    }
  }, [sessionFilters, toast]);

  const fetchAuditLogs = useCallback(async () => {
    try {
      setLogLoading(true);
      const params = { page: logFilters.page, limit: 30 };
      if (logFilters.rol) params.rol = logFilters.rol;
      if (logFilters.basarili !== "") params.basarili = logFilters.basarili;
      if (logFilters.baslangic_tarihi)
        params.baslangic_tarihi = logFilters.baslangic_tarihi;
      if (logFilters.bitis_tarihi) params.bitis_tarihi = logFilters.bitis_tarihi;
      if (logFilters.q) params.q = logFilters.q;

      const res = await getAdminAuditLogs(params);
      if (res.basarili) {
        setLogs(res.kayitlar || []);
        setLogMeta({
          toplam: res.toplam || 0,
          sayfa: res.sayfa || 1,
          toplam_sayfa: res.toplam_sayfa || 1,
        });
      }
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Denetim kayıtları alınamadı.");
    } finally {
      setLogLoading(false);
    }
  }, [logFilters, toast]);

  useEffect(() => {
    if (activeTab === "sessions") fetchSessions();
  }, [activeTab, fetchSessions]);

  useEffect(() => {
    if (activeTab === "logs") fetchAuditLogs();
  }, [activeTab, fetchAuditLogs]);

  const handleTerminateSession = async (session) => {
    if (!window.confirm(`${session.kullanici_adi} oturumunu sonlandırmak istiyor musunuz?`)) {
      return;
    }
    try {
      const res = await terminateAdminSession(session.id);
      if (!res.basarili) {
        toast.error(res.mesaj);
        return;
      }
      toast.success(res.mesaj);
      await fetchSessions();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Oturum sonlandırılamadı.");
    }
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const params = {};
      if (logFilters.rol) params.rol = logFilters.rol;
      if (logFilters.basarili !== "") params.basarili = logFilters.basarili;
      if (logFilters.baslangic_tarihi)
        params.baslangic_tarihi = logFilters.baslangic_tarihi;
      if (logFilters.bitis_tarihi) params.bitis_tarihi = logFilters.bitis_tarihi;
      if (logFilters.q) params.q = logFilters.q;

      const blob = await exportAdminAuditLogs(params);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `pathovision_audit_logs_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Denetim kayıtları CSV olarak indirildi.");
    } catch (error) {
      toast.error("CSV dışa aktarma başarısız.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <DashboardLayout title="Oturumlar ve Denetim Kayıtları">
      <div className={styles.pageWrapper}>
        <div className={styles.card}>
          <div className={styles.tabBar}>
            <button
              type="button"
              className={`${styles.tabBtn} ${
                activeTab === "sessions" ? styles.tabBtnActive : ""
              }`}
              onClick={() => setActiveTab("sessions")}
            >
              Oturum Yönetimi (Sessions)
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${
                activeTab === "logs" ? styles.tabBtnActive : ""
              }`}
              onClick={() => setActiveTab("logs")}
            >
              Denetim Kayıtları (Audit Logs)
            </button>
          </div>

          {activeTab === "sessions" ? (
            <>
              <div className={styles.filterBar}>
                <input
                  type="text"
                  className={styles.filterInput}
                  placeholder="Kullanıcı adı veya e-posta ara..."
                  value={sessionFilters.q}
                  onChange={(e) =>
                    setSessionFilters((p) => ({ ...p, q: e.target.value }))
                  }
                />
                <select
                  className={styles.filterSelect}
                  value={sessionFilters.rol}
                  onChange={(e) =>
                    setSessionFilters((p) => ({ ...p, rol: e.target.value }))
                  }
                >
                  <option value="">Tüm Roller</option>
                  <option value="superadmin">Super Admin</option>
                  <option value="doktor">Doktor</option>
                  <option value="hasta">Hasta</option>
                </select>
                <select
                  className={styles.filterSelect}
                  value={sessionFilters.durum}
                  onChange={(e) =>
                    setSessionFilters((p) => ({ ...p, durum: e.target.value }))
                  }
                >
                  <option value="aktif">Aktif Oturumlar</option>
                  <option value="kapali">Kapanmış Oturumlar</option>
                  <option value="tumu">Tümü</option>
                </select>
              </div>

              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th className={styles.th}>Kullanıcı</th>
                      <th className={styles.th}>Rol</th>
                      <th className={styles.th}>IP Adresi</th>
                      <th className={styles.th}>Giriş / Son İşlem</th>
                      <th className={`${styles.th} ${styles.textCenter}`}>Durum</th>
                      <th className={`${styles.th} ${styles.textRight}`}>İşlem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessionLoading ? (
                      <tr>
                        <td colSpan="6" className={styles.emptyCell}>
                          Oturumlar yükleniyor...
                        </td>
                      </tr>
                    ) : sessions.length === 0 ? (
                      <tr>
                        <td colSpan="6" className={styles.emptyCell}>
                          Oturum kaydı bulunamadı.
                        </td>
                      </tr>
                    ) : (
                      sessions.map((s) => (
                        <tr key={s.id} className={styles.tr}>
                          <td className={styles.td}>
                            <span className={styles.strongText}>
                              {s.kullanici_adi} {s.mevcut_oturum ? "(Siz)" : ""}
                            </span>
                            <span className={styles.subText}>{s.email}</span>
                          </td>
                          <td className={styles.td}>{s.rol}</td>
                          <td className={styles.td}>{s.ip}</td>
                          <td className={styles.td}>
                            {new Date(s.giris_tarihi).toLocaleString("tr-TR")}
                            <span className={styles.subText}>
                              Son: {new Date(s.son_islem_tarihi).toLocaleString("tr-TR")}
                            </span>
                          </td>
                          <td className={`${styles.td} ${styles.textCenter}`}>
                            {s.aktif ? (
                              <span className={styles.badgeSuccess}>Aktif</span>
                            ) : (
                              <span className={styles.badgeDanger}>
                                Kapalı ({s.kapanis_nedeni || "-"})
                              </span>
                            )}
                          </td>
                          <td className={`${styles.td} ${styles.textRight}`}>
                            {s.aktif && !s.mevcut_oturum ? (
                              <button
                                type="button"
                                className={styles.dangerLinkBtn}
                                onClick={() => handleTerminateSession(s)}
                              >
                                Oturumu Kapat
                              </button>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              <div className={styles.filterBar}>
                <input
                  type="text"
                  className={styles.filterInput}
                  placeholder="İşlem kodu, tablo veya IP ara..."
                  value={logFilters.q}
                  onChange={(e) =>
                    setLogFilters((p) => ({ ...p, q: e.target.value, page: 1 }))
                  }
                />
                <select
                  className={styles.filterSelect}
                  value={logFilters.rol}
                  onChange={(e) =>
                    setLogFilters((p) => ({ ...p, rol: e.target.value, page: 1 }))
                  }
                >
                  <option value="">Tüm Roller</option>
                  <option value="superadmin">Super Admin</option>
                  <option value="doktor">Doktor</option>
                  <option value="hasta">Hasta</option>
                </select>
                <select
                  className={styles.filterSelect}
                  value={logFilters.basarili}
                  onChange={(e) =>
                    setLogFilters((p) => ({
                      ...p,
                      basarili: e.target.value,
                      page: 1,
                    }))
                  }
                >
                  <option value="">Tüm Sonuçlar</option>
                  <option value="true">Başarılı</option>
                  <option value="false">Başarısız</option>
                </select>
                <input
                  type="date"
                  className={styles.filterSelect}
                  value={logFilters.baslangic_tarihi}
                  onChange={(e) =>
                    setLogFilters((p) => ({
                      ...p,
                      baslangic_tarihi: e.target.value,
                      page: 1,
                    }))
                  }
                />
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={exporting}
                  onClick={handleExportCsv}
                >
                  {exporting ? "İndiriliyor..." : "CSV Dışa Aktar"}
                </button>
              </div>

              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th className={styles.th}>Tarih</th>
                      <th className={styles.th}>Kullanıcı</th>
                      <th className={styles.th}>İşlem</th>
                      <th className={styles.th}>Hedef</th>
                      <th className={styles.th}>IP</th>
                      <th className={`${styles.th} ${styles.textCenter}`}>Sonuç</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logLoading ? (
                      <tr>
                        <td colSpan="6" className={styles.emptyCell}>
                          Denetim kayıtları yükleniyor...
                        </td>
                      </tr>
                    ) : logs.length === 0 ? (
                      <tr>
                        <td colSpan="6" className={styles.emptyCell}>
                          Kayıt bulunamadı.
                        </td>
                      </tr>
                    ) : (
                      logs.map((l) => (
                        <tr key={l.id} className={styles.tr}>
                          <td className={styles.td}>
                            {new Date(l.tarih).toLocaleString("tr-TR")}
                          </td>
                          <td className={styles.td}>
                            <span className={styles.strongText}>
                              {l.kullanici_adi}
                            </span>
                            <span className={styles.subText}>{l.rol}</span>
                          </td>
                          <td className={`${styles.td} ${styles.strongText}`}>
                            {l.islem}
                          </td>
                          <td className={styles.td}>
                            {l.hedef_tablo}
                            {l.hedef_id ? ` #${l.hedef_id}` : ""}
                          </td>
                          <td className={styles.td}>{l.ip}</td>
                          <td className={`${styles.td} ${styles.textCenter}`}>
                            {l.basarili ? (
                              <span className={styles.badgeSuccess}>Başarılı</span>
                            ) : (
                              <span className={styles.badgeDanger}>Başarısız</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className={styles.pagination}>
                <span className={styles.subText}>
                  Toplam {logMeta.toplam} kayıt (Sayfa {logMeta.sayfa} /{" "}
                  {logMeta.toplam_sayfa})
                </span>
                <div className={styles.actionGroup}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={logMeta.sayfa <= 1}
                    onClick={() =>
                      setLogFilters((p) => ({ ...p, page: p.page - 1 }))
                    }
                  >
                    Önceki
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={logMeta.sayfa >= logMeta.toplam_sayfa}
                    onClick={() =>
                      setLogFilters((p) => ({ ...p, page: p.page + 1 }))
                    }
                  >
                    Sonraki
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SecurityLogs;