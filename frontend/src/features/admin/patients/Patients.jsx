import React, { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  getAdminClinics,
  getAdminDoctors,
  getAdminPatients,
  createAdminPatient,
  updateAdminPatient,
  transferAdminPatient,
  archiveAdminPatient,
  restoreAdminPatient,
} from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const EMPTY_FORM = {
  ad: "",
  soyad: "",
  email: "",
  tc_kimlik: "",
  doktor_id: "",
  telefon: "",
  dogum_tarihi: "",
  cinsiyet: "",
  kan_grubu: "",
  adres: "",
};

const Patients = () => {
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    klinik_id: "",
    doktor_id: "",
    durum: "aktif",
    q: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [lastInviteLink, setLastInviteLink] = useState("");

  // Hasta Devir Modalı
  const [transferTarget, setTransferTarget] = useState(null);
  const [targetDoctorId, setTargetDoctorId] = useState("");
  const [transferAppointments, setTransferAppointments] = useState(true);
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    Promise.all([
      getAdminClinics({ durum: "aktif" }),
      getAdminDoctors({ durum: "aktif" }),
    ])
      .then(([cRes, dRes]) => {
        if (cRes.basarili) setClinics(cRes.klinikler || []);
        if (dRes.basarili) setDoctors(dRes.doktorlar || []);
      })
      .catch(() => {});
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      setLoading(true);
      const params = { durum: filters.durum };
      if (filters.klinik_id) params.klinik_id = filters.klinik_id;
      if (filters.doktor_id) params.doktor_id = filters.doktor_id;
      if (filters.q) params.q = filters.q;

      const res = await getAdminPatients(params);
      if (!res.basarili) {
        toast.error(res.mesaj || "Hastalar yüklenemedi.");
        return;
      }
      setPatients(res.hastalar || []);
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Hastalar alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const openCreate = () => {
    setEditingPatient(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingPatient(p);
    setForm({
      ad: p.ad || "",
      soyad: p.soyad || "",
      email: p.email || "",
      tc_kimlik: p.tc_kimlik || "",
      doktor_id: p.doktor_id || "",
      telefon: p.telefon || "",
      dogum_tarihi: p.dogum_tarihi || "",
      cinsiyet: p.cinsiyet || "",
      kan_grubu: p.kan_grubu || "",
      adres: p.adres || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = editingPatient
        ? await updateAdminPatient(editingPatient.id, form)
        : await createAdminPatient({
            ...form,
            doktor_id: Number(form.doktor_id),
          });

      if (!res.basarili) {
        toast.error(res.mesaj || "İşlem başarısız.");
        return;
      }

      toast.success(res.mesaj);
      if (res.invite_link) {
        setLastInviteLink(res.invite_link);
      }
      setModalOpen(false);
      await fetchPatients();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Hasta kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const openTransferModal = (patient) => {
    setTransferTarget(patient);
    setTargetDoctorId("");
    setTransferAppointments(true);
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!targetDoctorId) {
      toast.warning("Lütfen hedef doktoru seçin.");
      return;
    }

    try {
      setTransferring(true);
      const res = await transferAdminPatient(transferTarget.id, {
        hedef_doktor_id: Number(targetDoctorId),
        randevulari_aktar: transferAppointments,
      });

      if (!res.basarili) {
        toast.error(res.mesaj);
        return;
      }

      toast.success(res.mesaj);
      setTransferTarget(null);
      await fetchPatients();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Hasta devri başarısız.");
    } finally {
      setTransferring(false);
    }
  };

  const handleArchiveToggle = async (p) => {
    const isArchived = Boolean(p.arsiv_tarihi);
    const onay = window.confirm(
      isArchived
        ? `${p.ad} ${p.soyad} kaydını arşivden çıkarmak istiyor musunuz?`
        : `${p.ad} ${p.soyad} kaydını arşivlemek istiyor musunuz?`,
    );
    if (!onay) return;

    try {
      const res = isArchived
        ? await restoreAdminPatient(p.id)
        : await archiveAdminPatient(p.id);

      if (!res.basarili) {
        toast.error(res.mesaj);
        return;
      }
      toast.success(res.mesaj);
      await fetchPatients();
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "İşlem başarısız.");
    }
  };

  return (
    <DashboardLayout title="Hasta Yönetimi">
      <div className={styles.pageWrapper}>
        {lastInviteLink && (
          <div className={styles.inviteBanner}>
            <div>
              <strong>Son Oluşturulan Hasta Şifre Belirleme Bağlantısı:</strong>
              <div className={styles.inviteCode}>{lastInviteLink}</div>
            </div>
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  navigator.clipboard.writeText(lastInviteLink);
                  toast.success("Davet bağlantısı kopyalandı.");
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
              <h2 className={styles.cardTitle}>Kayıtlı Hastalar</h2>
              <p className={styles.cardSubtitle}>
                Hasta kayıtlarını oluşturun, sorumlu doktor devri yapın veya
                arşivleyin.
              </p>
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={openCreate}
            >
              + Yeni Hasta Ekle
            </button>
          </div>

          <div className={styles.filterBar}>
            <input
              type="text"
              className={styles.filterInput}
              placeholder="Ad, soyad, TC Kimlik veya e-posta ara..."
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
              value={filters.durum}
              onChange={(e) =>
                setFilters((p) => ({ ...p, durum: e.target.value }))
              }
            >
              <option value="aktif">Aktif Hastalar</option>
              <option value="arsiv">Arşivlenmiş Hastalar</option>
              <option value="tumu">Tümü</option>
            </select>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>TC Kimlik</th>
                  <th className={styles.th}>Hasta</th>
                  <th className={styles.th}>Sorumlu Doktor / Klinik</th>
                  <th className={`${styles.th} ${styles.textCenter}`}>
                    Analiz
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
                    <td colSpan="6" className={styles.emptyCell}>
                      Hastalar yükleniyor...
                    </td>
                  </tr>
                ) : patients.length === 0 ? (
                  <tr>
                    <td colSpan="6" className={styles.emptyCell}>
                      Kayıt bulunamadı.
                    </td>
                  </tr>
                ) : (
                  patients.map((p) => (
                    <tr key={p.id} className={styles.tr}>
                      <td className={styles.td}>{p.tc_kimlik}</td>
                      <td className={styles.td}>
                        <span className={styles.strongText}>
                          {p.ad} {p.soyad}
                        </span>
                        <span className={styles.subText}>
                          {p.email} • {p.telefon || "-"}
                        </span>
                      </td>
                      <td className={styles.td}>
                        {p.doktor_adi}
                        <span className={styles.subText}>{p.klinik_adi}</span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        <span className={styles.badgeInfo}>
                          {p.analiz_sayisi}
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.textCenter}`}>
                        {p.arsiv_tarihi ? (
                          <span className={styles.badgeDanger}>Arşivli</span>
                        ) : p.aktif ? (
                          <span className={styles.badgeSuccess}>Aktif</span>
                        ) : (
                          <span className={styles.badgeWarning}>
                            Şifre Bekliyor
                          </span>
                        )}
                      </td>
                      <td className={`${styles.td} ${styles.textRight}`}>
                        <div className={styles.actionGroup}>
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={() => openEdit(p)}
                          >
                            Düzenle
                          </button>
                          {!p.arsiv_tarihi && (
                            <button
                              type="button"
                              className={styles.linkBtn}
                              onClick={() => openTransferModal(p)}
                            >
                              Doktor Devri
                            </button>
                          )}
                          <button
                            type="button"
                            className={
                              p.arsiv_tarihi
                                ? styles.successLinkBtn
                                : styles.dangerLinkBtn
                            }
                            onClick={() => handleArchiveToggle(p)}
                          >
                            {p.arsiv_tarihi ? "Arşivden Çıkar" : "Arşivle"}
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

      {/* HASTA EKLE / DÜZENLE MODALI */}
      {modalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {editingPatient
                  ? "Hasta Bilgilerini Düzenle"
                  : "Yeni Hasta Kaydı"}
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
                {!editingPatient && (
                  <div className={styles.fullWidth}>
                    <label className={styles.label}>Sorumlu Doktor *</label>
                    <select
                      required
                      className={styles.select}
                      value={form.doktor_id}
                      onChange={(e) =>
                        setForm({ ...form, doktor_id: e.target.value })
                      }
                    >
                      <option value="">Doktor Seçiniz</option>
                      {doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.unvan} {d.ad} {d.soyad} ({d.klinik_adi})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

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
                    onChange={(e) =>
                      setForm({ ...form, soyad: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className={styles.label}>TC Kimlik *</label>
                  <input
                    type="text"
                    required
                    maxLength={11}
                    className={styles.input}
                    value={form.tc_kimlik}
                    onChange={(e) =>
                      setForm({ ...form, tc_kimlik: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className={styles.label}>E-posta *</label>
                  <input
                    type="email"
                    required
                    className={styles.input}
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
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
                  <label className={styles.label}>Doğum Tarihi</label>
                  <input
                    type="date"
                    className={styles.input}
                    value={form.dogum_tarihi}
                    onChange={(e) =>
                      setForm({ ...form, dogum_tarihi: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className={styles.label}>Cinsiyet</label>
                  <select
                    className={styles.select}
                    value={form.cinsiyet}
                    onChange={(e) =>
                      setForm({ ...form, cinsiyet: e.target.value })
                    }
                  >
                    <option value="">Seçiniz</option>
                    <option value="erkek">Erkek</option>
                    <option value="kadin">Kadın</option>
                  </select>
                </div>

                <div>
                  <label className={styles.label}>Kan Grubu</label>
                  <select
                    className={styles.select}
                    value={form.kan_grubu}
                    onChange={(e) =>
                      setForm({ ...form, kan_grubu: e.target.value })
                    }
                  >
                    <option value="">Seçiniz</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="0+">0+</option>
                    <option value="0-">0-</option>
                  </select>
                </div>

                <div className={styles.fullWidth}>
                  <label className={styles.label}>Adres</label>
                  <textarea
                    rows="2"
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
                  {saving
                    ? "Kaydediliyor..."
                    : editingPatient
                      ? "Güncelle"
                      : "Kaydet & Davet Gönder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HASTA DEVİR MODALI */}
      {transferTarget && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                Hasta Doktor Devri: {transferTarget.ad} {transferTarget.soyad}
              </h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setTransferTarget(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className={styles.modalBody}>
              <p className={styles.cardSubtitle}>
                Mevcut Doktor: <strong>{transferTarget.doktor_adi}</strong> (
                {transferTarget.klinik_adi})
              </p>

              <div>
                <label className={styles.label}>Yeni Sorumlu Doktor *</label>
                <select
                  required
                  className={styles.select}
                  value={targetDoctorId}
                  onChange={(e) => setTargetDoctorId(e.target.value)}
                >
                  <option value="">Hedef Doktor Seçiniz</option>
                  {doctors
                    .filter(
                      (d) => Number(d.id) !== Number(transferTarget.doktor_id),
                    )
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.unvan} {d.ad} {d.soyad} — {d.klinik_adi}
                      </option>
                    ))}
                </select>
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={transferAppointments}
                  onChange={(e) => setTransferAppointments(e.target.checked)}
                />
                <span>
                  Bekleyen ve onaylanmış açık randevuları da yeni doktora aktar
                </span>
              </label>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setTransferTarget(null)}
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={transferring}
                >
                  {transferring ? "Devrediliyor..." : "Devri Tamamla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Patients;
