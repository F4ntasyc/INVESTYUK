// Uji beban /peluang?q=... memakai campuran 30 kueri (bab 6 PMP).
//   docker run --rm -v "<repo>/tests/ai-eval:/uji:ro" -e VU=100 -e DURASI=2m \
//     -e BASE_URL=http://host.docker.internal:3100 grafana/k6 run /uji/k6-peluang.js
// Pemanasan 20 detik (tidak dihitung), lalu DURASI dengan VU pengguna tetap, jeda acak 1-3 detik
// (ubah dengan JEDA_MIN dan JEDA_MAKS).
import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";

const kueri = new SharedArray("kueri", () => {
  const d = JSON.parse(open("./kueri.json"));
  return Array.isArray(d) ? d : d.kueri;
});
const VU = Number(__ENV.VU || 1);
const JEDA_MIN = Number(__ENV.JEDA_MIN || 1);
const JEDA_MAKS = Number(__ENV.JEDA_MAKS || 3);
const BASE = __ENV.BASE_URL || "http://host.docker.internal:3100";

export const options = {
  scenarios: {
    pemanasan: { executor: "constant-vus", vus: Math.min(VU, 10), duration: "20s", gracefulStop: "10s", exec: "cari" },
    ukur: { executor: "constant-vus", vus: VU, duration: __ENV.DURASI || "2m", startTime: "32s", gracefulStop: "30s", exec: "cari" },
  },
  thresholds: {
    "http_req_duration{scenario:ukur}": ["p(95)<=2000"],
    "http_req_failed{scenario:ukur}": ["rate<0.01"],
    "checks{scenario:ukur}": ["rate>0.99"],
    "http_reqs{scenario:ukur}": ["count>0"],
  },
  summaryTrendStats: ["min", "avg", "med", "p(90)", "p(95)", "p(99)", "max"],
};

export function cari() {
  const k = kueri[Math.floor(Math.random() * kueri.length)];
  const awalan = k.locale === "en" || k.bahasa === "en" ? "/en" : "";
  const r = http.get(`${BASE}${awalan}/peluang?q=${encodeURIComponent(k.kueri || k.q)}`, {
    tags: { name: "peluang" },
    timeout: "30s",
  });
  check(r, { "200 dan ada <h1>": (x) => x.status === 200 && String(x.body).includes("<h1") });
  sleep(JEDA_MIN + Math.random() * (JEDA_MAKS - JEDA_MIN));
}
