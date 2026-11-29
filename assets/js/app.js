/**
 * NetRumah Fiber - MikroTik Hotspot & Interactive Commercial Engine
 * Version: 2.4.0 (Zero-Dependency Vanilla JS)
 * Features:
 * - Smart MikroTik vs Live Demo / Sandbox Auto-Detection
 * - Hotspot Login Authentication (PAP/CHAP & Voucher-mode)
 * - Simulated RouterOS Status Dashboard with live counter
 * - Interactive Monthly Package Checkout (QRIS / VA / WhatsApp Admin)
 * - Self-contained QR & Receipt generator
 */

const CONFIG = {
  brandName: "NetRumah Fiber",
  tagline: "Internet Rumah Cepat, Stabil & Tanpa FUP",
  csWhatsApp: "6281234567890", // Format: 628...
  csEmail: "bantuan@netrumah.id",
  coverageArea: "Perumahan Griya Asri, Grand Harmoni & Sekitarnya",
  demoCredentials: {
    username: "demo",
    password: "demo",
    voucher: "VOUCHER10M"
  }
};

// Global state
let currentOrder = null;
let qrisCountdownInterval = null;
let statusUptimeInterval = null;
let uptimeSeconds = 120; // default initial uptime for demo
let totalBytesIn = 142589000;
let totalBytesOut = 32890000;

document.addEventListener("DOMContentLoaded", () => {
  initEnvironment();
  initTabs();
  initLoginForm();
  initOrderFlow();
  initDemoControls();
});

/**
 * 1. Environment Detection (MikroTik Live vs Browser Sandbox)
 */
function initEnvironment() {
  const loginForm = document.getElementById("login-form");
  const actionAttr = loginForm ? loginForm.getAttribute("action") : "";
  
  // MikroTik replaces $(link-login-only) on serve. If string still contains '$' or empty/hash, it's Demo Mode!
  const isDemo = !actionAttr || actionAttr.includes("$(") || actionAttr === "#" || window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname.includes("github.io") || window.location.hostname.includes("vercel.app") || window.location.hostname.includes("netlify.app");

  window.IS_DEMO_MODE = isDemo;
  const demoBanner = document.getElementById("demo-banner");

  if (isDemo) {
    if (demoBanner) demoBanner.classList.remove("hidden");
    console.info("%c[NetRumah Fiber] Mode Sandbox / Live Demo Aktif.", "color: #10b981; font-weight: bold; font-size: 14px;");
  } else {
    if (demoBanner) demoBanner.classList.add("hidden");
    console.info("%c[NetRumah Fiber] Terhubung ke RouterOS MikroTik fisik.", "color: #2563eb; font-weight: bold; font-size: 14px;");
  }

  // Bind WhatsApp numbers dynamically
  document.querySelectorAll(".cs-phone-link").forEach(el => {
    el.setAttribute("href", `https://wa.me/${CONFIG.csWhatsApp}`);
    el.textContent = `+${CONFIG.csWhatsApp.slice(0, 2)} ${CONFIG.csWhatsApp.slice(2, 5)}-${CONFIG.csWhatsApp.slice(5, 9)}-${CONFIG.csWhatsApp.slice(9)}`;
  });
}

/**
 * 2. Tab Navigation (Member Login vs Voucher Code)
 */
function initTabs() {
  const tabMember = document.getElementById("tab-member");
  const tabVoucher = document.getElementById("tab-voucher");
  const passwordGroup = document.getElementById("password-group");
  const usernameLabel = document.getElementById("username-label");
  const usernameInput = document.getElementById("username");
  const loginModeInput = document.getElementById("login-mode");

  if (!tabMember || !tabVoucher) return;

  tabMember.addEventListener("click", () => {
    tabMember.classList.add("active");
    tabVoucher.classList.remove("active");
    passwordGroup.style.display = "block";
    usernameLabel.textContent = "Username / ID Pelanggan";
    usernameInput.placeholder = "Masukkan username Anda";
    if (loginModeInput) loginModeInput.value = "member";
  });

  tabVoucher.addEventListener("click", () => {
    tabVoucher.classList.add("active");
    tabMember.classList.remove("active");
    passwordGroup.style.display = "none";
    usernameLabel.textContent = "Kode Voucher";
    usernameInput.placeholder = "Contoh: VIP24JAM / PROMO10";
    if (loginModeInput) loginModeInput.value = "voucher";
  });
}

