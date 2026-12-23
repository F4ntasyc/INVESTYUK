// Struktur menu utama (PRD 4.1). Label sudah diterjemahkan di server,
// lalu dikirim ke komponen client sebagai props.

export type NavLink = {
  key: string;
  href: string;
  label: string;
  /** Label di menu HP bila berbeda dari navbar. */
  labelPanjang?: string;
  /** Penjelasan singkat di panel menu. */
  keterangan?: string;
  query?: Record<string, string>;
};
export type NavGroup = { key: string; label: string; children: NavLink[] };
export type NavItem = NavLink | NavGroup;

export const isGroup = (item: NavItem): item is NavGroup => "children" in item;

type Translate = (key: string) => string;

/** Tujuan untuk <Link>, termasuk query bila ada. */
export const tujuan = (item: NavLink) =>
  item.query ? { pathname: item.href, query: item.query } : item.href;

export function buildNav(t: Translate): NavItem[] {
  return [
    { key: "home", href: "/", label: t("home") },
    {
      key: "potensi",
      label: t("potensi"),
      children: [
        {
          key: "potensiProfil",
          href: "/potensi",
          label: t("potensiProfil"),
          keterangan: t("potensiProfilKet"),
        },
        { key: "sektor", href: "/sektor", label: t("sektor"), keterangan: t("sektorKet") },
        {
          key: "lokasi",
          href: "/peluang",
          query: { tampilan: "peta" },
          label: t("lokasi"),
          keterangan: t("lokasiKet"),
        },
      ],
    },
    {
      key: "peluang",
      href: "/peluang",
      label: t("peluang"),
      labelPanjang: t("peluangPanjang"),
    },
    {
      key: "panduan",
      label: t("panduan"),
      children: [
        {
          key: "prosedur",
          href: "/prosedur",
          label: t("prosedur"),
          keterangan: t("prosedurKet"),
        },
        { key: "edukasi", href: "/edukasi", label: t("edukasi"), keterangan: t("edukasiKet") },
        { key: "faq", href: "/faq", label: t("faq"), keterangan: t("faqKet") },
      ],
    },
    {
      key: "tentang",
      href: "/tentang",
      label: t("tentang"),
      labelPanjang: t("tentangPanjang"),
    },
  ];
}

/** Aktif bila path sama, atau berada di bawahnya (kecuali Beranda). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Anak menu aktif. Lokasi dan proyek berbagi /peluang, jadi tidak pernah ditandai. */
export function isActiveChild(pathname: string, child: NavLink): boolean {
  return child.key !== "lokasi" && isActivePath(pathname, child.href);
}

/** Grup aktif hanya untuk halaman khas grup itu (Lokasi & Proyek berbagi /peluang). */
export function isActiveGroup(pathname: string, group: NavGroup): boolean {
  return group.children.some((c) => isActiveChild(pathname, c));
}
