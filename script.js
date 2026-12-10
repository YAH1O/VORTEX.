
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

function requireElements(ids) {
  const missing = ids.filter(id => !$(id));
  if (missing.length) {
    console.warn("VORTEX: HTML ichida topilmadi:", missing.join(", "));
  }
}

requireElements([
  "themeButton", "adminButton", "closeModal", "loginForm", "adminName",
  "adminPassword", "loginMessage", "logoutButton", "adminPanel",
  "closeProductModal", "closeOrderModal", "productList", "productCount",
  "productDetailContent", "orderForm", "orderProductId", "orderProductInfo",
  "orderStatus", "orderName", "orderAddress", "orderPhone", "orderTelegram",
  "productForm", "productImage1", "productImage2", "productImage3",
  "productName", "productPrice", "productAdvantages", "productStatus",
  "adminProductList", "adminOrderList", "complaintList", "complaintForm",
  "complaintName", "complaintText", "complaintMessage", "chatMessages",
  "chatForm", "chatName", "chatText", "chatStatus"
]);

let products = [];
let currentProduct = null;
let isAdmin = false;
let currentSession = null;

const STORAGE_BUCKET = "product-images";

// MATNLARNI XAVFSIZ CHIQARISH
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function money(value) {
  return Number(value || 0).toLocaleString("uz-UZ") + " so‘m";
}

function show(id) {
  const el = $(id);
  if (el) el.style.display = "flex";
}

function hide(id) {
  const el = $(id);
  if (el) el.style.display = "none";
}

// KUN / TUN REJIMI
function setTheme(mode) {
  const light = mode === "light";

  document.body.classList.toggle("light-mode", light);

  const themeButton = $("themeButton");
  if (themeButton) themeButton.textContent = light ? "🌙" : "☀️";

  localStorage.setItem("vortex-theme", light ? "light" : "dark");
}

setTheme(localStorage.getItem("vortex-theme") || "dark");

$("themeButton")?.addEventListener("click", () => {
  const light = document.body.classList.contains("light-mode");
  setTheme(light ? "dark" : "light");
});

// ADMIN OYNASI
$("adminButton")?.addEventListener("click", () => {
  $("loginMessage").textContent = "";
  show("loginModal");
});

$("closeModal")?.addEventListener("click", () => hide("loginModal"));

// ADMIN LOGIN
$("loginForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const email = $("adminName").value.trim();
  const password = $("adminPassword").value;

  $("loginMessage").textContent = "Tekshirilmoqda...";

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    $("loginMessage").textContent = "Admin nomi yoki parol noto‘g‘ri!";
    console.error(error);
    return;
  }

  currentSession = data.session;
  isAdmin = true;

  hide("loginModal");
  $("adminPanel").style.display = "block";
  $("adminPanel").scrollIntoView({ behavior: "smooth" });

  $("loginForm").reset();
  await loadAdminData();
});

// ADMIN CHIQISH
$("logoutButton")?.addEventListener("click", async () => {
  await supabase.auth.signOut();

  isAdmin = false;
  currentSession = null;
  $("adminPanel").style.display = "none";
});

// ADMIN HOLATINI TEKSHIRISH
async function checkAdminSession() {
  const { data } = await supabase.auth.getSession();

  currentSession = data.session;
  isAdmin = !!currentSession;

  if (isAdmin) {
    $("adminPanel").style.display = "block";
    await loadAdminData();
  } else {
    $("adminPanel").style.display = "none";
  }
}

// MODALLAR
$("closeProductModal")?.addEventListener("click", () => hide("productModal"));
$("closeOrderModal")?.addEventListener("click", () => hide("orderModal"));

window.addEventListener("click", e => {
  ["loginModal", "productModal", "orderModal"].forEach(id => {
    if (e.target === $(id)) hide(id);
  });
});

// MAHSULOTLARNI YUKLASH
async function loadProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    $("productList").textContent = "Mahsulotlarni yuklashda xatolik!";
    console.error(error);
    return;
  }

  products = data || [];
  renderProducts();
}

