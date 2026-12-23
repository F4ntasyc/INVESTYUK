"use client";

import dynamic from "next/dynamic";

const DynamicCharts = dynamic(() => import("./overview-charts-inner"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="h-80 animate-pulse rounded-card bg-white" />
      <div className="h-80 animate-pulse rounded-card bg-white" />
    </div>
  ),
});

export function OverviewCharts(props: React.ComponentProps<typeof DynamicCharts>) {
  return <DynamicCharts {...props} />;
}
