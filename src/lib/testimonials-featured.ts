/**
 * PERF-10 (v1.35.0): Slice ringan testimonials-data untuk bundle client
 * beranda. File ini DIGENERATE oleh scripts/gen-testimonials-slice.mts dari
 * sumber kebenaran src/lib/testimonials-data.ts — jangan edit manual.
 *
 * Sebelumnya: komponen <Testimonials> (client) mengimpor getFeaturedTestimonials()
 * -> SELURUH 77 testimoni (±87KB sumber / ±25KB gzip) ikut ke chunk beranda,
 * padahal hanya 6 yang dirender. Kini hanya 6 objek + agregat yang dikirim.
 */
import type { Testimonial } from "./testimonials-data";

export const FEATURED_TESTIMONIALS: Testimonial[] = [
  {
    "id": "t-pmi-malaysia-sabah-tarakan",
    "name": "Jumainah",
    "role": "Pekerja Migran",
    "company": "Penempatan Malaysia — Sektor Perkebunan",
    "city": "Nunukan",
    "province": "Kalimantan Utara",
    "rating": 5,
    "date": "2025-10-23",
    "category": "kerja-luar-negeri-pmi",
    "service": "Legalization PMI Malaysia",
    "content": "Saya sudah 5 tahun di Sabah lewat jalur tak resmi — hidup meringkuk takut razia, gaji di bawah standar. Tim PusatPerizinan membantu legalisasi status kerja saya lewat program penormalan: paspor baru, visa kerja resmi, kontrak sesuai hukum Malaysia. Sekarang saya bisa pulang kampung dengan tenang. Ini jasa yang menyelamatkan nyawa, bukan cuma mengurus dokumen.",
    "verified": true,
    "helpful": 94
  },
  {
    "id": "t-pmi-jepang-kaigo-lombok",
    "name": "Siti Aminah",
    "role": "Pekerja Migran (Kaigo)",
    "company": "Penempatan Jepang — Specified Skilled Worker",
    "city": "Mataram",
    "province": "NTB",
    "rating": 5,
    "date": "2026-09-18",
    "category": "kerja-luar-negeri-pmi",
    "service": "Penempatan Kaigo Jepang (SSW)",
    "content": "Alhamdulillah sekarang saya sudah 8 bulan di Nagoya sebagai kaigo. Sebelumnya saya sudah korban calo sekali — bayar 35 juta, 2 tahun nganggur. Lewat PusatPerizinan prosesnya beda total: kontrak resmi dibacakan pelan-pelan, biaya jelas di depan, pembekalan bahasa Jepang di LPK mitra mereka, dan dari sampe Haneda sampai rumah kontrak ada pendamping. Gaji masuk tepat tiap bulan, saya bisa kirim untuk rumah orang tua.",
    "verified": true,
    "helpful": 89
  },
  {
    "id": "t-pmi-korea-eps-banyumas",
    "name": "Ahmad Fauzan",
    "role": "Pekerja Migran (EPS)",
    "company": "Penempatan Korea Selatan — EPS Manufacturing",
    "city": "Purwokerto",
    "province": "Jawa Tengah",
    "rating": 5,
    "date": "2026-08-18",
    "category": "kerja-luar-negeri-pmi",
    "service": "Pendampingan EPS Korea",
    "content": "Lewat jalur EPS Korea resmi. Yang bikin saya yakin: mereka bilang terus terang bahwa biaya utama yang saya keluarkan hanya kursus bahasa + TOPIK, sisa itu skema pemerintah. Nggak ada janji 'pasti berangkat bulan ini' kayak calo. Sekarang saya di Paju, gaji sekitar 2,3 juta Won, istirahat sesuai kontrak. Buat yang mau Korea, jangan tergiur yang instan — ikuti prosesnya yang benar.",
    "verified": true,
    "helpful": 76
  },
  {
    "id": "t-pmi-pptkis-bima",
    "name": "H. Abdul Malik",
    "role": "Kepala Desa",
    "company": "Desa Pajo Tonggolasi",
    "city": "Bima",
    "province": "NTB",
    "rating": 5,
    "date": "2026-07-04",
    "category": "kerja-luar-negeri-pmi",
    "service": "Kemitraan Desa PPTKIS",
    "content": "Sebagai kepala desa, saya sering lihat warga jadi korban calo PMI. Kami jalin kemitraan resmi dengan PPTKIS yang didampingi PusatPerizinan — sosialisasi masuk desa, calon PMI difilter dan dibekali, keluarga diajari prosesnya. 27 warga kami sudah berangkat legal ke Malaysia dan Taiwan, tidak ada satu pun bermasalah. Ini program yang harus direplikasi desa lain.",
    "verified": true,
    "helpful": 71
  },
  {
    "id": "t-pmi-jepang-ginou-kupang",
    "name": "Yohanis Kaha",
    "role": "Pekerja Migran (Ginou)",
    "company": "Penempatan Jepang — Manufaktur Pangan",
    "city": "Kupang",
    "province": "NTT",
    "rating": 5,
    "date": "2025-11-12",
    "category": "kerja-luar-negeri-pmi",
    "service": "Penempatan SSW Manufaktur",
    "content": "Dari Kupang sampai pabrik pangan di Saitama. Sebelumnya saya nyari kerja 3 tahun setelah SMK. Lewat jalur resmi ini saya belajar bahasa Jepang gratis di LPK mitra (beasiswa dari perusahaan tujuan), lalu SSW level 1. Gaji kirim ke orang tua tiap bulan, sudah bisa bangun rumah tahap pertama. Jangan cuma impian — siapkan diri dan ikuti jalur yang benar.",
    "verified": true,
    "helpful": 67
  },
  {
    "id": "t-pmi-taiwan-art-sukabumi",
    "name": "Nurul Hasanah",
    "role": "Pekerja Migran (ART)",
    "company": "Penempatan Taiwan — Pemeliharaan Rumah Tangga",
    "city": "Sukabumi",
    "province": "Jawa Barat",
    "rating": 5,
    "date": "2026-07-16",
    "category": "kerja-luar-negeri-pmi",
    "service": "Penempatan ART Taiwan",
    "content": "Ibu saya yang dulunya PMI Hongkong yang mencarikan saya jalan legal ini. Kontrak 3 tahun, asuransi aktif dari hari pertama, dan BNP2MI-nya tahu saya di mana. Mama sudah dihubungi langsung tim dari Jakarta waktu verifikasi. Sekarang bulan ke-14, gaji 23 ribu NT dollar, majikan baik. Terima kasih untuk pendampingan sampai saya benar-benar berangkat.",
    "verified": true,
    "helpful": 64
  }
];

/** Agregat rating seluruh testimoni (dihitung saat generate). */
export const RATING_STATS = {"average":4.9,"total":76,"breakdown":{"1":0,"2":0,"3":0,"4":7,"5":69},"helpfulTotal":2903,"verifiedCount":76} as const;
