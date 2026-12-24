import React from "react";
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import DashboardLayout from "../../layouts/DashboardLayout";
import s from "./Shared.module.css";

export { s };
export const COLORS = ["#0e7490", "#f59e0b", "#10b981", "#6366f1", "#ef4444"];
const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const LABELS = { bekliyor: "Bekliyor", onaylandi: "Onaylandı", tamamlandi: "Tamamlandı", iptal_edildi: "İptal Edildi", gelmedi: "Gelmedi", beyin: "Beyin", bobrek: "Böbrek", unet: "U-Net", unet_plus: "U-Net++" };
export const label = (v) => LABELS[v] || v || "-";
export const num = (v) => Number(v || 0).toLocaleString("tr-TR");
// "YYYY-MM-DD" yerel tarih sayılır (saat dilimi kaymasın)
export const date = (v, opts = { day: "2-digit", month: "short" }) =>
  v ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00` : v).toLocaleString("tr-TR", opts) : "-";
export const countBy = (list, key) =>
  Object.entries(list.reduce((a, i) => ({ ...a, [label(i[key])]: (a[label(i[key])] || 0) + 1 }), {}))
    .map(([ad, sayi]) => ({ ad, sayi }));

export const Page = ({ title, subtitle, actions, loading, error, onRetry, children }) => (
  <DashboardLayout title="Dashboard">
    <div className={s.page}>
      <header className={s.header}>
        <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
        <div className={s.row}>{actions}</div>
      </header>
      {error && <div className={s.error} role="alert">{error} {onRetry && <button onClick={onRetry}>Tekrar dene</button>}</div>}
      {loading ? <div className={s.empty}>Yükleniyor…</div> : children}
    </div>
  </DashboardLayout>
);

// items: [başlık, değer, tıklama?, not?]
export const Stats = ({ items }) => (
  <div className={s.stats}>
    {items.map(([title, value, onClick, note], i) => {
      const Tag = onClick ? "button" : "div";
      return (
        <Tag key={title} className={s.stat} onClick={onClick} style={{ "--c": COLORS[i % 5] }}>
          <span>{title}</span><strong>{num(value)}</strong>{note && <small>{note}</small>}
        </Tag>
      );
    })}
  </div>
);

export const Card = ({ title, wide, children }) => (
  <section className={`${s.card} ${wide ? s.wide : ""}`}><h2>{title}</h2>{children}</section>
);

const Empty = () => <div className={s.empty}>Henüz veri yok</div>;

export const Donut = ({ data = [] }) => {
  const total = data.reduce((t, d) => t + Number(d.sayi || 0), 0);
  if (!total) return <Empty />;
  const rows = data.map((d) => ({ ad: label(d.ad), sayi: Number(d.sayi || 0) }));
  return (
    <>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie data={rows} dataKey="sayi" nameKey="ad" innerRadius={65} outerRadius={95} paddingAngle={3} isAnimationActive={animate} animationDuration={1000}>
            {rows.map((r, i) => <Cell key={r.ad} fill={COLORS[i % 5]} />)}
          </Pie>
          <text x="50%" y="44%" textAnchor="middle" dominantBaseline="middle" className={s.total}>{num(total)}</text>
          <Tooltip formatter={(v) => `${num(v)} (%${Math.round((v / total) * 100)})`} />
          <Legend iconType="circle" />
        </PieChart>
      </ResponsiveContainer>
    </>
  );
};

// series: [veriAnahtarı, ad, renk]
export const Bars = ({ data = [], x = "ad", series = [["sayi", "Adet", COLORS[0]]], format }) =>
  !data.length ? <Empty /> : (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey={x} tickFormatter={format} tickLine={false} fontSize={12} />
        <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={32} fontSize={12} />
        <Tooltip labelFormatter={format} cursor={{ fillOpacity: 0.08 }} />
        {series.length > 1 && <Legend iconType="circle" />}
        {series.map(([key, name, color]) => (
          <Bar key={key} dataKey={key} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={animate} animationDuration={1000} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );

export const List = ({ items, empty }) =>
  !items.length ? <div className={s.empty}>{empty}</div> : (
    <ul className={s.list}>
      {items.map(({ id, title, detail, status, onClick }) => (
        <li key={id}>
          <button disabled={!onClick} onClick={onClick}><strong>{title}</strong><small>{detail}</small></button>
          <span className={`${s.badge} ${s[status] || ""}`}>{label(status)}</span>
        </li>
      ))}
    </ul>
  );