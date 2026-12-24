BEGIN;

-- 1. Klinikler de arşivlenebilsin
ALTER TABLE clinics ADD COLUMN IF NOT EXISTS arsiv_tarihi TIMESTAMP NULL;

-- 1.1. Analiz tablosunda yanlışlıkla users.id ile kaydedilmiş satır varsa doctors.id'ye hizala
UPDATE analyses a
SET doktor_id = d.id
FROM doctors d
WHERE a.doktor_id = d.user_id
  AND NOT EXISTS (SELECT 1 FROM doctors d2 WHERE d2.id = a.doktor_id);

-- 2. Silme kuralları: kurum kayıtları bağlı veri varken silinemesin
ALTER TABLE analyses
  DROP CONSTRAINT IF EXISTS analyses_klinik_id_fkey,
  DROP CONSTRAINT IF EXISTS analyses_doktor_id_fkey,
  ADD CONSTRAINT analyses_klinik_id_fkey FOREIGN KEY (klinik_id) REFERENCES clinics(id) ON DELETE RESTRICT,
  ADD CONSTRAINT analyses_doktor_id_fkey FOREIGN KEY (doktor_id) REFERENCES doctors(id) ON DELETE RESTRICT;

ALTER TABLE appointments
  DROP CONSTRAINT IF EXISTS appointments_klinik_id_fkey,
  DROP CONSTRAINT IF EXISTS appointments_doktor_id_fkey,
  ADD CONSTRAINT appointments_klinik_id_fkey FOREIGN KEY (klinik_id) REFERENCES clinics(id) ON DELETE RESTRICT,
  ADD CONSTRAINT appointments_doktor_id_fkey FOREIGN KEY (doktor_id) REFERENCES doctors(id) ON DELETE RESTRICT;

ALTER TABLE patients
  DROP CONSTRAINT IF EXISTS patients_doktor_id_fkey,
  DROP CONSTRAINT IF EXISTS patients_user_id_fkey,
  ADD CONSTRAINT patients_doktor_id_fkey FOREIGN KEY (doktor_id) REFERENCES doctors(id) ON DELETE RESTRICT,
  ADD CONSTRAINT patients_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE doctors
  DROP CONSTRAINT IF EXISTS doctors_klinik_id_fkey,
  DROP CONSTRAINT IF EXISTS doctors_user_id_fkey,
  ADD CONSTRAINT doctors_klinik_id_fkey FOREIGN KEY (klinik_id) REFERENCES clinics(id) ON DELETE RESTRICT,
  ADD CONSTRAINT doctors_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE doctor_notes
  DROP CONSTRAINT IF EXISTS doctor_notes_doktor_id_fkey,
  ADD CONSTRAINT doctor_notes_doktor_id_fkey FOREIGN KEY (doktor_id) REFERENCES doctors(id) ON DELETE RESTRICT;

-- Hastaya ait raporlar hasta silinince birlikte gitsin
ALTER TABLE reports
  DROP CONSTRAINT IF EXISTS reports_analiz_id_fkey,
  DROP CONSTRAINT IF EXISTS reports_hasta_id_fkey,
  ADD CONSTRAINT reports_analiz_id_fkey FOREIGN KEY (analiz_id) REFERENCES analyses(id) ON DELETE CASCADE,
  ADD CONSTRAINT reports_hasta_id_fkey FOREIGN KEY (hasta_id) REFERENCES patients(id) ON DELETE CASCADE;

-- 3. Oturumlar
CREATE TABLE IF NOT EXISTS sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    ip VARCHAR(64),
    user_agent TEXT,
    giris_tarihi TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    son_islem_tarihi TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    bitis_tarihi TIMESTAMPTZ NOT NULL,
    kapanis_tarihi TIMESTAMPTZ NULL,
    kapanis_nedeni VARCHAR(20) NULL
        CHECK (kapanis_nedeni IN ('cikis', 'admin', 'arsiv', 'suresi_doldu'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

-- 4. Denetim kaydı
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    kullanici_id INTEGER NULL REFERENCES users(id) ON DELETE RESTRICT,
    rol VARCHAR(20),
    islem VARCHAR(50) NOT NULL,
    hedef_tablo VARCHAR(50),
    hedef_id INTEGER,
    detay JSONB,
    ip VARCHAR(64),
    basarili BOOLEAN NOT NULL DEFAULT true,
    tarih TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_tarih ON audit_logs (tarih DESC);
CREATE INDEX IF NOT EXISTS idx_audit_kullanici ON audit_logs (kullanici_id);
CREATE INDEX IF NOT EXISTS idx_audit_hedef ON audit_logs (hedef_tablo, hedef_id);

-- 5. Denetim kaydı değiştirilemez ve silinemez
CREATE OR REPLACE FUNCTION audit_logs_korumasi() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs kayitlari degistirilemez veya silinemez';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_korumasi ON audit_logs;
CREATE TRIGGER trg_audit_logs_korumasi
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION audit_logs_korumasi();

ALTER TABLE doctors DROP CONSTRAINT IF EXISTS doctors_uzmanlik_check;

COMMIT;