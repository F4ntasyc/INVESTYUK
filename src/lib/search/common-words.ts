// Kata umum bahasa Indonesia yang TIDAK boleh dikoreksi typo (PRD 5.2 FR-AI-02).
// Kata nyata seperti "tampak", "pasir", atau "harga" berjarak satu huruf dari kata di
// kosakata listing ("tambak", "pasar", "warga"), sehingga tanpa daftar ini akan ikut
// "dikoreksi". Hanya berisi kata >= 5 huruf, karena koreksi baru berlaku di panjang itu.
//
// JANGAN masukkan istilah domain (investasi, peluang, nama/sinonim sektor, nama
// kecamatan, dll.): typo istilah domain justru harus tetap terkoreksi. Tes
// tests/unit/search-common-words.test.ts menjaga aturan ini.

export const COMMON_WORDS: ReadonlySet<string> = new Set<string>([
  // Kata kerja umum
  "tampak", "terlihat", "melihat", "lihat", "bangun", "membangun", "dibangun", "datang",
  "pergi", "pulang", "masuk", "keluar", "tinggal", "bekerja", "kerja", "belajar", "bermain",
  "makan", "minum", "tidur", "duduk", "berdiri", "berjalan", "berlari", "membuka", "menutup",
  "memulai", "mulai", "selesai", "mencari", "menemukan", "memilih", "pilih", "membuat",
  "dibuat", "memakai", "pakai", "memberi", "diberi", "menerima", "terima", "mengirim",
  "kirim", "menulis", "tulis", "membaca", "bicara", "berbicara", "bertanya", "jawab",
  "menjawab", "tunggu", "menunggu", "bantu", "membantu", "ingat", "paham", "mengerti",
  "merasa", "pantau", "memantau", "menyewa", "disewa", "disewakan", "membeli", "dibeli",
  "pembeli", "menjual", "dijual", "penjual", "membayar", "bayar", "pinjam", "meminjam",
  "simpan", "menyimpan", "pindah", "kembali", "berhenti", "lanjut", "mencoba", "tampil",
  "muncul", "hilang", "jatuh", "turun", "terbang", "berenang", "kembang", "berkembang",
  "tumbuh", "hidup",
  // Kata sifat
  "dekat", "murah", "besar", "kecil", "bagus", "ramai", "sepinya", "mahal", "indah",
  "cantik", "bersih", "kotor", "nyaman", "tenang", "sejuk", "dingin", "hangat", "basah",
  "kering", "terang", "gelap", "tinggi", "rendah", "lebar", "sempit", "panjang", "pendek",
  "cepat", "lambat", "mudah", "sulit", "susah", "sehat", "sakit", "senang", "sedih", "marah",
  "takut", "berani", "pintar", "bodoh", "lemah", "ringan", "berat", "penuh", "kosong",
  "lengkap", "benar", "salah", "berbeda", "mirip", "khusus", "biasa", "penting", "utama",
  "terbaik", "terbesar", "terdekat", "termurah", "strategis", "populer", "modern", "ramah",
  "sopan", "segar", "manis", "pahit", "pedas", "lezat", "sunyi", "padat", "jarang", "sering",
  "selalu", "kadang",
  // Kata benda umum: tempat dan bangunan
  "tempat", "lokasi", "rumah", "gedung", "kantor", "sekolah", "kampus", "masjid", "gereja",
  "jalan", "jembatan", "taman", "lapangan", "kamar", "dapur", "toilet", "parkir", "alamat",
  "stasiun", "terminal", "halte", "bandara",
  // Kata benda umum: alam dan waktu
  "pasir", "sungai", "danau", "lautan", "pulau", "hutan", "langit", "hujan", "angin",
  "cuaca", "udara", "matahari", "bulan", "bintang", "malam", "siang", "minggu", "tahun",
  "waktu",
  // Kata benda umum: orang, benda, dan lain-lain
  "harga", "surga", "utang", "perahu", "motel", "report", "orang", "warga", "keluarga",
  "teman", "sahabat", "tetangga", "kendaraan", "mobil", "motor", "sepeda", "kereta", "kapal",
  "pesawat", "makanan", "minuman", "pakaian", "sepatu", "barang", "benda", "nomor",
  "telepon", "email", "pesan", "surat", "berita", "cerita", "gambar", "video", "musik",
  "warna", "bentuk", "ukuran", "jumlah", "bagian", "contoh", "masalah", "solusi", "jawaban",
  "pertanyaan", "informasi", "layanan", "bantuan", "keluhan", "saran", "ulasan", "jarak",
  "kilometer",
  // Kata tanya, penghubung, dan keterangan (>= 5 huruf)
  "kapan", "bagaimana", "mengapa", "kenapa", "dimana", "berapa", "siapa", "apakah", "karena",
  "tetapi", "namun", "walaupun", "meskipun", "supaya", "sehingga", "bahwa", "ketika",
  "setelah", "sebelum", "selama", "sambil", "tentang", "kepada", "terhadap", "sekitar",
  "bersama", "tanpa", "dalam", "depan", "belakang", "samping", "sekarang", "besok",
  "kemarin", "belum", "masih", "sangat", "semua", "setiap", "beberapa", "seluruh", "lainnya",
  "sendiri",
]);