// MAHSULOTLAR RO‘YXATI
function renderProducts() {
  $("productCount").textContent = products.length;

  if (!products.length) {
    $("productList").textContent = "Hozircha mahsulotlar mavjud emas.";
    return;
  }

  $("productList").innerHTML = products.map(p => `
    <article class="product-card">
      <img
        src="${safe(p.image1 || "")}"
        alt="${safe(p.name)}"
        loading="lazy"
      >

      <div class="product-info">
        <h3>${safe(p.name)}</h3>
        <p>${money(p.price)}</p>

        <button class="buy-button" type="button" data-detail="${safe(p.id)}">
          SOTIB OLISH
        </button>
      </div>
    </article>
  `).join("");

  $("productList").querySelectorAll("[data-detail]").forEach(btn => {
    btn.addEventListener("click", () => showProduct(btn.dataset.detail));
  });
}

// MAHSULOT BATAFSIL
function showProduct(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  currentProduct = p;

  const images = [p.image1, p.image2, p.image3].filter(Boolean);
  const firstImage = images[0] || "";

  $("productDetailContent").innerHTML = `
    <p class="tag">VORTEX STORE / MAHSULOT</p>

    <div class="detail-layout">
      <div class="detail-gallery">
        <img
          id="mainProductImage"
          class="main-product-image"
          src="${safe(firstImage)}"
          alt="${safe(p.name)}"
        >

        <div class="detail-thumbnails">
          ${images.map((url, index) => `
            <img
              src="${safe(url)}"
              alt="Mahsulot rasmi ${index + 1}"
              class="${index === 0 ? "active" : ""}"
              data-image="${index}"
            >
          `).join("")}
        </div>
      </div>

      <div class="detail-information">
        <h2>${safe(p.name)}</h2>
        <p class="detail-availability">MAVJUD</p>
        <h3 class="detail-price">${money(p.price)}</h3>

        <button id="detailBuyButton" type="button">
          SOTIB OLISH
        </button>

        <div class="detail-advantages">
          <h3>MAHSULOT AFZALLIKLARI</h3>
          <p>${safe(p.advantages || "Ma'lumot mavjud emas.")}</p>
        </div>
      </div>
    </div>
  `;

  $("productDetailContent").querySelectorAll("[data-image]").forEach(img => {
    img.addEventListener("click", () => {
      const index = Number(img.dataset.image);

      $("mainProductImage").src = images[index];

      $("productDetailContent")
        .querySelectorAll("[data-image]")
        .forEach(item => item.classList.remove("active"));

      img.classList.add("active");
    });
  });

  $("detailBuyButton")?.addEventListener("click", () => openOrder(p));

  show("productModal");
}

// BUYURTMA OYNASI
function openOrder(p) {
  currentProduct = p;

  $("orderProductId").value = p.id;
  $("orderProductInfo").innerHTML = `
    <h3>${safe(p.name)}</h3>
    <p>${money(p.price)}</p>
  `;

  $("orderStatus").textContent = "";

  hide("productModal");
  show("orderModal");
}

// BUYURTMA YUBORISH
$("orderForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!currentProduct || !currentProduct.id) {
    alert("Mahsulot tanlanmagan!");
    return;
  }

  $("orderStatus").textContent = "Yuborilmoqda...";

  try {
    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id, name, price")
      .eq("id", currentProduct.id)
      .single();

    if (productError) throw productError;

    const productPrice = Number(product?.price);

    if (!Number.isFinite(productPrice) || productPrice <= 0) {
      throw new Error("Mahsulot narxi bazada topilmadi. Admin paneldan narxini tekshiring.");
    }

    const order = {
      product_id: product.id,
      product_name: product.name,
      product_price: productPrice,
      customer_name: $("orderName").value.trim(),
      address: $("orderAddress").value.trim(),
      phone: $("orderPhone").value.trim(),
      telegram: $("orderTelegram").value.trim()
    };

    console.log("YUBORILAYOTGAN BUYURTMA:", order);

    const { error } = await supabase
      .from("orders")
      .insert(order);

    if (error) throw error;

    $("orderStatus").textContent = "BUYURTMA MUVAFFAQIYATLI YUBORILDI!";

    $("orderForm").reset();
    currentProduct = null;

    if (isAdmin) await loadAdminData();

  } catch (error) {
    const msg = [
      error.message,
      error.details,
      error.hint,
      error.code
    ].filter(Boolean).join(" | ");

    $("orderStatus").textContent = "XATOLIK: " + msg;
    alert("BUYURTMA XATOSI: " + msg);
    console.error("ORDER ERROR:", error);
  }
});

