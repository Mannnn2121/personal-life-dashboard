<div align="center">

# 🌿 Personal Life Dashboard

**Hub manajemen kehidupan pribadi *offline-first* untuk Android & Web — menyatukan agenda, jadwal kuliah dengan OCR/PDF, pelacak gym, keuangan, kesehatan, produktivitas, brankas dokumen ber-PIN, dan alat bantu QR dalam satu ruang tenang.**

[![Android APK](https://img.shields.io/badge/Android-APK%20v1.0.0-285B59?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Mannnn2121/personal-life-dashboard/releases/latest)
[![React 19](https://img.shields.io/badge/React-19.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-4.3-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Capacitor 7](https://img.shields.io/badge/Capacitor-7.6-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)

[📥 **Download APK Terbaru**](https://github.com/Mannnn2121/personal-life-dashboard/releases/latest) · [🧩 10 Modul](#-10-modul-utama) · [⚙️ Pengaturan](#-panduan-pengaturan--privasi) · [🛠️ Build Mandiri](#️-cara-menjalankan--build)

</div>

---

## 🧩 10 Modul Utama

| Modul | Halaman | Fungsi Utama |
| --- | --- | --- |
| **Beranda** | `HomePage` | Ringkasan harian, sapaan personal, status alarm kuliah, dan akses cepat ke seluruh modul. |
| **Agenda** | `AgendaPage` | Kelola jadwal harian, kegiatan, dan pengingat rutin dengan tampilan bersih. |
| **Gym** | `GymPage` | Log latihan beban dilengkapi **ilustrasi mesin latihan** (`MachineIllustration`) dan analitik progres (`gymAnalytics`). |
| **Study** | `StudyPage` | Manajemen perkuliahan dengan fitur **upload jadwal PDF/gambar otomatis** (`pdfjs-dist` + OCR `tesseract.js`) serta **Alarm Kuliah** via *Local Notifications*. |
| **Keuangan** | `FinancePage` | Pencatatan pemasukan, pengeluaran, dan visualisasi grafik arus kas pribadi. |
| **Kesehatan** | `HealthPage` | Pantau target air minum harian dan catatan kesehatan tubuh. |
| **Produktivitas** | `ProductivityPage` | Pelacakan tugas, kebiasaan, dan fokus harian. |
| **Brankas Dokumen** | `FilesPage` | Penyimpanan dokumen penting yang dapat dikunci dengan **PIN keamanan lokal**. |
| **Alat Bantu (Tools)** | `ToolsPage` | **QR Code Generator** (`qrcode`) dan **QR Scanner** (`jsqr`) langsung di dalam aplikasi. |
| **Profil & Pengaturan** | `ProfilePage` | Pengelolaan identitas, satuan gym, PIN keamanan, ekspor/impor cadangan, dan reset data. |

---

## ⚙️ Panduan Pengaturan & Privasi

Seluruh data aplikasi bersifat **offline-first** (tersimpan secara lokal di perangkat secara *default*). Pengaturan berada di tab **Profil (`ProfilePage`)**:

| Pengaturan | Keterangan |
| --- | --- |
| **Identitas & Target Harian** | Atur **nama panggilan** untuk sapaan di Beranda dan **target air minum harian** (`ml`, minimal `500 ml`). |
| **Satuan Beban Gym** | Beralih cepat antara kilogram (**`kg`**) dan pon (**`lb`**). |
| **Keamanan PIN** | Aktifkan PIN minimal **4 karakter/angka** (disimpan dalam bentuk *hash* lokal) untuk melindungi dokumen sensitif di Brankas Dokumen. |
| **Cadangan & Pulihkan Data** | **Export Full Backup (`.json`)** dan **Import/Restore** seluruh state aplikasi kapan saja tanpa butuh cloud. |
| **Ekspor Laporan** | Export **CSV** terpisah untuk data **Keuangan**, **Gym**, dan **Kesehatan**, serta fitur **Laporan Cetak (*Printable Report*)**. |
| **Reset Data** | Opsi untuk mengembalikan data contoh (*seed data*) atau mengosongkan seluruh data dari awal. |
| **Navigasi & Shortcut** | Mendukung **tombol Back fisik Android** (menutup modal/kembali ke Beranda, tekan 2× untuk keluar) dan pintasan **`Ctrl + K`** untuk **Pencarian Global**. |

---

## 🧰 Tech Stack

- **Core**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4, Lucide React
- **Native / Android**: Capacitor 7 (`com.personallife.dashboard`) — `App`, `Filesystem`, `LocalNotifications`, `Share`
- **PDF, OCR & QR**: `pdfjs-dist`, `tesseract.js`, `qrcode`, `jsqr`

---

## 📂 Struktur Proyek

```text
personal-life-dashboard/
├── android/               # Proyek native Android (Capacitor 7)
├── public/                # Aset statis aplikasi
├── src/
│   ├── components/        # Modal, Charts, Gym Illustrations, Schedule Upload, Alarm Banner
│   ├── context/           # State management global (AppContext)
│   ├── db/                # Local storage helper, PIN hashing & seed data
│   ├── pages/             # 10 halaman modul utama aplikasi
│   ├── types/             # Definisi tipe TypeScript
│   └── utils/             # Alarm kuliah, export CSV/JSON/Print, gym analytics, parser jadwal
├── capacitor.config.json  # Konfigurasi Capacitor Android
├── package.json
└── vite.config.ts
```

---

## 🛠️ Cara Menjalankan & Build

```bash
# 1. Install dependensi
npm install

# 2. Jalankan mode development
npm run dev

# 3. Build web produksi
npm run build

# 4. Sinkronkan ke Android & buka di Android Studio
npx cap sync android
npx cap open android
```

---

## 📥 Download APK

Unduh APK Android siap pasang (**`Personal-Life-Dashboard-v1.0.0.apk`**) di halaman [**GitHub Releases**](https://github.com/Mannnn2121/personal-life-dashboard/releases/latest).
