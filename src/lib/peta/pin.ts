// Letak proyek, jalan, rute kapal, dan pelabuhan di peta fiktif Kabupaten ABC. Satuannya sama
// dengan PETA_VIEW_BOX (lihat kecamatan.ts). Alamat proyek ada di database, bukan di sini.
import { cariKecamatan } from "./kecamatan";

export type Titik = readonly [x: number, y: number];

/** Letak tetap proyek yang sudah dikenal, per slug peluang. */
export const PIN_TETAP: Readonly<Record<string, Titik>> = {
  "kedai-oleh-oleh-khas": [810, 254],
  "pusat-kreatif-kota-harapan": [750, 422],
  "rumah-produksi-batik-tulis": [726, 270],
  "pusat-belanja-dan-hotel-kota-harapan": [858, 334],
  "pasar-modern-kota-harapan": [830, 422],
  "kawasan-studio-film-dan-animasi": [698, 358],
  "pltmh-sungai-damar": [758, 210],
  "pengolahan-keripik-singkong": [602, 166],
  "pembangkit-listrik-panas-bumi": [774, 94],
  "penyulingan-minyak-atsiri": [666, 262],
  "pengembangan-agrowisata-hortikultura": [518, 330],
  "rumah-kaca-sayuran-hidroponik": [538, 178],
  "resor-butik-lembah-cempaka": [454, 238],
  "pabrik-pengolahan-susu": [550, 422],
  "studio-kriya-anyaman-bambu": [318, 362],
  "pabrik-pengolahan-hasil-pertanian-terpadu": [198, 238],
  "budidaya-lele-bioflok": [326, 214],
  "pabrik-tepung-mocaf": [146, 374],
  "plts-atap-untuk-umkm": [1034, 242],
  "plts-skala-utilitas-padang-seroja": [1046, 394],
  "pabrik-pakan-ikan": [926, 302],
  "kawasan-industri-terpadu": [962, 466],
  "pengolahan-ikan-asap": [1246, 246],
  "kawasan-industri-pengolahan-perikanan": [1486, 174],
  "tambak-udang-vaname-skala-kecil": [1326, 126],
  "cold-storage-hasil-perikanan": [1530, 314],
  "kawasan-wisata-terpadu-teluk-lazuardi": [1222, 374],
  "keramba-jaring-apung-nila": [1406, 362],
  "dermaga-wisata-bahari-teluk": [1450, 510],
  "glamping-tepi-pantai": [1198, 526],
  "pusat-snorkeling-dan-selam": [942, 610],
  "pembangunan-resort-pantai": [630, 590],
  "homestay-wisata-pantai": [846, 614],
  "sentra-pengolahan-rumput-laut": [530, 570],
  "kebun-buah-petik-sendiri": [830, 130],
  "rumah-sangrai-kopi-rakyat": [982, 190],
  "pabrik-pengolahan-kopi": [1102, 114],
};

export type Pelabuhan = {
  nama: string;
  titik: Titik;
  /** Kecamatan yang bisa mencapainya lewat jalan (satu pulau). */
  melayani: readonly string[];
};

export const PELABUHAN: readonly Pelabuhan[] = [
  { nama: "Pelabuhan Sari Mekar", titik: [394, 342], melayani: ["sari-mekar"] },
  {
    nama: "Pelabuhan Kota Harapan",
    titik: [790, 478],
    melayani: ["kota-harapan", "lembah-cempaka", "gunung-damar", "bukit-kenanga", "padang-seroja"],
  },
  { nama: "Dermaga Karang Biru", titik: [878, 538], melayani: ["pantai-karang-biru"] },
  { nama: "Pelabuhan Lazuardi", titik: [1154, 470], melayani: ["teluk-lazuardi"] },
  { nama: "Pelabuhan Muara Sentosa", titik: [1230, 274], melayani: ["muara-sentosa"] },
];

/** Null bila kecamatannya belum ada di data pelabuhan. */
export const pelabuhanTerdekat = (kecamatan: string): Pelabuhan | null =>
  PELABUHAN.find((p) => p.melayani.includes(kecamatan)) ?? null;

export const JALAN_UTAMA =
  "M532 251C538 245 552 226 570 214C588 202 620 188 638 182C656 176 673 178 680 177M680 177C688 178 718 178 730 182C742 186 721 198 750 202C779 206 879 204 905 205M905 205C909 209 922 226 930 230C938 234 935 216 954 230C973 244 1028 302 1043 317M794 206C792 229 784 322 782 345M259 283C271 293 308 332 330 342C352 352 383 342 394 342M782 345C782 365 781 444 782 466C783 488 789 476 790 478M740 597C755 594 807 592 830 582C853 572 870 545 878 538M1308 372C1296 378 1257 390 1234 406C1211 422 1183 459 1170 470C1157 481 1157 470 1154 470M1402 187C1387 187 1341 176 1314 186C1287 196 1252 235 1238 250C1224 265 1231 270 1230 274";
