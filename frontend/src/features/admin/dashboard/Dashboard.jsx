import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminClinics, getAdminStats } from "../../../services/adminService";
import useToast from "../../../hooks/useToast";
import {
  Page,
  Stats,
  Card,
  Donut,
  Bars,
  COLORS,
  date,
  s,
} from "../../../components/dashboard/Shared";

const EMPTY = { klinik_id: "", baslangic_tarihi: "", bitis_tarihi: "" };
const iso = (d) => d.toLocaleDateString("sv-SE"); // yerel YYYY-MM-DD
const range = (days) => {
  const end = new Date();
  const start = new Date();
  if (days === "month") start.setDate(1);
  else start.setDate(end.getDate() - days + 1);
  return { baslangic_tarihi: iso(start), bitis_tarihi: iso(end) };
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const toastRef = useRef(toast); // load her çizimde yeniden oluşmasın
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);
  const [clinics, setClinics] = useState([]);
  const [filters, setFilters] = useState(EMPTY);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0); // değişince grafikler yeniden canlanır

  useEffect(() => {
    getAdminClinics({ durum: "aktif" })
      .then((r) => r.basarili && setClinics(r.klinikler || []))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminStats(
        Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      );
      if (!res.basarili) throw new Error(res.mesaj);
      setStats(res);
      setVersion((v) => v + 1);
    } catch (e) {
      const message =
        e.response?.data?.mesaj || e.message || "Veriler alınamadı.";
      setError(message);
      toastRef.current?.error(message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const o = stats?.ozet || {};
  const a = stats?.arsiv_ozet || {};
  const g = stats?.grafikler || {};
  const go = (path) => () => navigate(`/admin/${path}`);
  const archived = (n) => (n > 0 ? `${n} arşiv` : null);
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <Page
      title="Yönetici paneli"
      subtitle="Klinik, analiz ve güvenlik özeti"
      loading={loading && !stats}
      error={error}
      onRetry={load}
      actions={
        <>
          <button onClick={load} disabled={loading}>
            {loading ? "Yenileniyor…" : "Yenile"}
          </button>
          <button className={s.primary} onClick={go("security")}>
            Oturum ve loglar
          </button>
        </>
      }
    >
      <div className={s.filters}>
        {[
          ["Son 7 gün", 7],
          ["Son 30 gün", 30],
          ["Bu ay", "month"],
        ].map(([text, days]) => (
          <button
            key={text}
            onClick={() => set(range(days))}
            className={
              filters.baslangic_tarihi === range(days).baslangic_tarihi &&
              filters.bitis_tarihi === range(days).bitis_tarihi
                ? s.primary
                : ""
            }
          >
            {text}
          </button>
        ))}
        <select
          aria-label="Klinik"
          value={filters.klinik_id}
          onChange={(e) => set({ klinik_id: e.target.value })}
        >
          <option value="">Tüm klinikler</option>
          {clinics.map((c) => (
            <option key={c.id} value={c.id}>
              {c.ad}
            </option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Başlangıç tarihi"
          max={filters.bitis_tarihi}
          value={filters.baslangic_tarihi}
          onChange={(e) => set({ baslangic_tarihi: e.target.value })}
        />
        <input
          type="date"
          aria-label="Bitiş tarihi"
          min={filters.baslangic_tarihi}
          value={filters.bitis_tarihi}
          onChange={(e) => set({ bitis_tarihi: e.target.value })}
        />
        <button onClick={() => setFilters(EMPTY)}>Sıfırla</button>
      </div>

      {stats && (
        <>
          <Stats
            items={[
              [
                "Aktif klinik",
                o.aktif_klinik,
                go("clinics"),
                archived(a.arsiv_klinik),
              ],
              [
                "Aktif doktor",
                o.aktif_doktor,
                go("doctors"),
                archived(a.arsiv_doktor),
              ],
              [
                "Aktif hasta",
                o.aktif_hasta,
                go("patients"),
                archived(a.arsiv_hasta),
              ],
              ["Toplam analiz", o.toplam_analiz, go("analyses")],
              ["Toplam randevu", o.toplam_randevu, go("appointments")],
              ["Aktif oturum", o.aktif_oturum, go("security")],
            ]}
          />
          <div className={s.grid} key={version}>
            <Card title="Günlük analiz sayısı" wide>
              <Bars
                data={g.zaman_icinde_analiz}
                x="tarih"
                format={date}
                series={[["analiz_sayisi", "Analiz", COLORS[0]]]}
              />
            </Card>
            <Card title="Organ dağılımı">
              <Donut data={g.organ_dagilimi} />
            </Card>
            <Card title="Model kullanımı">
              <Donut data={g.model_kullanimi} />
            </Card>
            <Card title="Randevu durumları">
              <Donut data={g.randevu_durumlari} />
            </Card>
            <Card title="Klinik karşılaştırması">
              <Bars
                data={g.klinik_kirilimi}
                x="klinik_adi"
                series={[
                  ["doktor_sayisi", "Doktor", COLORS[3]],
                  ["hasta_sayisi", "Hasta", COLORS[2]],
                  ["analiz_sayisi", "Analiz", COLORS[0]],
                ]}
              />
            </Card>
            <Card title="Günlük giriş denemeleri" wide>
              <Bars
                data={g.gunluk_girisler}
                x="tarih"
                format={date}
                series={[
                  ["basarili_giris", "Başarılı", COLORS[2]],
                  ["basarisiz_giris", "Başarısız", COLORS[4]],
                ]}
              />
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}
