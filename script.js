
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);

let products = [];
let currentProduct = null;
let isAdmin = false;

const ADMIN_NAME = "ADMIN-YAHYO";
const ADMIN_PASSWORD = "A9638686a";
const STORAGE_BUCKET = "product-images";

// XAVFSIZ MATN
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#039;"
  })[c]);
}

function show(id) {
  $(id).style.display = "flex";
}

function hide(id) {
  $(id).style.display = "none";
}

// ADMIN TUGMASI
$("adminButton").addEventListener("click", () => {
  $("loginMessage").textContent = "";
  show("loginModal");
});

$("closeModal").addEventListener("click", () => hide("loginModal"));

// ADMIN LOGIN
$("loginForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = $("adminName").value.trim();
  const password = $("adminPassword").value;

  if (name === ADMIN_NAME && password === ADMIN_PASSWORD) {
    isAdmin = true;
    hide("loginModal");
    $("adminPanel").style.display = "block";
    $("adminPanel").scrollIntoView({ behavior: "smooth" });
    loadAdminData();
  } else {
    $("loginMessage").textContent = "Admin nomi yoki parol noto‘g‘ri!";
  }
});

// ADMIN CHIQISH
$("logoutButton").addEventListener("click", () => {
  isAdmin = false;
  $("adminPanel").style.display = "none";
});

// MODALLAR
$("closeProductModal").addEventListener("click", () => hide("productModal"));
$("closeOrderModal").addEventListener("click", () => hide("orderModal"));

window.addEventListener("click", e => {
  ["loginModal", "productModal", "orderModal"].forEach(id => {
    if (e.target === $(id)) hide(id);
  });
});

// TUN / KUN
$("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("light-mode");

  const light = document.body.classList.contains("light-mode");
  $("themeButton").textContent = light ? "🌙" : "☀️";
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

function renderProducts() {
  $("productCount").textContent = products.length;

  if (!products.length) {
    $("productList").textContent = "Hozircha mahsulotlar mavjud emas.";
    return;
  }

  $("productList").innerHTML = products.map(p => `
    <article class="product-card">
      <img src="${safe(p.image1 || "")}" alt="${safe(p.name)}">
      <div class="product-info">
        <h3>${safe(p.name)}</h3>
        <p>${Number(p.price).toLocaleString("uz-UZ")} so‘m</p>
        <button class="buy-button" data-detail="${safe(p.id)}">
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

  $("productDetailContent").innerHTML = `
    <p class="tag">PRODUCT DETAILS</p>
    <h2>${safe(p.name)}</h2>

    <div class="detail-images">
      ${images.map(url => `
        <img src="${safe(url)}" alt="${safe(p.name)}">
      `).join("")}
    </div>

    <h3>${Number(p.price).toLocaleString("uz-UZ")} so‘m</h3>

    <h3>MAHSULOT AFZALLIKLARI</h3>
    <p>${safe(p.advantages || "Ma'lumot mavjud emas.")}</p>

    <button id="detailBuyButton">SOTIB OLISH →</button>
  `;

  $("detailBuyButton").addEventListener("click", () => openOrder(p));
  show("productModal");
}

// BUYURTMA OYNASI
function openOrder(p) {
  currentProduct = p;

  $("orderProductId").value = p.id;
  $("orderProductInfo").textContent =
    `${p.name} — ${Number(p.price).toLocaleString("uz-UZ")} so‘m`;

  hide("productModal");
  show("orderModal");
}

// BUYURTMA YUBORISH
$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (!currentProduct) return;

  const order = {
    product_id: currentProduct.id,
    product_name: currentProduct.name,
    customer_name: $("orderName").value.trim(),
    address: $("orderAddress").value.trim(),
    phone: $("orderPhone").value.trim(),
    telegram: $("orderTelegram").value.trim()
  };

  $("orderStatus").textContent = "Yuborilmoqda...";

  const { error } = await supabase.from("orders").insert(order);

  if (error) {
    $("orderStatus").textContent = "Xatolik: buyurtma yuborilmadi.";
    console.error(error);
    return;
  }

  $("orderStatus").textContent = "BUYURTMA MUVAFFAQIYATLI YUBORILDI!";
  $("orderForm").reset();
  currentProduct = null;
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
$("productForm").addEventListener("submit", async e => {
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

  const { data: items, error: itemError } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (!itemError) {
    $("adminProductList").innerHTML = (items || []).map(p => `
      <div class="admin-item">
        <strong>${safe(p.name)}</strong>
        <span>${Number(p.price).toLocaleString("uz-UZ")} so‘m</span>
        <button data-delete-product="${safe(p.id)}">O‘CHIRISH</button>
      </div>
    `).join("");
  }

  $("adminProductList").querySelectorAll("[data-delete-product]").forEach(btn => {
    btn.addEventListener("click", () => deleteProduct(btn.dataset.deleteProduct));
  });

  const { data: orders, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .order("id", { ascending: false });

  $("adminOrderList").innerHTML = orderError
    ? "Buyurtmalarni yuklab bo‘lmadi."
    : (orders || []).map(o => `
      <div class="admin-item">
        <strong>${safe(o.product_name)}</strong>
        <p>${safe(o.customer_name)}</p>
        <p>${safe(o.address)}</p>
        <p>${safe(o.phone)}</p>
        <p>${safe(o.telegram)}</p>
      </div>
    `).join("") || "Buyurtmalar yo‘q.";

  const { data: complaints, error: complaintError } = await supabase
    .from("complaints")
    .select("*")
    .order("id", { ascending: false });

  $("complaintList").innerHTML = complaintError
    ? "Shikoyatlarni yuklab bo‘lmadi."
    : (complaints || []).map(c => `
      <div class="admin-item">
        <strong>${safe(c.name)}</strong>
        <p>${safe(c.message)}</p>
      </div>
    `).join("") || "Shikoyatlar yo‘q.";
}

// MAHSULOT O‘CHIRISH
async function deleteProduct(id) {
  if (!isAdmin || !confirm("Mahsulotni o‘chirmoqchimisiz?")) return;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("O‘chirishda xatolik!");
    console.error(error);
    return;
  }

  await loadProducts();
  await loadAdminData();
}

// SHIKOYAT
$("complaintForm").addEventListener("submit", async e => {
  e.preventDefault();

  const { error } = await supabase.from("complaints").insert({
    name: $("complaintName").value.trim(),
    message: $("complaintText").value.trim()
  });

  $("complaintMessage").textContent =
    error ? "Shikoyat yuborilmadi!" : "Shikoyat yuborildi!";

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

  if (error) return;

  $("chatMessages").innerHTML = (data || []).map(m => `
    <div class="chat-message">
      <strong>${safe(m.name)}</strong>
      <p>${safe(m.message)}</p>
    </div>
  `).join("");

  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

$("chatForm").addEventListener("submit", async e => {
  e.preventDefault();

  const { error } = await supabase.from("messages").insert({
    name: $("chatName").value.trim(),
    message: $("chatText").value.trim()
  });

  $("chatStatus").textContent =
    error ? "Xabar yuborilmadi!" : "Xabar yuborildi!";

  if (!error) {
    $("chatText").value = "";
    await loadChat();
  }
});

// BOSHLANG‘ICH YUKLASH
loadProducts();
loadChat();

setInterval(loadChat, 5000);
setInterval(() => {
  if (isAdmin) loadAdminData();
}, 15000);
