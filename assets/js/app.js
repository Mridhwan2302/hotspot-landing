/**
 * Garuda Akses Nusantara - Hotspot Captive Portal & Sales Engine
 * Version: 3.5.0
 * Features:
 * - Garuda Akses Nusantara Theme & Branding
 * - Single-step Voucher Login for Captive Portal
 * - Live Demo Sandbox Mode (Zero Router Dependency)
 * - Automatic Address Hiding for Vouchers (Only Name & WA required)
 * - Instant Voucher Generation on Successful Payment
 * - Owner Sales Notification (WhatsApp Dispatch)
 */

const CONFIG = {
  brandName: "Garuda Akses Nusantara",
  csWhatsApp: "6281234567890", // Ganti dengan nomor WhatsApp aktif admin Anda
  demoVoucher: "GAN123"
};

let currentOrder = null;
let qrisCountdownInterval = null;
let statusUptimeInterval = null;
let uptimeSeconds = 120;
let totalBytesIn = 142589000;
let totalBytesOut = 32890000;

document.addEventListener("DOMContentLoaded", () => {
  initEnvironment();
  initVoucherForm();
  initOrderFlow();
  initDemoControls();
  initPasteVoucher();
});

/**
 * 1. Deteksi Lingkungan (MikroTik Asli vs Live Demo Browser)
 */
function initEnvironment() {
  const loginForm = document.getElementById("login-form");
  const actionAttr = loginForm ? loginForm.getAttribute("action") : "";
  
  const isDemo = !actionAttr || actionAttr.includes("$(") || actionAttr === "#" ||
    window.location.protocol === "file:" ||
    window.location.hostname === "localhost" ||
    window.location.hostname.includes("github.io") ||
    window.location.hostname.includes("vercel.app") ||
    window.location.hostname.includes("netlify.app");

  window.IS_DEMO_MODE = isDemo;
  const demoBanner = document.getElementById("demo-banner");

  if (isDemo && demoBanner) {
    demoBanner.classList.remove("hidden");
    console.info("%c[Garuda Akses Nusantara] Mode Sandbox Demo Aktif.", "color: #dc2626; font-weight: bold;");
  } else if (demoBanner) {
    demoBanner.classList.add("hidden");
  }

  // Update dynamic CS links
  document.querySelectorAll(".cs-phone-link").forEach(el => {
    el.setAttribute("href", `https://wa.me/${CONFIG.csWhatsApp}`);
  });
}

/**
 * 2. Form Login Khusus Voucher
 */
function initVoucherForm() {
  const form = document.getElementById("login-form");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("error-alert-box");
  const errorMsg = document.getElementById("error-message");

  if (!form) return;

  form.addEventListener("submit", (e) => {
    const voucher = usernameInput.value.trim().toUpperCase();
    
    // Di MikroTik mode voucher: password disamakan dengan username
    if (passwordInput) {
      passwordInput.value = voucher;
    }

    if (window.IS_DEMO_MODE) {
      e.preventDefault();

      if (!voucher) {
        showError("Silakan ketik atau tempel kode voucher Anda.");
        return;
      }

      // Validasi voucher demo (termasuk yang digenerate oleh checkout)
      if (
        voucher === "GAN123" ||
        voucher === "DEMO" ||
        voucher === "DEMO123" ||
        voucher.startsWith("GAN-") ||
        voucher.startsWith("PROMO")
      ) {
        hideError();
        showToast("Voucher Garuda Valid! Mengaktifkan sesi hotspot...", "success");
        setTimeout(() => {
          showSimulatedStatusModal(voucher);
        }, 500);
      } else {
        showError("Gagal terhubung: Kode voucher tidak ditemukan atau sudah kedaluwarsa.");
        showToast("Kode voucher salah! Gunakan tombol 'Kredensial Demo' di atas.", "error");
      }
    }
  });

  function showError(msg) {
    if (errorBox && errorMsg) {
      errorMsg.textContent = msg;
      errorBox.classList.remove("hidden");
    }
  }

  function hideError() {
    if (errorBox) errorBox.classList.add("hidden");
  }
}