export const JALAN_KECIL =
  "M794 254C797 254 807 254 810 254M782 422C777 422 755 422 750 422M786 278C781 278 761 279 754 278C747 277 751 271 746 270C741 269 729 270 726 270M786 334C798 334 846 334 858 334M782 422C790 422 822 422 830 422M782 358C768 358 712 358 698 358M614 194C614 191 616 183 614 178C612 173 604 168 602 166M730 182C730 179 723 173 730 162C737 151 767 129 774 118C781 107 774 98 774 94M626 190C633 197 659 218 666 230C673 242 666 257 666 262M534 250C531 253 521 253 518 266C515 279 518 319 518 330M570 214C565 208 543 184 538 178M534 250C529 250 513 252 506 250C499 248 503 240 494 238C485 236 461 238 454 238M534 250C532 252 524 241 522 262C520 283 519 349 522 374C525 399 533 402 538 410C543 418 548 420 550 422M330 342C328 344 320 351 318 354C316 357 318 361 318 362M258 282C255 282 252 289 242 282C232 275 205 245 198 238M274 290C275 289 278 289 282 282C286 275 291 257 298 246C305 235 321 219 326 214M258 282C247 292 209 330 194 342C179 354 174 349 166 354C158 359 149 371 146 374M998 274C1004 269 1028 247 1034 242M1042 318C1042 330 1041 377 1042 390C1043 403 1045 393 1046 394M986 262C983 262 976 255 966 262C956 269 933 295 926 302M1042 318C1042 329 1043 373 1042 386C1041 399 1049 385 1038 398C1027 411 991 451 978 462C965 473 965 465 962 466M1402 186C1414 186 1460 188 1474 186C1488 184 1484 176 1486 174M1326 186C1326 176 1326 136 1326 126M1402 186C1403 187 1403 191 1410 194C1417 197 1430 197 1442 202C1454 207 1467 214 1482 226C1497 238 1522 259 1530 274C1538 289 1530 307 1530 314M1234 406C1232 403 1224 395 1222 390C1220 385 1222 377 1222 374M1310 374C1324 374 1378 376 1394 374C1410 372 1404 364 1406 362M1310 374C1312 374 1314 371 1322 374C1330 377 1340 375 1358 390C1376 405 1418 445 1430 462C1442 479 1427 482 1430 490C1433 498 1447 507 1450 510M1170 470C1173 473 1183 479 1186 486C1189 493 1184 507 1186 514C1188 521 1196 524 1198 526M874 542C874 545 867 549 874 558C881 567 904 591 914 598C924 605 929 600 934 602C939 604 941 609 942 610M742 598C737 597 729 591 710 590C691 589 643 590 630 590M830 582C831 585 831 597 834 602C837 607 844 612 846 614M742 598C737 597 723 597 714 594C705 591 694 584 686 582C678 580 673 584 666 582C659 580 665 572 642 570C619 568 549 570 530 570M830 206C830 193 830 143 830 130M954 230C959 225 977 209 982 202C987 195 982 192 982 190M970 246C970 244 965 241 970 234C975 227 996 210 1002 202C1008 194 993 201 1006 186C1019 171 1062 126 1078 114C1094 102 1098 114 1102 114";
export const RUTE_KAPAL: readonly string[] = [
  "M394 342C397 341 405 337 410 338C415 339 417 338 422 350C427 362 425 391 438 410C451 429 468 457 498 466C528 475 587 460 618 466C649 472 667 495 686 502C705 509 719 505 734 506C749 507 768 509 778 506C788 503 792 495 794 490C796 485 791 480 790 478",
  "M790 478C792 480 791 488 802 490C813 492 844 485 858 490C872 495 883 510 886 518C889 526 879 535 878 538",
  "M790 478C792 480 791 488 802 490C813 492 837 484 858 490C879 496 899 519 926 526C953 533 995 535 1022 530C1049 525 1071 505 1086 494C1101 483 1103 470 1114 466C1125 462 1147 469 1154 470",
  "M1154 470C1148 465 1123 457 1118 442C1113 427 1115 399 1122 382C1129 365 1149 349 1162 342C1175 335 1188 343 1198 338C1208 333 1217 325 1222 314C1227 303 1229 281 1230 274",
];

/** Jarak aman antarpin, supaya pin cadangan tidak menutupi pin lain. */
export const JARAK_PIN = 40;
const SUDUT_EMAS = 2.399963;

const jarak = (a: Titik, b: Titik) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Letak pin tiap peluang. Yang tidak ada di PIN_TETAP (misalnya dibuat lewat dashboard) memakai
 * titik tengah kecamatannya, digeser melingkar ke tempat kosong terdekat. Berikan SEMUA peluang
 * terbit dengan urutan tetap, supaya letaknya tidak berpindah saat hasil disaring.
 * Peluang di kecamatan yang belum ada di peta tidak mendapat pin.
 */
export function letakPin(
  daftar: readonly { slug: string; kecamatan: string }[],
): Map<string, Titik> {
  const letak = new Map<string, Titik>();
  for (const { slug } of daftar) {
    if (Object.hasOwn(PIN_TETAP, slug)) letak.set(slug, PIN_TETAP[slug]);
  }
  for (const { slug, kecamatan } of daftar) {
    const wilayah = cariKecamatan(kecamatan);
    if (letak.has(slug) || !wilayah) continue;
    const [x, y] = wilayah.tengah;
    const [x0, y0, x1, y1] = wilayah.kotak;
    let terbaik: Titik = wilayah.tengah;
    let ruang = -1;
    for (let i = 0; i < 80 && ruang < JARAK_PIN; i++) {
      const r = 13 * Math.sqrt(i);
      const calon: Titik = [
        Math.round(x + r * Math.cos(i * SUDUT_EMAS)),
        Math.round(y + r * Math.sin(i * SUDUT_EMAS)),
      ];
      if (calon[0] < x0 || calon[0] > x1 || calon[1] < y0 || calon[1] > y1) continue;
      const terdekat = Math.min(...[...letak.values()].map((p) => jarak(p, calon)), Infinity);
      if (terdekat > ruang) [terbaik, ruang] = [calon, terdekat];
    }
    letak.set(slug, terbaik);
  }
  return letak;
}
