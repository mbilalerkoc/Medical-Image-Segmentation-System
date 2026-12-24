import React, { useCallback, useEffect, useState } from "react";
import { getMyDashboard } from "../../../services/patientService";
import { Page, Stats, Card, Donut, Bars, List, countBy, label, date, s } from "../../../components/dashboard/Shared";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const r = await getMyDashboard();
      if (r.basarili) setData(r);
      else setError(r.mesaj || "Bilgiler alınamadı.");
    } catch (e) {
      setError(e.response?.data?.mesaj || "Bilgiler alınamadı.");
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const st = data?.istatistikler || {};
  const analyses = data?.son_analizler || [];
  const name = [data?.hasta?.ad, data?.hasta?.soyad].filter(Boolean).join(" ");

  return (
    <Page title={`Hoş geldiniz${name ? `, ${name}` : ""}`} loading={!data && !error} error={error} onRetry={load}>
      {data && <>
        <Stats items={[["Toplam analiz", st.toplam_analiz], ["Yaklaşan randevu", st.yaklasan_randevu], ["Raporlarım", st.toplam_rapor]]} />
        <div className={s.grid}>
          <Card title="Son analizlerin durumu"><Donut data={countBy(analyses, "durum")} /></Card>
          <Card title="Son analizlerde organlar"><Bars data={countBy(analyses, "organ")} /></Card>
          <Card title="Son analizler">
            <List empty="Henüz analiziniz yok" items={analyses.map((x) => ({
              id: x.id, status: x.durum,
              title: x.analiz_adi || `Analiz #${x.id}`,
              detail: `${label(x.organ)}, ${label(x.model)}`,
            }))} />
          </Card>
          <Card title="Yaklaşan randevular">
            <List empty="Yaklaşan randevunuz yok" items={(data.yaklasan_randevular || []).map((r) => ({
              id: r.id, status: r.durum,
              title: r.randevu_nedeni || "Kontrol randevusu",
              detail: `${date(r.tarih_saat, { dateStyle: "long", timeStyle: "short" })}, ${r.sure_dakika} dakika`,
            }))} />
          </Card>
        </div>
      </>}
    </Page>
  );
}