/**
 * 3. Tombol Paste dari Clipboard
 */
function initPasteVoucher() {
  const btnPaste = document.getElementById("btn-paste-voucher");
  const usernameInput = document.getElementById("username");

  if (btnPaste && usernameInput) {
    btnPaste.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const text = await navigator.clipboard.readText();
          if (text) {
            usernameInput.value = text.trim().toUpperCase();
            showToast("Kode voucher berhasil ditempel!", "success");
            return;
          }
        }
      } catch (err) {
        // Fallback
      }
      usernameInput.focus();
      showToast("Silakan tempel (paste) kode voucher ke dalam kotak.", "success");
    });
  }
}

/**
 * 4. Sandbox Demo Controls
 */
function initDemoControls() {
  const btnFillDemo = document.getElementById("btn-fill-demo");
  const btnSimError = document.getElementById("btn-sim-error");
  const btnResetDemo = document.getElementById("btn-reset-demo");
  const usernameInput = document.getElementById("username");
  const errorBox = document.getElementById("error-alert-box");
  const errorMsg = document.getElementById("error-message");

  if (btnFillDemo) {
    btnFillDemo.addEventListener("click", () => {
      if (usernameInput) usernameInput.value = CONFIG.demoVoucher;
      if (errorBox) errorBox.classList.add("hidden");
      showToast(`Kode voucher demo terisi (${CONFIG.demoVoucher})`, "success");
    });
  }

  if (btnSimError) {
    btnSimError.addEventListener("click", () => {
      if (errorBox && errorMsg) {
        errorMsg.textContent = "MikroTik Error: voucher code not found / already in use.";
        errorBox.classList.remove("hidden");
      }
      showToast("Simulasi error MikroTik berhasil dipicu.", "error");
    });
  }

  if (btnResetDemo) {
    btnResetDemo.addEventListener("click", () => {
      if (usernameInput) usernameInput.value = "";
      if (errorBox) errorBox.classList.add("hidden");
      closeAllModals();
      showToast("Sandbox demo direset.", "success");
    });
  }
}

/**
 * 5. Simulated Status Modal (RouterOS Session Viewer)
 */
function showSimulatedStatusModal(voucherCode) {
  const modal = document.getElementById("status-modal");
  if (!modal) return;

  const userEl = document.getElementById("status-username");
  if (userEl) userEl.textContent = voucherCode;

  if (statusUptimeInterval) clearInterval(statusUptimeInterval);
  statusUptimeInterval = setInterval(() => {
    uptimeSeconds++;
    totalBytesIn += Math.floor(Math.random() * 650000) + 90000;
    totalBytesOut += Math.floor(Math.random() * 120000) + 20000;

    const trafficEl = document.getElementById("status-traffic");
    if (trafficEl) {
      const inMB = (totalBytesIn / (1024 * 1024)).toFixed(1);
      const outMB = (totalBytesOut / (1024 * 1024)).toFixed(1);
      trafficEl.textContent = `↓ ${inMB} MB / ↑ ${outMB} MB`;
    }
  }, 1000);

  modal.classList.add("active");

  const btnLogout = document.getElementById("btn-sim-logout");
  if (btnLogout) {
    btnLogout.onclick = () => {
      if (statusUptimeInterval) clearInterval(statusUptimeInterval);
      modal.classList.remove("active");
      showToast("Sesi hotspot berhasil diputus (Logout).", "success");
    };
  }
}

/**
 * 6. Order Flow (Voucher vs Paket Rumah)
 */
