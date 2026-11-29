# NetRumah Fiber - MikroTik Hotspot & Commercial Landing Page

Sistem landing page portal hotspot MikroTik modern, ringan, responsif (mobile-first), dan mandiri (*zero-dependency*). Halaman ini berfungsi ganda: sebagai gerbang autentikasi Captive Portal MikroTik dan sebagai media pemasaran/penjualan paket internet bulanan rumah serta voucher instan.

Dilengkapi dengan **Smart Live Demo Mode (Sandbox)** yang aktif secara otomatis saat dibuka di browser biasa (GitHub Pages, Vercel, Netlify, atau localhost) tanpa memerlukan router fisik MikroTik.

---

## 📁 Struktur Direktori File

```text
hotspot/
├── index.html           # File entry redirect untuk hosting publik (Vercel/GitHub Pages)
├── login.html           # Landing page utama & form login hotspot MikroTik
├── status.html          # Halaman dashboard sesi aktif MikroTik (uptime, bytes in/out)
├── logout.html          # Halaman konfirmasi setelah pengguna memutuskan sesi (logout)
├── README.md            # Dokumentasi lengkap & petunjuk instalasi
└── assets/
    ├── css/
    │   └── style.css    # Stylesheet modern, responsif, zero-dependency
    └── js/
        └── app.js       # Logika Captive Portal, Live Demo Sandbox, QRIS & WhatsApp
```

---

## ⚡ Fitur Utama

1. **Kompatibilitas Penuh MikroTik RouterOS:**
   - Menggunakan tag standar MikroTik: `$(link-login-only)`, `$(link-orig)`, `$(username)`, `$(error)`, `$(ip)`, `$(mac)`, `$(uptime)`, `$(bytes-in-nice)`, dll.
   - Mendukung metode login Akun Member (Username + Password) dan Kode Voucher (auto-sync).

2. **Katalog Paket Internet Bulanan Rumah:**
   - **Home Lite (10 Mbps)**: Rp 150.000 / bulan (Hemat, 1-3 perangkat).
   - **Home Family (20 Mbps)**: Rp 220.000 / bulan (Populer, streaming HD/4K, 4-7 perangkat).
   - **Home Ultra Pro (50 Mbps)**: Rp 350.000 / bulan (Gaming rendah latensi, 10+ perangkat).
   - Dilengkapi juga katalog voucher instan (1 Jam, 24 Jam, 7 Hari, 30 Hari).

3. **Alur Registrasi & Checkout Interaktif:**
   - Modal pendaftaran dengan input Nama, WhatsApp, dan Alamat Rumah.
   - Pilihan metode bayar:
     - **QRIS Instant**: Tampilan QR code dinamis, nominal dengan digit unik, batas waktu hitung mundur 15 menit, dan tombol simulasi verifikasi otomatis.
     - **WhatsApp Admin**: Generator pesan instan ke nomor WhatsApp admin dengan format pesanan rapi.
     - **Virtual Account Bank**.
   - Faktur digital (Digital Invoice/Receipt) yang dapat dicetak atau dikirimkan ke CS.

4. **Smart Live Demo Sandbox:**
   - Mendeteksi ketiadaan server RouterOS dan langsung menyalakan bar demo di bagian atas.
   - Tersedia tombol cepat:
     - `⚡ Kredensial Demo`: Mengisi otomatis username `demo` dan password `demo`.
     - `⚠️ Tes Error Login`: Memunculkan pesan error otentikasi MikroTik secara visual.
     - `🔄 Reset`: Mengembalikan kondisi form awal.
   - Saat login demo berhasil, sistem menampilkan jendela simulasi sesi RouterOS lengkap dengan *live traffic counter*.

---

## 🚀 Panduan Deploy Online (Untuk Reviewer)

### Pilihan 1: Deploy ke Vercel (Paling Cepat)
1. Buat repositori baru di GitHub (misalnya: `mikrotik-hotspot-landing`).
2. Jalankan perintah git pada folder proyek:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit hotspot landing page"
   git branch -M main
   git remote add origin https://github.com/<username-anda>/mikrotik-hotspot-landing.git
   git push -u origin main
   ```
3. Buka [vercel.com](https://vercel.com), login, dan klik **"Add New"** -> **"Project"**.
4. Import repositori GitHub Anda dan klik **"Deploy"** (tanpa perlu ubah build settings karena berbasis static HTML).
5. URL publik aktif dalam beberapa detik (contoh: `https://mikrotik-hotspot-landing.vercel.app`).

### Pilihan 2: Deploy ke GitHub Pages (Gratis)
1. Push proyek ke repositori GitHub seperti langkah di atas.
2. Masuk ke halaman repositori di GitHub, pilih tab **Settings** -> **Pages**.
3. Pada bagian *Build and deployment*, pilih sumber: **Deploy from a branch**.
4. Pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu sekitar 1-2 menit hingga tautan aktif di: `https://<username>.github.io/<nama-repo>/`.

### Pilihan 3: Deploy ke Netlify (Drag and Drop)
1. Buka [app.netlify.com/drop](https://app.netlify.com/drop).
2. Seret (*drag and drop*) seluruh folder `hotspot` ke area upload browser.
3. Halaman langsung online seketika dengan domain acak yang bisa diubah.

---

## 🔧 Panduan Integrasi ke Router MikroTik

Bila ingin diterapkan ke perangkat MikroTik fisik:

1. **Upload File ke Router:**
   - Buka aplikasi **Winbox** dan login ke MikroTik Anda.
   - Buka menu **Files**.
   - Tarik (*drag & drop*) seluruh isi folder proyek ke dalam direktori hotspot router (biasanya direktori `flash/hotspot` atau `hotspot`).

2. **Konfigurasi Server Profile Hotspot:**
   - Buka menu **IP** -> **Hotspot** -> tab **Server Profiles**.
   - Buka profil hotspot yang aktif (misal `hsprof1`).
   - Pastikan **HTML Directory** diarahkan ke folder yang baru di-upload (misal `hotspot`).
   - Pada tab **Login**, centang metode **HTTP PAP** dan/atau **HTTP CHAP**.

3. **Pengaturan Walled Garden (Bypass Domain Sebelum Login):**
   Agar tombol WhatsApp dan aset online tetap dapat diakses pengunjung sebelum mereka login, tambahkan domain bypass di **IP** -> **Hotspot** -> tab **Walled Garden**:
   ```routeros
   /ip hotspot walled-garden
   add dst-host=*.whatsapp.com
   add dst-host=*.whatsapp.net
   add dst-host=wa.me
   add dst-host=*.api.whatsapp.com
   ```
   *Catatan: Seluruh file CSS, JavaScript, dan SVG di dalam template ini bersifat mandiri (zero external dependencies) sehingga halaman login tetap tampil sempurna meskipun router dalam keadaan offline dari internet global.*

---

## 🛠️ Konfigurasi Kustomisasi Cepat

Untuk menyesuaikan nama brand, nomor CS WhatsApp, atau data paket, Anda cukup mengubah variabel konfigurasi pada baris teratas file `assets/js/app.js`:

```javascript
const CONFIG = {
  brandName: "NetRumah Fiber",
  tagline: "Internet Rumah Cepat, Stabil & Tanpa FUP",
  csWhatsApp: "6281234567890", // Ganti dengan nomor WhatsApp aktif admin Anda
  csEmail: "bantuan@netrumah.id",
  coverageArea: "Perumahan Griya Asri & Sekitarnya",
  demoCredentials: {
    username: "demo",
    password: "demo",
    voucher: "VOUCHER10M"
  }
};
```