// RASM YUKLASH
async function uploadImage(file) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("Faqat rasm fayllarini yuklash mumkin.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Rasm hajmi 5 MB dan oshmasligi kerak.");
  }

  const extension = file.name.split(".").pop().toLowerCase();
  const path = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: false });

  if (error) throw error;

  const { data } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

// ADMIN MAHSULOT QO‘SHISH
$("productForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!isAdmin) return;

  $("productStatus").textContent = "Mahsulot qo‘shilmoqda...";

  try {
    const image1 = await uploadImage($("productImage1").files[0]);
    const image2 = await uploadImage($("productImage2").files[0]);
    const image3 = await uploadImage($("productImage3").files[0]);

    if (!image1) {
      throw new Error("Birinchi rasmni tanlang.");
    }

    const product = {
      name: $("productName").value.trim(),
      price: Number($("productPrice").value),
      advantages: $("productAdvantages").value.trim(),
      image1,
      image2,
      image3
    };

    const { error } = await supabase
      .from("products")
      .insert(product);

    if (error) throw error;

    $("productStatus").textContent = "Mahsulot qo‘shildi!";
    $("productForm").reset();

    await loadProducts();
    await loadAdminData();

  } catch (error) {
    $("productStatus").textContent = error.message;
    console.error(error);
  }
});

// ADMIN MA'LUMOTLARI
async function loadAdminData() {
  if (!isAdmin) return;

  // MAHSULOTLAR
  const { data: items, error: itemError } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (itemError) {
    $("adminProductList").textContent = "Mahsulotlarni yuklab bo‘lmadi.";
  } else {
    $("adminProductList").innerHTML = (items || []).map(p => `
      <div class="admin-item">
        <strong>${safe(p.name)}</strong>
        <span>${money(p.price)}</span>
        <button type="button" data-delete-product="${safe(p.id)}">
          O‘CHIRISH
        </button>
      </div>
    `).join("") || "Mahsulotlar yo‘q.";

    $("adminProductList")
      .querySelectorAll("[data-delete-product]")
      .forEach(btn => {
        btn.addEventListener("click", () => {
          deleteProduct(btn.dataset.deleteProduct);
        });
      });
  }

  // BUYURTMALAR
  const { data: orders, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .order("id", { ascending: false });

  $("adminOrderList").innerHTML = orderError
    ? "Buyurtmalarni yuklab bo‘lmadi: " + safe(orderError.message)
    : (orders || []).map(o => `
      <div class="admin-item">
        <strong>${safe(o.product_name)}</strong>
        <p>${money(o.product_price)}</p>
        <p>${safe(o.customer_name)}</p>
        <p>${safe(o.address)}</p>
        <p>${safe(o.phone)}</p>
        <p>${safe(o.telegram)}</p>
        <button type="button" data-delete-order="${safe(o.id)}">
          🗑 O‘CHIRISH
        </button>
      </div>
    `).join("") || "Buyurtmalar yo‘q.";

  $("adminOrderList")
    .querySelectorAll("[data-delete-order]")
    .forEach(btn => {
      btn.addEventListener("click", () => {
        deleteOrder(btn.dataset.deleteOrder);
      });
    });

  // SHIKOYATLAR
  const { data: complaints, error: complaintError } = await supabase
    .from("complaints")
    .select("*")
    .order("id", { ascending: false });

  // TUGMA HAR DOIM KO‘RINADI
  $("complaintList").innerHTML = `
    <button
      type="button"
      id="deleteAllComplaints"
      style="margin-bottom:15px; padding:12px 18px; cursor:pointer;"
    >
      🗑 BARCHA SHIKOYATLARNI O‘CHIRISH
    </button>

    ${
      complaintError
        ? `<p>Shikoyatlarni yuklash xatosi: ${safe(complaintError.message)}</p>`
        : (complaints || []).map(c => `
            <div class="admin-item">
              <strong>${safe(c.name)}</strong>
              <p>${safe(c.message)}</p>
            </div>
          `).join("") || "<p>Shikoyatlar yo‘q.</p>"
    }
  `;

  // BARCHA SHIKOYATLARNI O‘CHIRISH
  $("deleteAllComplaints")?.addEventListener("click", async () => {
    if (!isAdmin) return;

    if (!confirm("BARCHA SHIKOYATLAR O‘CHIRILSINMI?")) return;

    const button = $("deleteAllComplaints");
    button.disabled = true;
    button.textContent = "O‘CHIRILMOQDA...";

    const { error } = await supabase
      .from("complaints")
      .delete()
      .not("id", "is", null);

    if (error) {
      alert("Shikoyatlarni o‘chirish xatosi: " + error.message);
      console.error("COMPLAINT DELETE ERROR:", error);
      await loadAdminData();
      return;
    }

    alert("Barcha shikoyatlar o‘chirildi!");
    await loadAdminData();
  });
}

// MAHSULOT O‘CHIRISH
async function deleteProduct(id) {
  if (!isAdmin || !confirm("Mahsulotni o‘chirmoqchimisiz?")) return;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("O‘chirishda xatolik: " + error.message);
    console.error(error);
    return;
  }

  await loadProducts();
  await loadAdminData();
}

