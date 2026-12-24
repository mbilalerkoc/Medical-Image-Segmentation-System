import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboard } from "../../../services/dashboardService";
import {
  Page,
  Stats,
  Card,
  Donut,
  Bars,
  List,
  countBy,
  label,
  date,
  s,
} from "../../../components/dashboard/Shared";

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboard()
      .then((r) =>
        r.basarili ? setData(r) : setError(r.mesaj || "Bilgiler alınamadı."),
      )
      .catch((e) => setError(e.response?.data?.mesaj || "Bilgiler alınamadı."));
  }, []);

  const st = data?.istatistikler || {};
  const analyses = data?.son_analizler || [];

  return (
    <Page
      title="Doktor paneli"
      loading={!data && !error}
      error={error}
      actions={
        <button className={s.primary} onClick={() => navigate("/analyze")}>
          + Yeni analiz
        </button>
      }
    >
      {data && (
        <>
          <Stats
            items={[
              ["Toplam hasta", st.toplam_hasta, () => navigate("/patients")],
              ["Toplam analiz", st.toplam_analiz],
              [
                "Bugünkü randevu",
                st.bugunku_randevu,
                () => navigate("/appointments"),
              ],
              [
                "Yaklaşan randevu",
                st.yaklasan_randevu,
                () => navigate("/appointments"),
              ],
            ]}
          />
          <div className={s.grid}>
            <Card title="Analiz durumu">
              <Donut
                data={[
                  { ad: "Tamamlanan", sayi: st.tamamlanan_analiz },
                  { ad: "Bekleyen", sayi: st.bekleyen_analiz },
                ]}
              />
            </Card>
            <Card title="Son analizlerde organlar">
              <Bars data={countBy(analyses, "organ")} />
            </Card>
            <Card title="Bugünkü randevular">
              <List
                empty="Bugün randevu yok"
                items={(data.bugunku_randevular || []).map((r) => ({
                  id: r.id,
                  status: r.durum,
                  onClick: () => navigate(`/patients/${r.hasta_id}`),
                  title: `${date(r.tarih_saat, { hour: "2-digit", minute: "2-digit" })}  ${r.hasta_adi}`,
                  detail: `${r.randevu_nedeni || "Genel muayene"}, ${r.sure_dakika} dk, TC: ${r.tc_kimlik}`,
                }))}
              />
            </Card>
            <Card title="Son analizler">
              <List
                empty="Henüz analiz yok"
                items={analyses.map((x) => ({
                  id: x.id,
                  status: x.durum,
                  onClick: () => navigate(`/analyses/${x.id}`),
                  title: `${x.analiz_adi} (#${x.id})`,
                  detail: `${x.hasta_adi}, TC: ${x.tc_kimlik}, ${label(x.organ)}, ${label(x.model)}, ${date(x.tarih)}`,
                }))}
              />
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}
