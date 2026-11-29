# SakuKu — Aplikasi Pencatatan Keuangan (PWA)

Aplikasi web (HTML + CSS + JavaScript murni, tanpa library luar) yang bisa **dipasang di layar utama
Android maupun iPhone**, berjalan **offline**, dan menyimpan data **hanya di HP pengguna**.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html` | Kerangka halaman, aturan keamanan (Content-Security-Policy) |
| `css/style.css` | Tampilan: mode terang/gelap, tata letak HP |
| `js/app.js` | Semua logika aplikasi, enkripsi, dan penyimpanan |
| `js/scan.js` | Scan struk: potong & luruskan foto, satukan baris, cari total/tanggal/toko/kategori |
| `js/ocr-worker.js` | Mesin OCR utama (PaddleOCR PP-OCRv4) yang berjalan di latar belakang |
| `vendor/paddle/` | ONNX Runtime Web (MIT) + model PaddleOCR (Apache-2.0, bobot disimpan fp16) |
| `vendor/ocr/` | Mesin cadangan Tesseract.js + data bahasa Indonesia (Apache-2.0) |
| `sw.js` | Service worker: menyimpan file aplikasi agar bisa dibuka tanpa internet |
| `manifest.webmanifest` | Identitas aplikasi untuk proses "Instal / Tambah ke Layar Utama" |
| `icons/` | Ikon aplikasi (Android, iPhone, favicon) |

## Scan struk / bill (v1.2)

Ketuk **Scan struk / bill** di Beranda (atau tombol **Scan struk** saat mencatat transaksi), lalu foto struknya.
SakuKu akan mengisi otomatis **total belanja, tanggal, nama toko, dan tebakan kategori**
(misalnya Indomaret → Belanja, SPBU → Bensin, PLN → Tagihan, rumah makan → Makanan).
Kalau total yang terbaca keliru, ketuk salah satu nominal lain yang ditemukan, atau ketuk angka besar untuk mengisi manual.

- Mesin utama **PaddleOCR PP-OCRv4** (lebih akurat untuk foto HP: miring, bayangan, tulisan pudar). Foto otomatis dipotong ke area kertas dan diluruskan.
- Total dicek silang: *uang dibayar − kembalian = total*.
- HP/browser lama yang belum mendukung WebAssembly SIMD otomatis memakai mesin cadangan Tesseract.
- Teks struk dibaca **langsung di HP**. Foto **tidak dikirim ke internet**.
- Ketuk **Lihat teks yang terbaca** lalu ketuk baris total jika nominal perlu dikoreksi.
- Scan pertama mengunduh pembaca struk ±12 MB sekali saja (atau lewat **Atur → Pembaca struk**). Setelah itu bisa dipakai offline.
- Foto struk yang sudah diperkecil disimpan bersama transaksi (ditandai ikon struk) dan **ikut terenkripsi** jika PIN aktif.
- Tips: foto struk di tempat terang, lurus dari atas, dan memenuhi layar.

## Fitur keamanan

- **Enkripsi AES-GCM 256-bit** untuk seluruh data saat PIN aktif. Kunci diturunkan dari PIN dengan
  PBKDF2-SHA256 (210.000 iterasi) dan salt acak. PIN sendiri tidak disimpan di mana pun.
- **Jeda otomatis** setelah 5 kali PIN salah (30 detik, berlipat sampai maks. 15 menit).
- **Kunci otomatis** saat aplikasi ditinggalkan (langsung / 1 menit / 5 menit).
- **File cadangan ikut terenkripsi** jika PIN aktif.
- **Tidak ada server dan tidak ada pelacak.** Content-Security-Policy hanya mengizinkan file dari
  situs sendiri; tidak ada skrip, font, atau gambar dari luar.
- Semua teks yang diketik pengguna di-escape sebelum ditampilkan (anti-XSS); file cadangan
  divalidasi ulang sebelum dipulihkan; ekspor CSV dilindungi dari formula injection.
- Meminta **penyimpanan permanen** (`navigator.storage.persist`) agar data tidak dihapus browser.

> Catatan: jika PIN lupa, data terenkripsi **tidak bisa dibuka**. Simpan file cadangan secara berkala.

## Cara memasang di HP

PWA **wajib dibuka lewat alamat `https://`** (agar enkripsi dan mode offline aktif).
Unggah folder ini ke hosting statis gratis, misalnya:

1. **Netlify Drop** — buka https://app.netlify.com/drop dan seret folder `sakuku` ke halaman itu.
2. **GitHub Pages** — buat repository, unggah semua file, lalu aktifkan Settings → Pages.
3. **Cloudflare Pages / Vercel** — unggah folder sebagai situs statis.

Setelah alamatnya jadi:

- **Android (Chrome / Samsung Internet / Edge):** buka alamatnya → menu ⋮ → **Instal aplikasi**
  (atau ketuk tombol **Pasang** di Beranda SakuKu).
- **iPhone / iPad (Safari):** buka alamatnya → tombol **Bagikan** → **Tambah ke Layar Utama**.

## Mencoba di komputer

```bash
cd sakuku
python3 -m http.server 8000
# buka http://localhost:8000
```

## Kompatibilitas

Android 7.0+ (Chrome/WebView terbaru), iOS 14+ (Safari). Kode ditulis tanpa sintaks JavaScript
terbaru (tanpa `?.` / `??`) dan tanpa fungsi CSS baru agar tetap jalan di HP lama.

## Skema data

Mengikuti blueprint: `wallets`, `categories`, `transactions`, `budgets`.
Tambahan: `transactions.to_wallet_id` untuk mencatat dompet tujuan transfer.