/**
 * 3. Hotspot Login Submission & Demo Interception
 */
function initLoginForm() {
  const form = document.getElementById("login-form");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("error-alert-box");
  const errorMsg = document.getElementById("error-message");

  if (!form) return;

  // Toggle password visibility
  const toggleBtn = document.getElementById("toggle-password");
  if (toggleBtn && passwordInput) {
    toggleBtn.addEventListener("click", () => {
      const type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
      passwordInput.setAttribute("type", type);
      toggleBtn.innerHTML = type === "password" ? getEyeIcon() : getEyeOffIcon();
    });
  }

  form.addEventListener("submit", (e) => {
    const isVoucherMode = document.getElementById("login-mode")?.value === "voucher";
    
    // In MikroTik voucher mode, password is often set equal to username automatically
    if (isVoucherMode && passwordInput && !passwordInput.value) {
      passwordInput.value = usernameInput.value;
    }

    if (window.IS_DEMO_MODE) {
      e.preventDefault(); // Intercept submit in sandbox mode
      const user = usernameInput.value.trim();
      const pass = passwordInput.value.trim();

      // Check credentials in demo
      if (!user) {
        showError("Silakan masukkan Username atau Kode Voucher Anda.");
        return;
      }

      // Valid demo credentials
      if (
        (user.toLowerCase() === CONFIG.demoCredentials.username && pass === CONFIG.demoCredentials.password) ||
        user.toUpperCase() === CONFIG.demoCredentials.voucher ||
        user.toLowerCase() === "admin"
      ) {
        hideError();
        showToast("Login Berhasil! Mengalihkan ke status sesi...", "success");
        setTimeout(() => {
          showSimulatedStatusModal(user, isVoucherMode ? "Voucher Hotspot" : "Member Bulanan");
        }, 600);
      } else {
        showError("Gagal terhubung: Invalid username or password.");
        showToast("Kredensial salah! Gunakan tombol 'Kredensial Demo' di bar atas.", "error");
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
 * 4. Live Demo Sandbox Controls
 */
function initDemoControls() {
  const btnFillDemo = document.getElementById("btn-fill-demo");
  const btnSimError = document.getElementById("btn-sim-error");
  const btnResetDemo = document.getElementById("btn-reset-demo");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("error-alert-box");
  const errorMsg = document.getElementById("error-message");

  if (btnFillDemo) {
    btnFillDemo.addEventListener("click", () => {
      document.getElementById("tab-member")?.click();
      if (usernameInput) usernameInput.value = CONFIG.demoCredentials.username;
      if (passwordInput) passwordInput.value = CONFIG.demoCredentials.password;
      if (errorBox) errorBox.classList.add("hidden");
      showToast("Kredensial demo terisi (demo / demo)", "success");
    });
  }

  if (btnSimError) {
    btnSimError.addEventListener("click", () => {
      if (errorBox && errorMsg) {
        errorMsg.textContent = "MikroTik Error: user <tamu-01> not found / password incorrect.";
        errorBox.classList.remove("hidden");
      }
      showToast("Simulasi error MikroTik berhasil dipicu.", "error");
    });
  }

  if (btnResetDemo) {
    btnResetDemo.addEventListener("click", () => {
      if (usernameInput) usernameInput.value = "";
      if (passwordInput) passwordInput.value = "";
      if (errorBox) errorBox.classList.add("hidden");
      closeAllModals();
      showToast("Sandbox demo direset.", "success");
    });
  }
}

/**
 * 5. Simulated Status Modal (RouterOS Session Viewer)
 */
function showSimulatedStatusModal(username, profileType) {
  const modal = document.getElementById("status-modal");
  if (!modal) return;

  document.getElementById("status-username").textContent = username;
  document.getElementById("status-profile").textContent = profileType;
  document.getElementById("status-ip").textContent = "192.168.88.245";
  document.getElementById("status-mac").textContent = "DC:2C:6E:71:B2:90";

  // Start live counter simulation
  if (statusUptimeInterval) clearInterval(statusUptimeInterval);
  statusUptimeInterval = setInterval(() => {
    uptimeSeconds++;
    totalBytesIn += Math.floor(Math.random() * 850000) + 120000;
    totalBytesOut += Math.floor(Math.random() * 150000) + 30000;

    const hours = Math.floor(uptimeSeconds / 3600).toString().padStart(2, "0");
    const mins = Math.floor((uptimeSeconds % 3600) / 60).toString().padStart(2, "0");
    const secs = (uptimeSeconds % 60).toString().padStart(2, "0");
    
    const uptimeEl = document.getElementById("status-uptime");
    if (uptimeEl) uptimeEl.textContent = `${hours}:${mins}:${secs}`;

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
 * 6. Interactive Monthly Package Order Flow & Checkout
 */
function initOrderFlow() {
  const orderModal = document.getElementById("order-modal");
  const orderButtons = document.querySelectorAll(".btn-order-package");
  const modalClose = document.getElementById("close-order-modal");
  const orderForm = document.getElementById("order-form");

  // Step containers
  const stepForm = document.getElementById("order-step-form");
  const stepQris = document.getElementById("order-step-qris");
  const stepReceipt = document.getElementById("order-step-receipt");

  if (!orderModal) return;

  // Open modal on package CTA click
  orderButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const pkgName = btn.getAttribute("data-package");
      const pkgPrice = parseInt(btn.getAttribute("data-price"), 10) || 150000;
      const pkgSpeed = btn.getAttribute("data-speed") || "10 Mbps";

      currentOrder = {
        package: pkgName,
        price: pkgPrice,
        speed: pkgSpeed,
        invId: `INV-${new Date().getFullYear()}${String(new Date().getMonth()+1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
        uniqueCode: Math.floor(Math.random() * 800) + 100
      };

      // Reset modal views
      stepForm.classList.remove("hidden");
      stepQris.classList.add("hidden");
      stepReceipt.classList.add("hidden");

      document.getElementById("order-pkg-display").value = `${pkgName} (${pkgSpeed}) - Rp ${pkgPrice.toLocaleString("id-ID")}/bln`;
      orderModal.classList.add("active");
    });
  });

  // Close modal
  if (modalClose) {
    modalClose.addEventListener("click", () => {
      orderModal.classList.remove("active");
      if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);
    });
  }

  // Handle Radio Card styling
  const paymentCards = document.querySelectorAll(".payment-method-card");
  paymentCards.forEach(card => {
    card.addEventListener("click", () => {
      paymentCards.forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");
      const radio = card.querySelector("input[type='radio']");
      if (radio) radio.checked = true;
    });
  });

  // Handle Order Submit
  if (orderForm) {
    orderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const customerName = document.getElementById("cust-name").value.trim();
      const customerPhone = document.getElementById("cust-phone").value.trim();
      const customerAddress = document.getElementById("cust-address").value.trim();
      const paymentMethod = document.querySelector("input[name='payment_method']:checked")?.value || "qris";

      if (!customerName || !customerPhone || !customerAddress) {
        showToast("Harap isi semua bidang formulir pemesanan.", "error");
        return;
      }

      currentOrder.name = customerName;
      currentOrder.phone = customerPhone;
      currentOrder.address = customerAddress;
      currentOrder.paymentMethod = paymentMethod;
      currentOrder.totalAmount = currentOrder.price + (paymentMethod === "qris" ? currentOrder.uniqueCode : 0);

      if (paymentMethod === "whatsapp") {
        // Direct WhatsApp Redirect
        openWhatsAppOrder(currentOrder);
        renderReceiptView(currentOrder);
      } else if (paymentMethod === "qris") {
        // Show QRIS interactive simulation
        renderQrisView(currentOrder);
      } else {
        // Virtual Account Simulation
        renderVaView(currentOrder);
      }
    });
  }

  // Simulate Payment Success Trigger
  const btnSimPaySuccess = document.getElementById("btn-sim-pay-success");
  if (btnSimPaySuccess) {
    btnSimPaySuccess.addEventListener("click", () => {
      btnSimPaySuccess.textContent = "⏳ Memverifikasi Pembayaran QRIS...";
      btnSimPaySuccess.disabled = true;

      setTimeout(() => {
        if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);
        currentOrder.status = "LUNAS (PAID)";
        currentOrder.paidAt = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        showToast("Pembayaran QRIS Berhasil Diverifikasi!", "success");
        renderReceiptView(currentOrder);
      }, 1000);
    });
  }

  // Send WhatsApp proof button inside receipt
  const btnSendReceiptWa = document.getElementById("btn-send-receipt-wa");
  if (btnSendReceiptWa) {
    btnSendReceiptWa.addEventListener("click", () => {
      if (currentOrder) openWhatsAppOrder(currentOrder);
    });
  }
}

/**
 * 7. QRIS Interactive Display
 */
function renderQrisView(order) {
  const stepForm = document.getElementById("order-step-form");
  const stepQris = document.getElementById("order-step-qris");
  const stepReceipt = document.getElementById("order-step-receipt");

  stepForm.classList.add("hidden");
  stepQris.classList.remove("hidden");
  stepReceipt.classList.add("hidden");

  document.getElementById("qris-inv-id").textContent = order.invId;
  document.getElementById("qris-nominal").textContent = `Rp ${order.totalAmount.toLocaleString("id-ID")}`;
  document.getElementById("qris-package-name").textContent = order.package;

  // Reset simulation button
  const simBtn = document.getElementById("btn-sim-pay-success");
  if (simBtn) {
    simBtn.textContent = "⚡ Simulasikan Pembayaran Berhasil";
    simBtn.disabled = false;
  }

  // 15-Minute Countdown
  let remainingSeconds = 15 * 60;
  const timerEl = document.getElementById("qris-timer-text");
  if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);

  qrisCountdownInterval = setInterval(() => {
    remainingSeconds--;
    if (remainingSeconds <= 0) {
      clearInterval(qrisCountdownInterval);
      if (timerEl) timerEl.textContent = "Waktu Habis (Kedaluwarsa)";
      return;
    }
    const mins = Math.floor(remainingSeconds / 60).toString().padStart(2, "0");
    const secs = (remainingSeconds % 60).toString().padStart(2, "0");
    if (timerEl) timerEl.textContent = `${mins}:${secs}`;
  }, 1000);
}

/**
 * 8. Virtual Account Display
 */
function renderVaView(order) {
  renderQrisView(order);
  // Enhance QRIS view with VA instructions
  document.getElementById("qris-package-name").textContent = `${order.package} (Virtual Account Mandiri/BCA: 88029${order.phone.slice(-6)})`;
}

/**
 * 9. Digital Receipt & Confirmation View
 */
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
  document.getElementById("receipt-method").textContent = order.paymentMethod.toUpperCase();
  document.getElementById("receipt-status").textContent = order.status || "Menunggu Konfirmasi";
}

/**
 * 10. WhatsApp Formatter & Direct Order Link
 */
function openWhatsAppOrder(order) {
  const message = `Halo Admin *${CONFIG.brandName}*, saya ingin konfirmasi pendaftaran langganan internet:

📄 *No. Invoice:* ${order.invId}
👤 *Nama Pelanggan:* ${order.name}
📱 *No. WhatsApp:* ${order.phone}
📍 *Alamat Pasang:* ${order.address}

📦 *Paket Terpilih:* ${order.package} (${order.speed})
💰 *Total Tagihan:* Rp ${order.totalAmount.toLocaleString("id-ID")}
💳 *Metode Pembayaran:* ${order.paymentMethod.toUpperCase()}
STATUS: ${order.status ? '✅ ' + order.status : 'Menunggu Pemasangan'}

Mohon informasi jadwal instalasi kabel & survei teknisi ke lokasi saya. Terima kasih!`;

  const waUrl = `https://wa.me/${CONFIG.csWhatsApp}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, "_blank");
}

/**
 * Utilities & Micro-Components
 */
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
    toast.style.transform = "translateX(50px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function closeAllModals() {
  document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("active"));
  if (qrisCountdownInterval) clearInterval(qrisCountdownInterval);
  if (statusUptimeInterval) clearInterval(statusUptimeInterval);
}

function getEyeIcon() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
}

function getEyeOffIcon() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
}
