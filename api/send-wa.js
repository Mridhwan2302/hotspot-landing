/**
 * Vercel Serverless Function: WhatsApp Gateway (Fonnte Integration)
 * Endpoint: POST /api/send-wa
 * Mengirim notifikasi otomatis ke Pemilik (081378695832) dan Pembeli
 */

module.exports = async (req, res) => {
  // 1. Izinkan CORS agar bisa dipanggil dari MikroTik lokal (192.168.88.1) maupun web publik
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // Tangani preflight request
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const {
      invId,
      name,
      phone,
      package: pkgName,
      speed,
      generatedVoucher,
      totalAmount,
      paymentMethod,
      status
    } = req.body || {};

    // Nomor Pemilik Resmi
    const OWNER_PHONE = "081378695832";
    const FONNTE_TOKEN = process.env.FONNTE_TOKEN || req.body.fonnteToken || "";

    const timeNow = new Date().toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "medium",
      timeStyle: "short"
    });

    // Pesan 1: Khusus untuk Pemilik / Admin
    const ownerMessage = `🔔 *NOTIFIKASI VOUCHER TERJUAL - GARUDA AKSES NUSANTARA* 🔔

Halo Pemilik / Admin, ada transaksi voucher baru berhasil:
━━━━━━━━━━━━━━━━━━━━
📄 *No. Invoice:* ${invId || "INV-GAN"}
👤 *Nama Pembeli:* ${name || "Pelanggan"}
📱 *No. WhatsApp:* ${phone || "-"}
🎫 *Paket:* ${pkgName || "Voucher Hotspot"} (${speed || "10 Mbps"})
🔑 *KODE VOUCHER:* ${generatedVoucher || "GAN-XXXX"}
💰 *Total Diterima:* Rp ${(totalAmount || 5000).toLocaleString("id-ID")}
💳 *Metode Bayar:* ${(paymentMethod || "QRIS").toUpperCase()} (${status || "LUNAS"})
⏰ *Waktu Transaksi:* ${timeNow} WIB
━━━━━━━━━━━━━━━━━━━━
✅ Kode voucher sudah otomatis diterbitkan ke pembeli di sistem.`;

    // Pesan 2: Khusus untuk Pembeli (Tanda Terima & Kode Voucher)
    const buyerMessage = `🦅 *GARUDA AKSES NUSANTARA - TIKET VOUCHER INTERNET* 🦅

Terima kasih atas pembelian Anda, Kak *${name || "Pelanggan"}*!
Pembayaran Anda telah kami terima (*LUNAS*).

━━━━━━━━━━━━━━━━━━━━
🔑 *KODE VOUCHER ANDA:*
👉 *${generatedVoucher || "GAN-XXXX"}* 👈
━━━━━━━━━━━━━━━━━━━━
📦 *Paket:* ${pkgName || "Voucher Hotspot"}
⚡ *Kecepatan:* ${speed || "10 Mbps"}
📄 *No. Invoice:* ${invId || "INV-GAN"}
💰 *Total Biaya:* Rp ${(totalAmount || 5000).toLocaleString("id-ID")}

*Cara Menggunakan Voucher:*
1. Hubungkan HP Anda ke Wi-Fi Hotspot *Garuda Akses*.
2. Buka halaman login di browser.
3. Masukkan kode voucher di atas: *${generatedVoucher || "GAN-XXXX"}*.
4. Klik tombol *"Hubungkan Internet"*.

Selamat menikmati koneksi internet cepat dari Garuda Akses Nusantara!
Butuh bantuan? Hubungi CS kami di 081378695832.`;

    // Jika token Fonnte belum dipasang di Vercel Environment Variables
    if (!FONNTE_TOKEN) {
      console.warn("[Fonnte API] Token FONNTE_TOKEN belum diatur di Vercel.");
      return res.status(200).json({
        success: true,
        mode: "simulated",
        message: "Notifikasi berhasil disimulasikan. Token Fonnte belum diset di Vercel Environment Variables.",
        ownerMessagePreview: ownerMessage,
        buyerMessagePreview: buyerMessage
      });
    }

    // Eksekusi pengiriman via Fonnte API
    const fonnteResults = [];

    // 1. Kirim WA ke Pemilik
    try {
      const ownerRes = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          "Authorization": FONNTE_TOKEN,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          target: OWNER_PHONE,
          message: ownerMessage
        })
      });
      const ownerData = await ownerRes.json();
      fonnteResults.push({ target: "owner", result: ownerData });
    } catch (err) {
      console.error("[Fonnte Owner Error]:", err);
    }

    // 2. Kirim WA ke Pembeli jika nomor pembeli valid
    if (phone && phone.length >= 9) {
      try {
        const buyerRes = await fetch("https://api.fonnte.com/send", {
          method: "POST",
          headers: {
            "Authorization": FONNTE_TOKEN,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            target: phone,
            message: buyerMessage
          })
        });
        const buyerData = await buyerRes.json();
        fonnteResults.push({ target: "buyer", result: buyerData });
      } catch (err) {
        console.error("[Fonnte Buyer Error]:", err);
      }
    }

    return res.status(200).json({
      success: true,
      mode: "live",
      message: "Notifikasi WhatsApp otomatis terkirim melalui Fonnte!",
      results: fonnteResults
    });

  } catch (error) {
    console.error("[API Error]:", error);
    return res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });
  }
};
