// ============================================================
// PUSATPERIZINAN.WEB.ID — Definisi Register Master Operations
// Digenerate dari workbook "PusatPerizinan_Master_Operations"
// (19 register operasional) — Task 75, v1.0.0.
// Setiap baris register = satu MoEntry (data JSON per kolom).
// Regenerate: python3 scripts/gen-mo-registers.py
// ============================================================

export interface MoColumnDef {
  key: string;      // k0, k1, ... (posisi kolom di workbook)
  label: string;    // header asli workbook
  type: "text" | "number" | "date" | "status";
}

export interface MoRegisterDef {
  key: string;
  label: string;
  icon: string;
  desc: string;
  sheet: string; // nama sheet asal di workbook
  cols: MoColumnDef[];
}

export const MO_REGISTERS: MoRegisterDef[] = [
  {
    "key": "klien",
    "label": "Klien",
    "icon": "Building2",
    "desc": "Master data klien aktif",
    "sheet": "KLIEN",
    "cols": [
      {
        "key": "c0",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal Intake",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "Nama Klien/Perusahaan",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Jenis Klien",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Nama PIC",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "No. HP",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Email Aktif",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Kota/Provinsi",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Alamat Usaha Ringkas",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Sumber Klien",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Status Klien",
        "type": "status"
      },
      {
        "key": "c11",
        "label": "Persetujuan/Kuasa",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "URL Folder Drive",
        "type": "text"
      },
      {
        "key": "c13",
        "label": "Prioritas",
        "type": "status"
      },
      {
        "key": "c14",
        "label": "Catatan Non-Sensitif",
        "type": "text"
      }
    ]
  },
  {
    "key": "prospek",
    "label": "Pipeline Prospek",
    "icon": "Target",
    "desc": "Prospek & peluang penawaran",
    "sheet": "PROSPEK",
    "cols": [
      {
        "key": "c0",
        "label": "ID Prospek",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal Masuk",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "Nama Prospek",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Nama Perusahaan",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "No. HP/Email",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Kebutuhan",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Tahap Penjualan",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Estimasi Nilai",
        "type": "number"
      },
      {
        "key": "c8",
        "label": "Tanggal Follow-up",
        "type": "date"
      },
      {
        "key": "c9",
        "label": "Sumber Lead",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Alasan Tidak Jadi",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "PIC",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "Catatan",
        "type": "text"
      }
    ]
  },
  {
    "key": "proyek",
    "label": "Register Proyek / Order",
    "icon": "Briefcase",
    "desc": "Order & progres pengerjaan",
    "sheet": "PROYEK",
    "cols": [
      {
        "key": "c0",
        "label": "ID Proyek",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Nama Klien/Perusahaan",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Kode Layanan",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Nama Layanan",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Tanggal Order",
        "type": "date"
      },
      {
        "key": "c6",
        "label": "Tanggal Mulai",
        "type": "date"
      },
      {
        "key": "c7",
        "label": "Target Selesai",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Status Proyek",
        "type": "status"
      },
      {
        "key": "c9",
        "label": "Prioritas",
        "type": "status"
      },
      {
        "key": "c10",
        "label": "PIC Internal",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Mitra/Vendor",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "Nilai Jasa Disepakati",
        "type": "number"
      },
      {
        "key": "c13",
        "label": "Biaya Langsung Aktual",
        "type": "number"
      },
      {
        "key": "c14",
        "label": "Margin Kontribusi Aktual",
        "type": "text"
      },
      {
        "key": "c15",
        "label": "Langkah Berikutnya",
        "type": "text"
      },
      {
        "key": "c16",
        "label": "URL Folder Proyek",
        "type": "text"
      },
      {
        "key": "c17",
        "label": "Alert Tenggat",
        "type": "text"
      }
    ]
  },
  {
    "key": "tugas",
    "label": "Daftar Tugas / Work Queue",
    "icon": "ListChecks",
    "desc": "Antrian kerja harian tim",
    "sheet": "TUGAS",
    "cols": [
      {
        "key": "c0",
        "label": "ID Tugas",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "ID Proyek",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Nama Tugas",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "PIC",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Tanggal Mulai",
        "type": "date"
      },
      {
        "key": "c5",
        "label": "Deadline",
        "type": "date"
      },
      {
        "key": "c6",
        "label": "Status",
        "type": "status"
      },
      {
        "key": "c7",
        "label": "Prioritas",
        "type": "status"
      },
      {
        "key": "c8",
        "label": "Menunggu Dari",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Bukti/Link",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Hari Tersisa",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Terlambat?",
        "type": "text"
      }
    ]
  },
  {
    "key": "dokumen",
    "label": "Checklist Dokumen Klien",
    "icon": "FileCheck",
    "desc": "Kelengkapan dokumen per klien",
    "sheet": "CHECKLIST_DOKUMEN",
    "cols": [
      {
        "key": "c0",
        "label": "ID Checklist",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "ID Proyek",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Jenis Dokumen",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Nama Dokumen",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Wajib?",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Diminta Tanggal",
        "type": "date"
      },
      {
        "key": "c7",
        "label": "Diterima Tanggal",
        "type": "date"
      },
      {
        "key": "c8",
        "label": "Status Dokumen",
        "type": "status"
      },
      {
        "key": "c9",
        "label": "Valid?",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Masa Berlaku Sampai",
        "type": "date"
      },
      {
        "key": "c11",
        "label": "Link Dokumen Restricted",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "Catatan",
        "type": "text"
      }
    ]
  },
  {
    "key": "legalitas",
    "label": "Register Izin & Legalitas",
    "icon": "Landmark",
    "desc": "Status izin/legalitas klien",
    "sheet": "REGISTER_LEGALITAS",
    "cols": [
      {
        "key": "c0",
        "label": "ID Legalitas",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "ID Proyek",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Jenis Legalitas/Izin",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Nomor Dokumen",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Instansi Penerbit",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Tanggal Terbit",
        "type": "date"
      },
      {
        "key": "c7",
        "label": "Berlaku Sampai",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Status",
        "type": "status"
      },
      {
        "key": "c9",
        "label": "Lokasi/KBLI",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Link Dokumen Final",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Hari Menuju Kedaluwarsa",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "Tindak Lanjut",
        "type": "text"
      }
    ]
  },
  {
    "key": "invoice",
    "label": "Register Invoice & Piutang",
    "icon": "Receipt",
    "desc": "Tagihan & piutang",
    "sheet": "INVOICE",
    "cols": [
      {
        "key": "c0",
        "label": "ID Invoice",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal Terbit",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "Jatuh Tempo",
        "type": "date"
      },
      {
        "key": "c3",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "ID Proyek",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Nilai Invoice",
        "type": "number"
      },
      {
        "key": "c6",
        "label": "Total Dibayar (Otomatis)",
        "type": "number"
      },
      {
        "key": "c7",
        "label": "Sisa Tagihan (Otomatis)",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Status Pembayaran",
        "type": "status"
      },
      {
        "key": "c9",
        "label": "Link Invoice",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Catatan",
        "type": "text"
      }
    ]
  },
  {
    "key": "keuangan",
    "label": "Jurnal Kas & Bank",
    "icon": "Wallet",
    "desc": "Arus kas operasional",
    "sheet": "KEUANGAN",
    "cols": [
      {
        "key": "c0",
        "label": "ID Transaksi",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "Jenis Transaksi",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Kategori",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "ID Proyek",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "ID Referensi (Invoice/Refund)",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Uraian",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Kas Masuk",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Kas Keluar",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Metode",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Akun Kas/Bank",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "Link Bukti",
        "type": "text"
      },
      {
        "key": "c13",
        "label": "Rekonsiliasi?",
        "type": "text"
      },
      {
        "key": "c14",
        "label": "Catatan",
        "type": "text"
      }
    ]
  },
  {
    "key": "refund",
    "label": "Refund & Pemulihan Klien",
    "icon": "RotateCcw",
    "desc": "Kasus refund & pemulihan",
    "sheet": "PEMULIHAN_REFUND",
    "cols": [
      {
        "key": "c0",
        "label": "ID Kasus Refund",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Tanggal Identifikasi",
        "type": "date"
      },
      {
        "key": "c3",
        "label": "Riwayat / Dasar Kasus",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Nilai Refund Disepakati",
        "type": "number"
      },
      {
        "key": "c5",
        "label": "Total Dibayar (Otomatis)",
        "type": "number"
      },
      {
        "key": "c6",
        "label": "Sisa Kewajiban (Otomatis)",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Target Pembayaran",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Prioritas",
        "type": "status"
      },
      {
        "key": "c9",
        "label": "Status",
        "type": "status"
      },
      {
        "key": "c10",
        "label": "Link Bukti Komunikasi",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Catatan & Kesepakatan",
        "type": "text"
      }
    ]
  },
  {
    "key": "harga",
    "label": "Master Service & Price Book",
    "icon": "Tags",
    "desc": "Harga layanan induk",
    "sheet": "MASTER_HARGA",
    "cols": [
      {
        "key": "c0",
        "label": "Kode Layanan",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Kategori",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Nama Layanan",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Ruang Lingkup Ringkas",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Harga Jasa Jual",
        "type": "number"
      },
      {
        "key": "c5",
        "label": "Biaya Internal",
        "type": "number"
      },
      {
        "key": "c6",
        "label": "Biaya Mitra",
        "type": "number"
      },
      {
        "key": "c7",
        "label": "Biaya Langsung Lain",
        "type": "number"
      },
      {
        "key": "c8",
        "label": "Total Biaya Langsung (Otomatis)",
        "type": "number"
      },
      {
        "key": "c9",
        "label": "Margin Kontribusi (Otomatis)",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Biaya Pemerintah/PNBP (Pass-through)",
        "type": "number"
      },
      {
        "key": "c11",
        "label": "Biaya Pihak Ketiga (Pass-through)",
        "type": "number"
      },
      {
        "key": "c12",
        "label": "Estimasi Hari",
        "type": "text"
      },
      {
        "key": "c13",
        "label": "Persyaratan Utama",
        "type": "text"
      },
      {
        "key": "c14",
        "label": "Pengecualian",
        "type": "text"
      },
      {
        "key": "c15",
        "label": "Sumber Harga/Regulasi",
        "type": "number"
      },
      {
        "key": "c16",
        "label": "Terakhir Diverifikasi",
        "type": "text"
      },
      {
        "key": "c17",
        "label": "Status Persetujuan",
        "type": "status"
      }
    ]
  },
  {
    "key": "mitra",
    "label": "Database Mitra / Vendor",
    "icon": "Handshake",
    "desc": "Mitra & vendor pihak ketiga",
    "sheet": "MITRA",
    "cols": [
      {
        "key": "c0",
        "label": "ID Mitra",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Nama Badan/Individu",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Bidang Keahlian",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "PIC",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Kontak Bisnis",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Area Layanan",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Dokumen Kerja Sama",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Tarif/Skema Biaya",
        "type": "number"
      },
      {
        "key": "c8",
        "label": "SLA/Ketentuan Waktu",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Pemeriksaan Kredensial",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Evaluasi Kualitas Terakhir",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Status Mitra",
        "type": "status"
      },
      {
        "key": "c12",
        "label": "Catatan",
        "type": "text"
      }
    ]
  },
  {
    "key": "akun",
    "label": "Register Akun Non-Rahasia",
    "icon": "KeyRound",
    "desc": "Akun portal resmi (non-rahasia)",
    "sheet": "AKUN_NONRAHASIA",
    "cols": [
      {
        "key": "c0",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Platform",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "User ID/Username",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Email Terdaftar",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Pemilik Akun",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Persetujuan Klien",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Status Akses",
        "type": "status"
      },
      {
        "key": "c7",
        "label": "Terakhir Diverifikasi",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "PIC Pengelola",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Catatan Non-Rahasia",
        "type": "text"
      }
    ]
  },
  {
    "key": "keluhan",
    "label": "Keluhan & Tindakan Perbaikan",
    "icon": "MessageSquareWarning",
    "desc": "CAPA — keluhan & koreksi",
    "sheet": "KELUHAN_CAPA",
    "cols": [
      {
        "key": "c0",
        "label": "ID Kasus Mutu",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "ID Klien",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Sumber Temuan",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Deskripsi Masalah",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Tindakan Penahanan Awal",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Akar Penyebab",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Tindakan Korektif",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "PIC",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Deadline",
        "type": "date"
      },
      {
        "key": "c10",
        "label": "Status",
        "type": "status"
      },
      {
        "key": "c11",
        "label": "Uji Efektivitas",
        "type": "text"
      },
      {
        "key": "c12",
        "label": "Tanggal Ditutup",
        "type": "date"
      },
      {
        "key": "c13",
        "label": "Link Bukti",
        "type": "text"
      }
    ]
  },
  {
    "key": "risiko",
    "label": "Register Risiko & Peluang",
    "icon": "ShieldAlert",
    "desc": "Manajemen risiko ISO-style",
    "sheet": "RISIKO",
    "cols": [
      {
        "key": "c0",
        "label": "ID Risiko",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Proses",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Risiko/Peluang",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Penyebab",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Dampak",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Kemungkinan (1-5)",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Dampak (1-5)",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Skor (Otomatis)",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Rencana Perlakuan",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "PIC",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "Tanggal Review",
        "type": "date"
      },
      {
        "key": "c11",
        "label": "Status",
        "type": "status"
      }
    ]
  },
  {
    "key": "sop",
    "label": "Register Dokumen Mutu / SOP",
    "icon": "BookOpen",
    "desc": "SOP & dokumen mutu",
    "sheet": "DOKUMEN_MUTU",
    "cols": [
      {
        "key": "c0",
        "label": "Kode Dokumen",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Nama Dokumen",
        "type": "text"
      },
      {
        "key": "c2",
        "label": "Jenis",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Versi",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Pemilik Dokumen",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Disetujui Oleh",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Tanggal Persetujuan",
        "type": "date"
      },
      {
        "key": "c7",
        "label": "Tanggal Berlaku",
        "type": "date"
      },
      {
        "key": "c8",
        "label": "Tinjau Berikutnya",
        "type": "text"
      },
      {
        "key": "c9",
        "label": "Status Dokumen",
        "type": "status"
      },
      {
        "key": "c10",
        "label": "Link Master",
        "type": "text"
      },
      {
        "key": "c11",
        "label": "Catatan Perubahan",
        "type": "text"
      }
    ]
  },
  {
    "key": "followup",
    "label": "Log Komunikasi & Follow-up",
    "icon": "PhoneCall",
    "desc": "Riwayat komunikasi klien",
    "sheet": "FOLLOW_UP",
    "cols": [
      {
        "key": "c0",
        "label": "ID Follow-up",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal/Jam",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "ID Klien/Prospek",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "Channel",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Ringkasan Pembicaraan",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Keputusan/Komitmen",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Tindakan Berikutnya",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Deadline Follow-up",
        "type": "date"
      },
      {
        "key": "c8",
        "label": "Status",
        "type": "status"
      },
      {
        "key": "c9",
        "label": "Link Bukti/Notulen",
        "type": "text"
      },
      {
        "key": "c10",
        "label": "PIC",
        "type": "text"
      }
    ]
  },
  {
    "key": "perubahan",
    "label": "Log Perubahan & Keputusan",
    "icon": "History",
    "desc": "Change log keputusan manajemen",
    "sheet": "PERUBAHAN",
    "cols": [
      {
        "key": "c0",
        "label": "ID Perubahan",
        "type": "text"
      },
      {
        "key": "c1",
        "label": "Tanggal",
        "type": "date"
      },
      {
        "key": "c2",
        "label": "Tab/Objek",
        "type": "text"
      },
      {
        "key": "c3",
        "label": "ID Terkait",
        "type": "text"
      },
      {
        "key": "c4",
        "label": "Data Sebelum",
        "type": "text"
      },
      {
        "key": "c5",
        "label": "Data Sesudah",
        "type": "text"
      },
      {
        "key": "c6",
        "label": "Alasan Perubahan",
        "type": "text"
      },
      {
        "key": "c7",
        "label": "Diubah Oleh",
        "type": "text"
      },
      {
        "key": "c8",
        "label": "Bukti/Referensi",
        "type": "text"
      }
    ]
  }
];

export const MO_ROLE_WRITE = ["OWNER", "ADMIN", "MANAGER"] as const;

export function getMoRegister(key: string): MoRegisterDef | undefined {
  return MO_REGISTERS.find((r) => r.key === key);
}
