"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Link } from "@/i18n/navigation";

export type MapMarkerItem = {
  id: number;
  slug: string;
  title: string;
  lat: number;
  lng: number;
  sector?: string;
  value?: string;
};

// Custom SVG divIcon agar tidak bergantung aset PNG default Leaflet di bundler Next.js.
const pinIcon = L.divIcon({
  className: "investyuk-map-pin",
  html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="#2563EB"/>
    <circle cx="14" cy="14" r="6" fill="#FFFFFF"/>
  </svg>`,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
  popupAnchor: [0, -32],
});

function FitBounds({ markers }: { markers: MapMarkerItem[] }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length <= 1) return;
    const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }, [map, markers]);
  return null;
}

export default function OpportunityMapInner({
  markers,
  height = "26rem",
  singleMarker = false,
  viewDetailLabel,
}: {
  markers: MapMarkerItem[];
  height?: string;
  singleMarker?: boolean;
  viewDetailLabel: string;
}) {
  const center: [number, number] = markers[0]
    ? [markers[0].lat, markers[0].lng]
    : [-7.38, 107.79];

  return (
    <MapContainer
      center={center}
      zoom={singleMarker ? 12 : 10}
      scrollWheelZoom={!singleMarker}
      style={{ height, width: "100%" }}
      className="z-0 rounded-card"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {!singleMarker ? <FitBounds markers={markers} /> : null}
      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]} icon={pinIcon}>
          <Popup>
            <div className="space-y-1 text-sm">
              {m.sector ? (
                <p className="text-xs font-semibold text-[#1d4ed8]">{m.sector}</p>
              ) : null}
              <p className="font-bold text-[#0b2545]">{m.title}</p>
              {m.value ? <p className="text-xs text-[#475569]">{m.value}</p> : null}
              {!singleMarker ? (
                <Link
                  href={`/peluang/${m.slug}`}
                  className="inline-block pt-1 text-xs font-semibold text-[#2563eb] underline"
                >
                  {viewDetailLabel}
                </Link>
              ) : null}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
