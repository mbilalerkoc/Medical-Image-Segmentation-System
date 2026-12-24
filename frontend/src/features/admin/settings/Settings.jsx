import React, { useEffect, useRef, useState } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  updateProfile,
  uploadProfilePhoto,
  deleteProfilePhoto,
  changePassword,
  getProfilePhotoUrl,
} from "../../../services/settingsService";
import {
  getUser,
  setUser as setStoredUser,
} from "../../../utils/authStorage";
import useToast from "../../../hooks/useToast";
import styles from "../styles/AdminShared.module.css";

const AdminSettings = () => {
  const toast = useToast();
  const photoInputRef = useRef(null);

  const [user, setUser] = useState({
    ad: "",
    soyad: "",
    email: "",
    telefon: "",
    profil_resmi: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    mevcutSifre: "",
    yeniSifre: "",
    yeniSifreTekrar: "",
  });

  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    const userObj = getUser() || {};
    setUser({
      ad: userObj.ad || "",
      soyad: userObj.soyad || "",
      email: userObj.email || "",
      telefon: userObj.telefon || "",
      profil_resmi: userObj.profil_resmi || "",
    });
  }, []);

  const syncLocalUser = (patch) => {
    const oldUser = getUser() || {};
    const updated = { ...oldUser, ...patch };
    setStoredUser(updated);
    window.dispatchEvent(new Event("userUpdated"));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const data = await updateProfile({
        ad: user.ad.trim(),
        soyad: user.soyad.trim(),
        email: user.email.trim(),
        telefon: user.telefon.trim(),
      });

      if (!data.basarili) {
        toast.error(data.mesaj || "Güncellenemedi.");
        return;
      }

      syncLocalUser(data.user || user);
      toast.success(data.mesaj || "Profil bilgileri güncellendi.");
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Profil güncellenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await uploadProfilePhoto(file);
      if (!data.basarili) {
        toast.error(data.mesaj);
        return;
      }
      const photoPath = data.profil_resmi || data.user?.profil_resmi || "";
      setUser((p) => ({ ...p, profil_resmi: photoPath }));
      syncLocalUser({ profil_resmi: photoPath });
      toast.success("Profil fotoğrafı güncellendi.");
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Fotoğraf yüklenemedi.");
    } finally {
      e.target.value = "";
    }
  };

  const handlePhotoRemove = async () => {
    try {
      const data = await deleteProfilePhoto();
      if (!data.basarili) {
        toast.error(data.mesaj);
        return;
      }
      setUser((p) => ({ ...p, profil_resmi: "" }));
      syncLocalUser({ profil_resmi: "" });
      toast.success("Profil fotoğrafı kaldırıldı.");
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Fotoğraf kaldırılamadı.");
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.yeniSifre !== passwordForm.yeniSifreTekrar) {
      toast.warning("Yeni şifreler eşleşmiyor.");
      return;
    }

    try {
      setPasswordSaving(true);
      const data = await changePassword({
        mevcut_sifre: passwordForm.mevcutSifre,
        yeni_sifre: passwordForm.yeniSifre,
        yeni_sifre_tekrar: passwordForm.yeniSifreTekrar,
      });

      if (!data.basarili) {
        toast.error(data.mesaj);
        return;
      }

      setPasswordForm({ mevcutSifre: "", yeniSifre: "", yeniSifreTekrar: "" });
      toast.success(data.mesaj || "Şifre güncellendi.");
    } catch (error) {
      toast.error(error.response?.data?.mesaj || "Şifre değiştirilemedi.");
    } finally {
      setPasswordSaving(false);
    }
  };

  const photoUrl = getProfilePhotoUrl(user.profil_resmi);

  return (
    <DashboardLayout title="Yönetici Ayarları">
      <div className={styles.pageWrapper}>
        <div className={styles.chartGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Profil Bilgileri</h2>
              <div className={styles.actionGroup}>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: "none" }}
                  onChange={handlePhotoUpload}
                />
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => photoInputRef.current?.click()}
                >
                  {photoUrl ? "Fotoğrafı Değiştir" : "Fotoğraf Yükle"}
                </button>
                {photoUrl && (
                  <button
                    type="button"
                    className={styles.dangerLinkBtn}
                    onClick={handlePhotoRemove}
                  >
                    Kaldır
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className={styles.modalBody}>
              <div className={styles.formGrid}>
                <div>
                  <label className={styles.label}>Ad *</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    value={user.ad}
                    onChange={(e) => setUser({ ...user, ad: e.target.value })}
                  />
                </div>
                <div>
                  <label className={styles.label}>Soyad *</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    value={user.soyad}
                    onChange={(e) => setUser({ ...user, soyad: e.target.value })}
                  />
                </div>
                <div>
                  <label className={styles.label}>E-posta *</label>
                  <input
                    type="email"
                    required
                    className={styles.input}
                    value={user.email}
                    onChange={(e) => setUser({ ...user, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className={styles.label}>Telefon</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={user.telefon}
                    onChange={(e) =>
                      setUser({ ...user, telefon: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={saving}
                >
                  {saving ? "Kaydediliyor..." : "Bilgileri Kaydet"}
                </button>
              </div>
            </form>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Güvenlik ve Şifre</h2>
            </div>

            <form onSubmit={handlePasswordSubmit} className={styles.modalBody}>
              <div>
                <label className={styles.label}>Mevcut Şifre *</label>
                <input
                  type="password"
                  required
                  className={styles.input}
                  value={passwordForm.mevcutSifre}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      mevcutSifre: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className={styles.label}>Yeni Şifre *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className={styles.input}
                  value={passwordForm.yeniSifre}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      yeniSifre: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className={styles.label}>Yeni Şifre (Tekrar) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className={styles.input}
                  value={passwordForm.yeniSifreTekrar}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      yeniSifreTekrar: e.target.value,
                    })
                  }
                />
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={passwordSaving}
                >
                  {passwordSaving ? "Güncelleniyor..." : "Şifreyi Güncelle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;