function initOrderFlow() {
  const orderModal = document.getElementById("order-modal");
  const orderButtons = document.querySelectorAll(".btn-order-package");
  const modalClose = document.getElementById("close-order-modal");
  const orderForm = document.getElementById("order-form");
  const addressGroup = document.getElementById("address-field-group");
  const addressInput = document.getElementById("cust-address");
  const modalTitle = document.getElementById("order-modal-title");

  const stepForm = document.getElementById("order-step-form");
  const stepQris = document.getElementById("order-step-qris");
  const stepReceipt = document.getElementById("order-step-receipt");

  if (!orderModal) return;

  orderButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const pkgName = btn.getAttribute("data-package");
      const pkgPrice = parseInt(btn.getAttribute("data-price"), 10) || 5000;
      const pkgSpeed = btn.getAttribute("data-speed") || "10 Mbps";

      // Cek apakah produk yang dibeli adalah VOUCHER atau PAKET RUMAH
      const isVoucher = pkgName.toLowerCase().includes("voucher");

      currentOrder = {
        package: pkgName,
        price: pkgPrice,
        speed: pkgSpeed,
        isVoucher: isVoucher,
        invId: `INV-${new Date().getFullYear()}${String(new Date().getMonth()+1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
        uniqueCode: Math.floor(Math.random() * 800) + 100,
        // Generate voucher code berawalan GAN-
        generatedVoucher: generateVoucherCode(pkgName)
      };

      stepForm.classList.remove("hidden");
      stepQris.classList.add("hidden");
      stepReceipt.classList.add("hidden");

      // Sesuaikan judul dan input alamat
      if (isVoucher) {
        if (modalTitle) modalTitle.textContent = "Beli Voucher Hotspot Kilat";
        if (addressGroup) addressGroup.style.display = "none";
        if (addressInput) addressInput.removeAttribute("required");
      } else {
        if (modalTitle) modalTitle.textContent = "Formulir Pemasangan Internet Rumah";
        if (addressGroup) addressGroup.style.display = "block";
        if (addressInput) addressInput.setAttribute("required", "true");
      }

      document.getElementById("order-pkg-display").value = `${pkgName} (${pkgSpeed}) - Rp ${pkgPrice.toLocaleString("id-ID")}`;
      orderModal.classList.add("active");
    });
  });

  if (modalClose) {
    modalClose.addEventListener("click", () => {
      orderModal.classList.remove("active");
      if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);
    });
  }

  // Radio button styling
  const paymentCards = document.querySelectorAll(".payment-method-card");
  paymentCards.forEach(card => {
    card.addEventListener("click", () => {
      paymentCards.forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");
      const radio = card.querySelector("input[type='radio']");
      if (radio) radio.checked = true;
    });
  });

  if (orderForm) {
    orderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("cust-name").value.trim();
      const phone = document.getElementById("cust-phone").value.trim();
      const address = currentOrder.isVoucher ? "-" : (addressInput?.value.trim() || "-");
      const method = document.querySelector("input[name='payment_method']:checked")?.value || "qris";

      if (!name || !phone) {
        showToast("Harap isi Nama dan Nomor WhatsApp Anda.", "error");
        return;
      }

      if (!currentOrder.isVoucher && (!address || address === "-")) {
        showToast("Harap isi Alamat Pemasangan Rumah Anda.", "error");
        return;
      }

      currentOrder.name = name;
      currentOrder.phone = phone;
      currentOrder.address = address;
      currentOrder.paymentMethod = method;
      currentOrder.totalAmount = currentOrder.price + (method === "qris" ? currentOrder.uniqueCode : 0);

      if (method === "whatsapp") {
        currentOrder.status = "Menunggu Pembayaran / Pemasangan";
        openCustomerWhatsApp(currentOrder);
        renderReceiptView(currentOrder);
      } else {
        renderQrisView(currentOrder);
      }
    });
  }

  // Simulator QRIS Success
  const btnSimPaySuccess = document.getElementById("btn-sim-pay-success");
  if (btnSimPaySuccess) {
    btnSimPaySuccess.addEventListener("click", () => {
      btnSimPaySuccess.textContent = "⏳ Memverifikasi Pembayaran...";
      btnSimPaySuccess.disabled = true;

      setTimeout(() => {
        if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);
        currentOrder.status = "LUNAS (PAID)";
        showToast("Pembayaran QRIS Berhasil! Kode voucher terbit.", "success");
        renderReceiptView(currentOrder);

        // OTOMATIS KIRIM NOTIFIKASI KE WHATSAPP PEMILIK
        setTimeout(() => {
          openOwnerNotificationWhatsApp(currentOrder);
          showToast("🔔 Notifikasi penjualan voucher otomatis dibuka ke WhatsApp Pemilik!", "success");
        }, 700);
      }, 1000);
    });
  }

  // Tombol Salin Kode Voucher di Tanda Terima
  const btnCopyVoucher = document.getElementById("btn-copy-voucher-code");
  if (btnCopyVoucher) {
    btnCopyVoucher.addEventListener("click", () => {
      if (currentOrder && currentOrder.generatedVoucher) {
        navigator.clipboard.writeText(currentOrder.generatedVoucher);
        showToast(`Kode ${currentOrder.generatedVoucher} disalin!`, "success");
      }
    });
  }

  // Tombol Gunakan Kode & Login Otomatis
  const btnAutoUseVoucher = document.getElementById("btn-auto-use-voucher");
  if (btnAutoUseVoucher) {
    btnAutoUseVoucher.addEventListener("click", () => {
      if (currentOrder && currentOrder.generatedVoucher) {
        const usernameInput = document.getElementById("username");
        if (usernameInput) {
          usernameInput.value = currentOrder.generatedVoucher;
        }
        orderModal.classList.remove("active");
        showToast(`Kode ${currentOrder.generatedVoucher} dimasukkan ke form login!`, "success");
        // Trigger login
        setTimeout(() => {
          document.getElementById("btn-submit-login")?.click();
        }, 400);
      }
    });
  }

  // Tombol Kirim Notifikasi Penjualan ke WhatsApp Pemilik
  const btnSendOwnerWa = document.getElementById("btn-send-owner-wa");
  if (btnSendOwnerWa) {
    btnSendOwnerWa.addEventListener("click", () => {
      if (currentOrder) {
        openOwnerNotificationWhatsApp(currentOrder);
      }
    });
  }
}

function generateVoucherCode(pkgName) {
  const letters = ['A','B','C','D','E','F','G','H','J','K','L','M','N','P','R','S','T','V','W','X','Y','Z'];
  const rndL = letters[Math.floor(Math.random() * letters.length)];
  const rndNum = Math.floor(1000 + Math.random() * 9000);
  const rndTail = Math.floor(10 + Math.random() * 90);
  return `GAN-${rndNum}-${rndL}${rndTail}`;
}

function renderQrisView(order) {
  const stepForm = document.getElementById("order-step-form");
  const stepQris = document.getElementById("order-step-qris");
  const stepReceipt = document.getElementById("order-step-receipt");

  stepForm.classList.add("hidden");
  stepQris.classList.remove("hidden");
  stepReceipt.classList.add("hidden");

  document.getElementById("qris-inv-id").textContent = order.invId;
  document.getElementById("qris-nominal").textContent = `Rp ${order.totalAmount.toLocaleString("id-ID")}`;

  const simBtn = document.getElementById("btn-sim-pay-success");
  if (simBtn) {
    simBtn.textContent = "⚡ Simulasikan Pembayaran Berhasil";
    simBtn.disabled = false;
  }

  let remainingSeconds = 15 * 60;
  const timerEl = document.getElementById("qris-timer-text");
  if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);

  qrisCountdownInterval = setInterval(() => {
    remainingSeconds--;
    if (remainingSeconds <= 0) {
      clearInterval(qrisCountdownInterval);
      if (timerEl) timerEl.textContent = "00:00 (Kedaluwarsa)";
      return;
    }
    const mins = Math.floor(remainingSeconds / 60).toString().padStart(2, "0");
    const secs = (remainingSeconds % 60).toString().padStart(2, "0");
    if (timerEl) timerEl.textContent = `${mins}:${secs}`;
  }, 1000);
}

function renderReceiptView(order) {
  const stepForm = document.getElementById("order-step-form");
  const stepQris = document.getElementById("order-step-qris");
  const stepReceipt = document.getElementById("order-step-receipt");

  stepForm.classList.add("hidden");
  stepQris.classList.add("hidden");
  stepReceipt.classList.remove("hidden");

  document.getElementById("receipt-inv").textContent = order.invId;
  document.getElementById("receipt-name").textContent = order.name;
  document.getElementById("receipt-pkg").textContent = `${order.package} (${order.speed})`;
  document.getElementById("receipt-total").textContent = `Rp ${order.totalAmount.toLocaleString("id-ID")}`;
  document.getElementById("receipt-status").textContent = order.status || "LUNAS (PAID)";

  // Tampilkan Kartu Voucher jika produk yang dibeli adalah voucher
  const voucherTicketCard = document.getElementById("receipt-voucher-card");
  const voucherCodeDisplay = document.getElementById("receipt-voucher-code");
  const voucherValidity = document.getElementById("receipt-voucher-validity");
  const voucherSpeed = document.getElementById("receipt-voucher-speed");

  if (order.isVoucher && voucherTicketCard) {
    voucherTicketCard.classList.remove("hidden");
    if (voucherCodeDisplay) voucherCodeDisplay.textContent = order.generatedVoucher;
    if (voucherValidity) voucherValidity.textContent = order.package.replace("Voucher Hotspot ", "");
    if (voucherSpeed) voucherSpeed.textContent = order.speed;
  } else if (voucherTicketCard) {
    voucherTicketCard.classList.add("hidden");
  }
}

/**
 * Notifikasi ke Pemilik / Admin saat Voucher Terjual
 */
function openOwnerNotificationWhatsApp(order) {
  const timeNow = new Date().toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short"
  });

  const message = `🔔 *NOTIFIKASI VOUCHER TERJUAL - ${CONFIG.brandName.toUpperCase()}* 🔔

Halo Pemilik / Admin, ada transaksi voucher berhasil:
━━━━━━━━━━━━━━━━━━━━
📄 *No. Invoice:* ${order.invId}
👤 *Pembeli:* ${order.name}
📱 *No. WhatsApp:* ${order.phone}
🎫 *Paket:* ${order.package} (${order.speed})
🔑 *KODE VOUCHER:* ${order.generatedVoucher}
💰 *Total Diterima:* Rp ${order.totalAmount.toLocaleString("id-ID")}
💳 *Metode:* ${order.paymentMethod.toUpperCase()} (${order.status || 'LUNAS'})
⏰ *Waktu:* ${timeNow} WIB
━━━━━━━━━━━━━━━━━━━━
✅ Voucher telah otomatis diterbitkan dan siap dipakai oleh pembeli di sistem MikroTik.`;

  const waUrl = `https://wa.me/${CONFIG.csWhatsApp}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, "_blank");
}

function openCustomerWhatsApp(order) {
  const message = `Halo Admin *${CONFIG.brandName}*, saya ingin konfirmasi pesanan:

📄 *No. Invoice:* ${order.invId}
👤 *Nama:* ${order.name}
📱 *WhatsApp:* ${order.phone}
${order.isVoucher ? '' : `📍 *Alamat:* ${order.address}\n`}
📦 *Paket:* ${order.package}
💰 *Total:* Rp ${order.totalAmount.toLocaleString("id-ID")}
💳 *Metode:* ${order.paymentMethod.toUpperCase()}

Mohon panduan aktivasi/pemasangannya. Terima kasih!`;

  const waUrl = `https://wa.me/${CONFIG.csWhatsApp}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, "_blank");
}

function showToast(msg, type = "success") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : "toast-success"}`;
  toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span> <span>${msg}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function closeAllModals() {
  document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("active"));
  if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);
  if (statusUptimeInterval) clearInterval(statusUptimeInterval);
}
