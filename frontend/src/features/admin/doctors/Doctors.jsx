import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  getAdminClinics,
  getAdminDoctors,
  createAdminDoctor,
  updateAdminDoctor,
  archiveAdminDoctor,
  restoreAdminDoctor,
} from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const EMPTY_FORM = {
  ad: "",
  soyad: "",
  email: "",
  tc_kimlik: "",
  telefon: "",
  unvan: "Uzm.Dr",
  uzmanlik: "",
  organ: "beyin",
  klinik_id: "",
  biyografi: "",
};

const Doctors = () => {
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    klinik_id: "",
    organ: "",
    durum: "aktif",
    q: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [lastInviteLink, setLastInviteLink] = useState("");

  useEffect(() => {
    getAdminClinics({ durum: "aktif" })
      .then((res) => {
        if (res.basarili) setClinics(res.klinikler || []);
      })
      .catch(() => {});
  }, []);

  const fetchDoctors = useCallback(async () => {
    try {
      setLoading(true);
      const params = { durum: filters.durum };
      if (filters.klinik_id) params.klinik_id = filters.klinik_id;
      if (filters.organ) params.organ = filters.organ;
      if (filters.q) params.q = filters.q;

      const res = await getAdminDoctors(params);
      if (!res.basarili) {
        toast.error(res.mesaj || "Doktorlar yüklenemedi.");
        return;
      }
      setDoctors(res.doktorlar || []);
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Doktorlar alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const openCreate = () => {
    setEditingDoctor(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditingDoctor(doc);
    setForm({
      ad: doc.ad || "",
      soyad: doc.soyad || "",
      email: doc.email || "",
      tc_kimlik: doc.tc_kimlik || "",
      telefon: doc.telefon || "",
      unvan: doc.unvan || "Uzm.Dr",
      uzmanlik: doc.uzmanlik || "",
      organ: doc.organ || "beyin",
      klinik_id: doc.klinik_id || "",
      biyografi: doc.biyografi || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        klinik_id: form.klinik_id ? Number(form.klinik_id) : null,
      };

      const res = editingDoctor
        ? await updateAdminDoctor(editingDoctor.id, payload)
        : await createAdminDoctor(payload);

      if (!res.basarili) {
        toast.error(res.mesaj || "İşlem başarısız.");
        return;
      }

      toast.success(res.mesaj);
      if (res.invite_link) {
        setLastInviteLink(res.invite_link);
      }
      setModalOpen(false);
      await fetchDoctors();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Doktor kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async (doc) => {
    const isArchived = Boolean(doc.arsiv_tarihi);
    const onay = window.confirm(
      isArchived
        ? `${doc.unvan} ${doc.ad} ${doc.soyad} hesabını arşivden çıkarmak istiyor musunuz?`
        : `${doc.unvan} ${doc.ad} ${doc.soyad} hesabını arşivleyip aktif oturumlarını sonlandırmak istiyor musunuz?`
    );
    if (!onay) return;

    try {
      const res = isArchived
        ? await restoreAdminDoctor(doc.id)
        : await archiveAdminDoctor(doc.id);

      if (!res.basarili) {
        toast.error(res.mesaj);
        return;
      }
      toast.success(res.mesaj);
      await fetchDoctors();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "İşlem başarısız.");
    }
  };

  return (
    <DashboardLayout title="Doktor Yönetimi">
      <div className={styles.pageWrapper}>
        {lastInviteLink && (
          <div className={styles.inviteBanner}>
            <div>
              <strong>Son Oluşturulan Doktor Şifre Belirleme Bağlantısı:</strong>
              <div className={styles.inviteCode}>{lastInviteLink}</div>
            </div>
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  navigator.clipboard.writeText(lastInviteLink);
                  toast.success("Davet bağlantısı panoya kopyalandı.");
                }}
              >
                Bağlantıyı Kopyala
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setLastInviteLink("")}
              >
                Kapat
              </button>
            </div>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Doktor Kadrosu</h2>
              <p className={styles.cardSubtitle}>
                Yeni doktorları davet bağlantısıyla kaydedin, klinik atamalarını ve hesap durumlarını yönetin.
              </p>
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={openCreate}
            >
              + Yeni Doktor Davet Et
            </button>
          </div>

          <div className={styles.filterBar}>
            <input
              type="text"
              className={styles.filterInput}
              placeholder="Ad, soyad, e-posta veya TC ara..."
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
              value={filters.durum}
              onChange={(e) =>
                setFilters((p) => ({ ...p, durum: e.target.value }))
              }
            >
              <option value="aktif">Aktif Doktorlar</option>
              <option value="arsiv">Arşivlenmiş Doktorlar</option>
              <option value="tumu">Tümü</option>
            </select>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Doktor</th>
                  <th className={styles.th}>Uzmanlık / Organ</th>
                  <th className={styles.th}>Klinik</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>Hasta / Analiz</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>Durum</th>
                  <th className={`${styles.th} ${styles.textRight}`}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Doktorlar yükleniyor...
                    </td>
                  </tr>
                ) : doctors.length === 0 ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Kayıt bulunamadı.
                    </td>
                  </tr>
                ) : (
                  doctors.map((doc) => (
                    <tr key={doc.id} className={styles.tr}>
                      <td className={styles.td}>
                        <span className={styles.strongText}>
                          {doc.unvan} {doc.ad} {doc.soyad}
                        </span>
                        <span className={styles.subText}>
                          {doc.email} • {doc.telefon || "-"}
                        </span>
                      </td>
                      <td className={styles.td}>
                        {doc.uzmanlik}
                        <span className={styles.subText}>
                          Organ: {doc.organ === "beyin" ? "Beyin" : "Böbrek"}
                        </span>
                      </td>
                      <td className={styles.td}>{doc.klinik_adi}</td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        <span className={styles.badgeInfo}>
                          {doc.aktif_hasta_sayisi} Hasta / {doc.analiz_sayisi} Analiz
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        {doc.arsiv_tarihi ? (
                          <span className={styles.badgeDanger}>Arşivli</span>
                        ) : doc.aktif ? (
                          <span className={styles.badgeSuccess}>Aktif</span>
                        ) : (
                          <span className={styles.badgeWarning}>Şifre Bekliyor</span>
                        )}
                      </td>
                      <td className={`${styles.td} ${styles.textRight}`}>
                        <div className={styles.actionGroup}>
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={() => openEdit(doc)}
                          >
                            Düzenle
                          </button>
                          <button
                            type="button"
                            className={
                              doc.arsiv_tarihi
                                ? styles.successLinkBtn
                                : styles.dangerLinkBtn
                            }
                            onClick={() => handleArchiveToggle(doc)}
                          >
                            {doc.arsiv_tarihi ? "Arşivden Çıkar" : "Arşivle"}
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
                {editingDoctor ? "Doktor Bilgilerini Düzenle" : "Yeni Doktor Davet Et"}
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
                <div>
                  <label className={styles.label}>Unvan *</label>
                  <select
                    className={styles.select}
                    value={form.unvan}
                    onChange={(e) => setForm({ ...form, unvan: e.target.value })}
                  >
                    <option value="Prof.Dr">Prof.Dr</option>
                    <option value="Doc.Dr">Doc.Dr</option>
                    <option value="Uzm.Dr">Uzm.Dr</option>
                    <option value="Dr">Dr</option>
                  </select>
                </div>

                <div>
                  <label className={styles.label}>Klinik</label>
                  <select
                    className={styles.select}
                    value={form.klinik_id}
                    onChange={(e) =>
                      setForm({ ...form, klinik_id: e.target.value })
                    }
                  >
                    <option value="">Klinik Seçiniz</option>
                    {clinics.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ad}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={styles.label}>Ad *</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    value={form.ad}
                    onChange={(e) => setForm({ ...form, ad: e.target.value })}
                  />
                </div>

                <div>
                  <label className={styles.label}>Soyad *</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    value={form.soyad}
                    onChange={(e) => setForm({ ...form, soyad: e.target.value })}
                  />
                </div>

                <div>
                  <label className={styles.label}>E-posta *</label>
                  <input
                    type="email"
                    required
                    className={styles.input}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div>
                  <label className={styles.label}>TC Kimlik</label>
                  <input
                    type="text"
                    maxLength={11}
                    className={styles.input}
                    value={form.tc_kimlik}
                    onChange={(e) =>
                      setForm({ ...form, tc_kimlik: e.target.value })
                    }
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
                  <label className={styles.label}>Uzmanlık Alanı *</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    placeholder="Örn: Nöroloji, Üroloji, Radyoloji"
                    value={form.uzmanlik}
                    onChange={(e) =>
                      setForm({ ...form, uzmanlik: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className={styles.label}>AI Analiz Organı *</label>
                  <select
                    className={styles.select}
                    value={form.organ}
                    onChange={(e) => setForm({ ...form, organ: e.target.value })}
                  >
                    <option value="beyin">Beyin</option>
                    <option value="bobrek">Böbrek</option>
                  </select>
                </div>

                <div className={styles.fullWidth}>
                  <label className={styles.label}>Biyografi / Not</label>
                  <textarea
                    rows="2"
                    className={styles.textarea}
                    value={form.biyografi}
                    onChange={(e) =>
                      setForm({ ...form, biyografi: e.target.value })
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
                  {saving
                    ? "İşleniyor..."
                    : editingDoctor
                      ? "Güncelle"
                      : "Kaydet & Davet Gönder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Doctors;