// BUYURTMANI O‘CHIRISH
async function deleteOrder(id) {
  if (!isAdmin || !confirm("Bu buyurtmani o‘chirmoqchimisiz?")) return;

  const { error } = await supabase
    .from("orders")
    .delete()
    .eq("id", id);

  if (error) {
    alert("O‘chirishda xatolik: " + error.message);
    console.error(error);
    return;
  }

  alert("Buyurtma o‘chirildi!");
  await loadAdminData();
}

// SHIKOYAT YUBORISH
$("complaintForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  $("complaintMessage").textContent = "Yuborilmoqda...";

  const { error } = await supabase.from("complaints").insert({
    name: $("complaintName").value.trim(),
    message: $("complaintText").value.trim()
  });

  $("complaintMessage").textContent =
    error ? "Shikoyat yuborilmadi: " + error.message : "Shikoyat yuborildi!";

  if (!error) {
    $("complaintForm").reset();
    if (isAdmin) await loadAdminData();
  }
});

// LIVE CHAT
async function loadChat() {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    console.error("Chat yuklash xatosi:", error);
    return;
  }

  $("chatMessages").innerHTML = (data || []).map(m => `
    <div class="chat-message">
      <strong>${safe(m.name)}</strong>
      <p>${safe(m.message)}</p>
    </div>
  `).join("");

  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

// CHAT XABAR YUBORISH
$("chatForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  $("chatStatus").textContent = "Yuborilmoqda...";

  const { error } = await supabase.from("messages").insert({
    name: $("chatName").value.trim(),
    message: $("chatText").value.trim()
  });

  $("chatStatus").textContent =
    error ? "Xabar yuborilmadi: " + error.message : "Xabar yuborildi!";

  if (!error) {
    $("chatText").value = "";
    await loadChat();
  }
});

// BOSHLANG‘ICH YUKLASH
loadProducts();
loadChat();
checkAdminSession();

setInterval(loadChat, 5000);

setInterval(() => {
  if (isAdmin) loadAdminData();
}, 15000);
