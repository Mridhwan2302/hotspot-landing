# Garuda Akses Nusantara - MikroTik Hotspot & Voucher Engine

Sistem landing page portal hotspot MikroTik modern, ultra-responsif (*mobile-first*), mandiri (*zero-dependency*), dan terintegrasi dengan **WhatsApp Gateway Fonnte** serta simulasi checkout QRIS otomatis.

Halaman ini berfungsi ganda:
1. **Captive Portal MikroTik (Mode Voucher):** Autentikasi kilat untuk pengguna HP/laptop di jaringan hotspot.
2. **Komersial & Pemasaran:** Akuisisi pelanggan pasang baru internet fiber rumahan (True Unlimited) & penjualan voucher instan.
3. **Otomatisasi Notifikasi WhatsApp:** Ketika voucher terbeli, sistem otomatis mengirimkan notifikasi penjualan ke WhatsApp Pemilik (`081378695832`) dan tiket voucher ke pembeli via Fonnte API Gateway.

---

## 📁 Struktur Direktori File

```text
hotspot/
├── index.html           # File entry redirect untuk hosting publik Vercel
├── login.html           # Landing page utama & form login hotspot MikroTik
├── status.html          # Dashboard status sesi aktif pelanggan
├── logout.html          # Halaman konfirmasi pemutusan sesi hotspot
├── README.md            # Dokumentasi lengkap & petunjuk integrasi
├── api/
│   └── send-wa.js       # Vercel Serverless Function (Backend aman untuk Fonnte API)
└── assets/
    ├── css/
    │   └── style.css    # Stylesheet Garuda Red ultra-responsif mobile-first
    ├── js/
    │   └── app.js       # Engine Captive Portal, Live Demo, QRIS, & Fonnte Dispatcher
    └── img/
        ├── logo.svg     # Logo vector SVG Garuda Akses Nusantara (Latar Terang)
        ├── logo-white.svg # Logo vector SVG Garuda Akses Nusantara (Latar Gelap)
        └── logo.png     # Logo raster PNG transparan
```

---

## 🚀 Cara Mengaktifkan WhatsApp Otomatis (Fonnte API Gateway)

Sistem sudah dilengkapi endpoint backend `/api/send-wa.js` yang berjalan di Vercel. Untuk membuat pengiriman WhatsApp **100% otomatis di latar belakang**:

1. **Dapatkan Token Fonnte (Gratis):**
   - Buka [fonnte.com](https://fonnte.com) dan buat akun gratis.
   - Hubungkan nomor WhatsApp bot Anda dengan men-scan QR code di dashboard Fonnte.
   - Salin **Token API** yang diberikan oleh Fonnte.

2. **Pasang Token di Dashboard Vercel:**
   - Buka proyek Anda di [vercel.com](https://vercel.com).
   - Masuk ke menu **Settings** -> **Environment Variables**.
   - Tambahkan variabel baru:
     - **Key:** `FONNTE_TOKEN`
     - **Value:** `(Tempelkan token dari Fonnte Anda)`
   - Klik **Save**, lalu lakukan **Redeploy** (atau lakukan commit baru).
   
*Setelah token terpasang, setiap kali ada voucher yang terbeli, server Vercel akan otomatis menembakkan pesan WhatsApp resmi ke nomor pemilik `081378695832` dan ke WhatsApp pembeli secara instan!*

---

## 📶 Panduan Integrasi ke Router MikroTik Fisik

Jika file ini dipasang langsung ke dalam routerboard MikroTik Anda:

1. **Upload File ke Router:**
   - Buka aplikasi **Winbox** dan login ke MikroTik Anda.
   - Masuk ke menu **Files**.
   - Tarik (*drag & drop*) seluruh file (`login.html`, `status.html`, `logout.html`, folder `assets/`, dan file terkait) ke dalam folder `hotspot` (atau `flash/hotspot`).

2. **Pengaturan Walled Garden (Bypass Domain Sebelum Login):**
   Pengguna di hotspot belum login, sehingga router MikroTik akan memblokir akses keluar secara default. Agar sistem dapat memanggil server notifikasi dan scan QRIS, tambahkan aturan bypass di **IP** -> **Hotspot** -> tab **Walled Garden** (atau via Terminal Winbox):
   ```routeros
   /ip hotspot walled-garden
   add dst-host=api.fonnte.com
   add dst-host=*.fonnte.com
   add dst-host=*.vercel.app
   add dst-host=wa.me
   add dst-host=*.whatsapp.com
   add dst-host=*.whatsapp.net
   add dst-host=api.whatsapp.com
   ```

3. **Pengaturan Server Profile Hotspot:**
   - Buka menu **IP** -> **Hotspot** -> **Server Profiles**.
   - Buka profil server Anda (misal `hsprof1`).
   - Pada kolom **HTML Directory**, pilih folder yang baru di-upload (`hotspot`).
   - Pada tab **Login**, pastikan opsi **HTTP PAP** telah dicentang.

---

## 🛠️ Konfigurasi Cepat

Nomor telepon pemilik, branding, dan endpoint dapat disesuaikan pada file `assets/js/app.js`:

```javascript
const CONFIG = {
  brandName: "Garuda Akses Nusantara",
  ownerPhone: "6281378695832", // Nomor Pemilik / Admin
  csWhatsApp: "6281378695832",
  demoVoucher: "GAN123",
  vercelEndpoint: "https://hotspot-landing.vercel.app/api/send-wa"
};
```
