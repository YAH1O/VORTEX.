
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// SUPABASE
const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ELEMENTLAR
const $ = (id) => document.getElementById(id);

let products = [];
let currentProduct = null;
let isAdmin = false;

// ADMIN LOGIN
const ADMIN_NAME = "ADMIN-YAHYO";

// XAVFSIZLIK: haqiqiy admin autentifikatsiyasi serverda sozlanishi kerak.
$("adminButton").onclick = () => {
  $("loginModal").style.display = "flex";
};

$("closeModal").onclick = () => {
  $("loginModal").style.display = "none";
};

$("loginForm").onsubmit = async (e) => {
  e.preventDefault();

  const name = $("adminName").value.trim();

  if (name !== ADMIN_NAME) {
    $("loginMessage").textContent = "Admin nomi noto‘g‘ri!";
    return;
  }

  $("loginMessage").textContent =
    "Supabase Auth orqali admin email va parol bilan kirish sozlanishi kerak.";
};

// MODALLAR
function openModal(id) {
  $(id).style.display = "flex";
}

function closeModal(id) {
  $(id).style.display = "none";
}

$("closeProductModal").onclick = () =>
  closeModal("productModal");

$("closeOrderModal").onclick = () =>
  closeModal("orderModal");

// XAVFSIZ MATN
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// MAHSULOTLARNI YUKLASH
async function loadProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    $("productList").textContent = "Mahsulotlarni yuklashda xatolik.";
    console.error(error);
    return;
  }

  products = data || [];
  renderProducts();
}

// MAHSULOTLARNI KO‘RSATISH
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
      >

      <div class="product-info">
        <h3>${safe(p.name)}</h3>
        <p>${Number(p.price).toLocaleString("uz-UZ")} so‘m</p>

        <button
          type="button"
          data-detail="${safe(p.id)}"
          class="buy-button"
        >
          SOTIB OLISH
        </button>
      </div>
    </article>
  `).join("");

  $("productList").querySelectorAll("[data-detail]").forEach(btn => {
    btn.addEventListener("click", () => {
      showProduct(btn.dataset.detail);
    });
  });
}

// MAHSULOT BATAFSIL
function showProduct(id) {
  const p = products.find(item => String(item.id) === String(id));
  if (!p) return;

  currentProduct = p;

  const images = [p.image1, p.image2, p.image3].filter(Boolean);

  $("productDetailContent").innerHTML = `
    <h2>${safe(p.name)}</h2>

    <div class="detail-images">
      ${images.map(url => `
        <img src="${safe(url)}" alt="${safe(p.name)}">
      `).join("")}
    </div>

    <h3>${Number(p.price).toLocaleString("uz-UZ")} so‘m</h3>

    <h3>MAHSULOT AFZALLIKLARI</h3>
    <p>${safe(p.advantages || "Ma'lumot mavjud emas.")}</p>

    <button id="detailBuyButton" type="button">
      SOTIB OLISH
    </button>
  `;

  $("detailBuyButton").onclick = () => openOrder(p);

  openModal("productModal");
}

// BUYURTMA
function openOrder(p) {
  currentProduct = p;

  $("orderProductId").value = p.id;

  $("orderProductInfo").textContent =
    `${p.name} — ${Number(p.price).toLocaleString("uz-UZ")} so‘m`;

  closeModal("productModal");
  openModal("orderModal");
}

// BUYURTMA YUBORISH
$("orderForm").onsubmit = async (e) => {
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

  const { error } = await supabase
    .from("orders")
    .insert(order);

  if (error) {
    $("orderStatus").textContent = "Buyurtma yuborilmadi.";
    console.error(error);
    return;
  }

  $("orderStatus").textContent = "Buyurtma yuborildi!";
  $("orderForm").reset();
};

// ADMIN MAHSULOT QO‘SHISH
$("productForm").onsubmit = async (e) => {
  e.preventDefault();

  if (!isAdmin) {
    $("productStatus").textContent = "Admin huquqi kerak.";
    return;
  }

  $("productStatus").textContent =
    "Admin autentifikatsiyasi va rasm yuklash sozlanishi kerak.";
};

// SHIKOYAT
$("complaintForm").onsubmit = async (e) => {
  e.preventDefault();

  const { error } = await supabase
    .from("complaints")
    .insert({
      name: $("complaintName").value.trim(),
      message: $("complaintText").value.trim()
    });

  $("complaintMessage").textContent =
    error ? "Yuborishda xatolik!" : "Shikoyat yuborildi!";

  if (!error) $("complaintForm").reset();
};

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
}

$("chatForm").onsubmit = async (e) => {
  e.preventDefault();

  const { error } = await supabase
    .from("messages")
    .insert({
      name: $("chatName").value.trim(),
      message: $("chatText").value.trim()
    });

  $("chatStatus").textContent =
    error ? "Xabar yuborilmadi." : "Xabar yuborildi!";

  if (!error) {
    $("chatText").value = "";
    await loadChat();
  }
};

// TUN / KUN
$("themeButton").onclick = () => {
  document.body.classList.toggle("light-mode");

  const light = document.body.classList.contains("light-mode");

  $("themeButton").textContent = light ? "🌙" : "☀️";
};

// ADMIN CHIQISH
$("logoutButton").onclick = () => {
  isAdmin = false;
  $("adminPanel").style.display = "none";
};

// DASTLABKI YUKLASH
loadProducts();
loadChat();

// CHAT YANGILANISHI
setInterval(loadChat, 5000);
