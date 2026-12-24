import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  getAdminClinics,
  createAdminClinic,
  updateAdminClinic,
  archiveAdminClinic,
  restoreAdminClinic,
} from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const EMPTY_FORM = { ad: "", adres: "", telefon: "", email: "" };

const Clinics = () => {
  const toast = useToast();
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [durum, setDurum] = useState("aktif");
  const [q, setQ] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClinic, setEditingClinic] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchClinics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAdminClinics({ durum, q });
      if (!res.basarili) {
        toast.error(res.mesaj || "Klinikler yüklenemedi.");
        return;
      }
      setClinics(res.klinikler || []);
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Klinikler alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [durum, q, toast]);

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  const openCreateModal = () => {
    setEditingClinic(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (clinic) => {
    setEditingClinic(clinic);
    setForm({
      ad: clinic.ad || "",
      adres: clinic.adres || "",
      telefon: clinic.telefon || "",
      email: clinic.email || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.ad.trim()) {
      toast.warning("Klinik adı zorunludur.");
      return;
    }

    try {
      setSaving(true);
      const res = editingClinic
        ? await updateAdminClinic(editingClinic.id, form)
        : await createAdminClinic(form);

      if (!res.basarili) {
        toast.error(res.mesaj || "İşlem başarısız.");
        return;
      }

      toast.success(res.mesaj);
      setModalOpen(false);
      await fetchClinics();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Klinik kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async (clinic) => {
    const isArchived = Boolean(clinic.arsiv_tarihi);
    const onay = window.confirm(
      isArchived
        ? `"${clinic.ad}" kliniğini arşivden çıkarmak istiyor musunuz?`
        : `"${clinic.ad}" kliniğini arşivlemek istiyor musunuz?`,
    );
    if (!onay) return;

    try {
      const res = isArchived
        ? await restoreAdminClinic(clinic.id)
        : await archiveAdminClinic(clinic.id);

      if (!res.basarili) {
        toast.error(res.mesaj);
        return;
      }
      toast.success(res.mesaj);
      await fetchClinics();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "İşlem gerçekleştirilemedi.");
    }
  };

  return (
    <DashboardLayout title="Klinik Yönetimi">
      <div className={styles.pageWrapper}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Klinikler ve Birimler</h2>
              <p className={styles.cardSubtitle}>
                Hastane klinik yapısını, aktif doktor ve hasta kapasitelerini
                yönetin.
              </p>
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={openCreateModal}
            >
              + Yeni Klinik Ekle
            </button>
          </div>

          <div className={styles.filterBar}>
            <input
              type="text"
              className={styles.filterInput}
              placeholder="Klinik adı, adres veya e-posta ara..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />

            <select
              className={styles.filterSelect}
              value={durum}
              onChange={(e) => setDurum(e.target.value)}
            >
              <option value="aktif">Aktif Klinikler</option>
              <option value="arsiv">Arşivlenmiş Klinikler</option>
              <option value="tumu">Tümü</option>
            </select>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Klinik Adı</th>
                  <th className={styles.th}>İletişim</th>
                  <th className={styles.th}>Adres</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>
                    Aktif Doktor
                  </th>
                  <th className={`${styles.th} ${styles.textCenter}`}>
                    Aktif Hasta
                  </th>
                  <th className={`${styles.th} ${styles.textCenter}`}>Durum</th>
                  <th className={`${styles.th} ${styles.textRight}`}>
                    İşlemler
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className={styles.emptyCell}>
                      Klinikler yükleniyor...
                    </td>
                  </tr>
                ) : clinics.length === 0 ? (
                  <tr>
                    <td colSpan="7" className={styles.emptyCell}>
                      Kayıt bulunamadı.
                    </td>
                  </tr>
                ) : (
                  clinics.map((clinic) => (
                    <tr key={clinic.id} className={styles.tr}>
                      <td className={`${styles.td} ${styles.strongText}`}>
                        {clinic.ad}
                      </td>
                      <td className={styles.td}>
                        {clinic.telefon || "-"}
                        <span className={styles.subText}>
                          {clinic.email || ""}
                        </span>
                      </td>
                      <td className={styles.td}>{clinic.adres || "-"}</td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        <span className={styles.badgeInfo}>
                          {clinic.aktif_doktor_sayisi}
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        <span className={styles.badgeInfo}>
                          {clinic.aktif_hasta_sayisi}
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        {clinic.arsiv_tarihi ? (
                          <span className={styles.badgeDanger}>Arşivli</span>
                        ) : (
                          <span className={styles.badgeSuccess}>Aktif</span>
                        )}
                      </td>
                      <td className={`${styles.td} ${styles.textRight}`}>
                        <div className={styles.actionGroup}>
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={() => openEditModal(clinic)}
                          >
                            Düzenle
                          </button>
                          <button
                            type="button"
                            className={
                              clinic.arsiv_tarihi
                                ? styles.successLinkBtn
                                : styles.dangerLinkBtn
                            }
                            onClick={() => handleArchiveToggle(clinic)}
                          >
                            {clinic.arsiv_tarihi ? "Arşivden Çıkar" : "Arşivle"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {editingClinic ? "Klinik Düzenle" : "Yeni Klinik Ekle"}
              </h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.modalBody}>
              <div className={styles.formGrid}>
                <div className={styles.fullWidth}>
                  <label className={styles.label}>Klinik Adı *</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    value={form.ad}
                    onChange={(e) => setForm({ ...form, ad: e.target.value })}
                    placeholder="Örn: Nöroloji ve Beyin Görüntüleme Kliniği"
                  />
                </div>

                <div>
                  <label className={styles.label}>Telefon</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={form.telefon}
                    onChange={(e) =>
                      setForm({ ...form, telefon: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className={styles.label}>E-posta</label>
                  <input
                    type="email"
                    className={styles.input}
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                  />
                </div>

                <div className={styles.fullWidth}>
                  <label className={styles.label}>
                    Adres / Bina Kat Bilgisi
                  </label>
                  <textarea
                    rows="3"
                    className={styles.textarea}
                    value={form.adres}
                    onChange={(e) =>
                      setForm({ ...form, adres: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setModalOpen(false)}
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={saving}
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Clinics;
