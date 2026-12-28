"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { recommendK } from "@/lib/clustering/groups";
import { previewClusters, renameCluster, runClustering } from "@/lib/actions/clustering";

const button = "rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const field = "rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy";

export function ClusteringPanel() {
  const t = useTranslations("dashboard.ai");
  const [rows, setRows] = useState<Awaited<ReturnType<typeof previewClusters>>>([]);
  const [k, setK] = useState(4);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function submit(preview: boolean) {
    if (!preview && !window.confirm(t("confirm", { k }))) return;
    setMessage("");
    start(async () => {
      try {
        if (preview) {
          const results = await previewClusters();
          setRows(results);
          setK(recommendK(results) ?? results[0]?.k ?? 4);
          if (!results.length) setMessage(t("insufficient"));
        } else {
          await runClustering(k);
          setRows([]);
          setMessage(t("activated"));
        }
      } catch {
        setRows([]);
        setMessage(t("failed"));
      }
    });
  }

  return (
    <section className="space-y-4 rounded-card border border-border bg-white p-6 text-sm shadow-card">
      <h2 className="text-lg font-bold text-navy">{t("evaluate")}</h2>
      <div className="flex flex-wrap items-center gap-3">
        <button className={button} disabled={pending} onClick={() => submit(true)}>{t("preview")}</button>
        {rows.length > 0 && <>
          <label>K <select className={field} disabled={pending} value={k}
            onChange={e => setK(Number(e.target.value))}>
            {rows.map(r => <option key={r.k}>{r.k}</option>)}
          </select></label>
          <button className={button} disabled={pending} onClick={() => submit(false)}>{t("run")}</button>
        </>}
      </div>
      <p role="status">{pending ? t("busy") : message}</p>
      {rows.length > 0 && <>
        <p className="font-bold text-navy">{t("suggestion", { k: recommendK(rows) ?? "—" })}</p>
        <p className="text-text-2">{t("guide")}</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {(["inertia", "silhouette"] as const).map(metric => (
            <figure key={metric} className="min-w-0">
              <figcaption className="font-bold text-navy">{metric === "inertia" ? "Inertia · Elbow" : "Silhouette"}</figcaption>
              <ResponsiveContainer width="100%" height={175}>
                <LineChart data={rows}>
                  <XAxis dataKey="k" tickFormatter={n => "K=" + n} />
                  <YAxis width={50} tickFormatter={n => Number(n).toFixed(2)} domain={["auto", "auto"]} />
                  <Tooltip />
                  <Line dataKey={metric} stroke={metric === "inertia" ? "#2255bb" : "#08796b"} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </figure>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead><tr><th>K</th><th>Inertia</th><th>Silhouette</th><th>{t("members")}</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.k} className={r.k === k ? "bg-tint-blue-soft font-bold" : ""}>
              <td className="py-2">{r.k}</td><td>{r.inertia.toFixed(4)}</td>
              <td>{r.silhouette?.toFixed(4)}</td><td>{r.counts.join(" · ")}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </section>
  );
}

export function ClusterEditor({ cluster }: { cluster: { id: number; labelId: string; labelEn: string } }) {
  const t = useTranslations("dashboard.ai");
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <details className="mt-2">
      <summary className="cursor-pointer font-semibold text-blue">{t("edit")}</summary>
      <form className="mt-2 space-y-2" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        start(async () => {
          try {
            setMessage(await renameCluster(cluster.id, data) ? t("saved") : t("invalid"));
          } catch { setMessage(t("failed")); }
        });
      }}>
        {(["labelId", "labelEn"] as const).map(key => <label className="block" key={key}>
          {key === "labelId" ? "Indonesia" : "English"}
          <input className={field + " w-full"} required maxLength={80} name={key}
            defaultValue={cluster[key]} disabled={pending} onChange={() => setMessage("")} />
        </label>)}
        <button className={button} disabled={pending}>{t("save")}</button>
        <p role="status">{pending ? t("busy") : message}</p>
      </form>
    </details>
  );
}
