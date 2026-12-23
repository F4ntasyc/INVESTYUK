// Sinonim sektor untuk parser kueri (PRD 5.2 FR-AI-01).
//
// DRAFT AWAL: perlu ditinjau tim, butuh pengetahuan lokal (istilah daerah,
// komoditas unggulan, ejaan yang lazim dipakai investor).
//
// Catatan: kata "pantai" sengaja TIDAK dipetakan ke sektor mana pun karena
// ambigu dengan nama kecamatan (mis. "Pantai Karang Biru").
export const SECTOR_SYNONYMS: Record<string, string[]> = {
  pertanian: [
    "tani",
    "petani",
    "agro",
    "agribisnis",
    "perkebunan",
    "kebun",
    "sawah",
    "padi",
    "hortikultura",
    "peternakan",
    "ternak",
  ],
  perikanan: ["ikan", "tambak", "budidaya", "nelayan", "lele", "udang", "akuakultur", "fishery"],
  pariwisata: ["wisata", "wisatawan", "hotel", "resort", "penginapan", "homestay", "tourism"],
  industri: ["pabrik", "manufaktur", "pengolahan", "kawasan industri", "industry", "factory"],
  perdagangan: ["dagang", "pasar", "ritel", "toko", "grosir", "trade"],
  energi: ["listrik", "surya", "solar", "biogas", "energi terbarukan", "panas bumi", "energy"],
  "ekonomi-kreatif": [
    "kreatif",
    "kriya",
    "kerajinan",
    "kuliner",
    "fashion",
    "film",
    "game",
    "startup",
    "creative",
  ],
};
