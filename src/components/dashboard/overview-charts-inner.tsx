"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type BarPoint = { name: string; count: number };
type TrendPoint = { label: string; count: number };

export default function OverviewChartsInner({
  inquiryBySector,
  oppBySector,
  trend,
  labels,
}: {
  inquiryBySector: BarPoint[];
  oppBySector: BarPoint[];
  trend: TrendPoint[];
  labels: {
    inquiryBySector: string;
    oppBySector: string;
    trend: string;
    empty: string;
  };
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-card border border-border bg-white p-5 shadow-card">
        <h2 className="mb-4 text-base font-bold text-navy">{labels.inquiryBySector}</h2>
        {inquiryBySector.every((d) => d.count === 0) ? (
          <p className="py-12 text-center text-sm text-text-2">{labels.empty}</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inquiryBySector} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} angle={-18} textAnchor="end" height={56} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-card border border-border bg-white p-5 shadow-card">
        <h2 className="mb-4 text-base font-bold text-navy">{labels.oppBySector}</h2>
        {oppBySector.length === 0 ? (
          <p className="py-12 text-center text-sm text-text-2">{labels.empty}</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={oppBySector} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} angle={-18} textAnchor="end" height={56} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0b2545" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-card border border-border bg-white p-5 shadow-card lg:col-span-2">
        <h2 className="mb-4 text-base font-bold text-navy">{labels.trend}</h2>
        {trend.every((d) => d.count === 0) ? (
          <p className="py-12 text-center text-sm text-text-2">{labels.empty}</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 20, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
