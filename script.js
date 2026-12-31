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
  "chatForm", "chatName", "chatText", "chatStatus",
  "accountButton", "accountModal", "accountForm", "accountName", "accountPhone",
  "accountSubmit", "accountStatus", "accountCabinet", "accountLogout",
  "closeAccountModal", "orderHistory", "productStock", "productDiscount",
  "productImages360"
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

function discountOf(p) {
  return Math.min(99, Math.max(0, Math.trunc(Number(p?.discount) || 0)));
}

function finalPrice(p) {
  return Math.round(Number(p?.price || 0) * (100 - discountOf(p)) / 100);
}

// stock bo‘sh (null) bo‘lsa, qoldiq hisoblanmaydi
function hasStock(p) {
  return p?.stock !== null && p?.stock !== undefined;
}

function isSoldOut(p) {
  return hasStock(p) && Number(p.stock) <= 0;
}

function stockText(p) {
  if (isSoldOut(p)) return "SOTUVDA YO‘Q";
  return hasStock(p) ? `OMBORDA: ${Number(p.stock)} TA` : "MAVJUD";
}

function priceHtml(p) {
  const d = discountOf(p);
  if (!d) return money(p.price);
  return `<s class="old-price">${money(p.price)}</s> <span class="discount-badge">-${d}%</span><br>${money(finalPrice(p))}`;
}

function frames360(p) {
  return Array.isArray(p?.images360) ? p.images360.filter(Boolean) : [];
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
  ["loginModal", "productModal", "orderModal", "accountModal"].forEach(id => {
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
    <article class="product-card${isSoldOut(p) ? " sold-out" : ""}">
      <img
        src="${safe(p.image1 || "")}"
        alt="${safe(p.name)}"
        loading="lazy"
      >

      <div class="product-info">
        <h3>${safe(p.name)}</h3>
        <p>${priceHtml(p)}</p>
        <span class="stock-label">${stockText(p)}</span>

        <button class="buy-button" type="button" data-detail="${safe(p.id)}">
          ${isSoldOut(p) ? "BATAFSIL" : "SOTIB OLISH"}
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
  const frames = frames360(p);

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

        ${frames.length > 1 ? `
          <div id="spinViewer" class="spin-viewer" tabindex="0" role="img" aria-label="360 daraja ko‘rinish" hidden>
            <img id="spinImage" src="${safe(frames[0])}" alt="${safe(p.name)}" draggable="false">
            <span>↔ AYLANTIRING</span>
          </div>
        ` : ""}

        <div class="detail-thumbnails">
          ${images.map((url, index) => `
            <img
              src="${safe(url)}"
              alt="Mahsulot rasmi ${index + 1}"
              class="${index === 0 ? "active" : ""}"
              data-image="${index}"
            >
          `).join("")}
          ${frames.length > 1 ? `<button id="spinButton" class="spin-button" type="button">360°</button>` : ""}
        </div>
      </div>

      <div class="detail-information">
        <h2>${safe(p.name)}</h2>
        <p class="detail-availability${isSoldOut(p) ? " out" : ""}">${stockText(p)}</p>
        <h3 class="detail-price">${priceHtml(p)}</h3>

        <button id="detailBuyButton" type="button" ${isSoldOut(p) ? "disabled" : ""}>
          ${isSoldOut(p) ? "SOTUVDA YO‘Q" : "SOTIB OLISH"}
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
      $("mainProductImage").hidden = false;
      if ($("spinViewer")) $("spinViewer").hidden = true;

      $("productDetailContent")
        .querySelectorAll("[data-image]")
        .forEach(item => item.classList.remove("active"));

      img.classList.add("active");
    });
  });

  if (frames.length > 1) setupSpin(frames);

  $("detailBuyButton")?.addEventListener("click", () => openOrder(p));

  show("productModal");
}

// 360° KO‘RINISH
function setupSpin(frames) {
  const viewer = $("spinViewer");
  const image = $("spinImage");
  let frame = 0;
  let startFrame = 0;
  let startX = null;

  function setFrame(n) {
    frame = ((n % frames.length) + frames.length) % frames.length;
    image.src = frames[frame];
  }

  $("spinButton").addEventListener("click", () => {
    frames.forEach(url => { new Image().src = url; });
    $("mainProductImage").hidden = true;
    viewer.hidden = false;
    $("productDetailContent")
      .querySelectorAll("[data-image]")
      .forEach(item => item.classList.remove("active"));
  });

  viewer.addEventListener("pointerdown", e => {
    startX = e.clientX;
    startFrame = frame;
    viewer.setPointerCapture(e.pointerId);
  });

  viewer.addEventListener("pointermove", e => {
    if (startX === null) return;
    const step = Math.max(4, viewer.clientWidth / frames.length);
    setFrame(startFrame + Math.round((e.clientX - startX) / step));
  });

  ["pointerup", "pointercancel"].forEach(type => {
    viewer.addEventListener(type, () => { startX = null; });
  });

  viewer.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") setFrame(frame - 1);
    if (e.key === "ArrowRight") setFrame(frame + 1);
  });
}

// BUYURTMA OYNASI
function openOrder(p) {
  if (isSoldOut(p)) return;

  currentProduct = p;

  const profile = getProfile();
  if (profile) {
    $("orderName").value = profile.name;
    $("orderPhone").value = profile.phone;
  }

  $("orderProductId").value = p.id;
  $("orderProductInfo").innerHTML = `
    <h3>${safe(p.name)}</h3>
    <p>${priceHtml(p)}</p>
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
      .select("*")
      .eq("id", currentProduct.id)
      .single();

    if (productError) throw productError;

    if (isSoldOut(product)) {
      await loadProducts();
      throw new Error("Bu mahsulot hozir sotuvda yo‘q.");
    }

    const productPrice = finalPrice(product);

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

    saveOrderToHistory(order);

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

// 360° RASMLARNI YUKLASH (fayl nomi bo‘yicha tartiblanadi)
async function upload360(fileList, statusEl) {
  const files = [...fileList].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );

  if (!files.length) return [];

  if (files.length < 2 || files.length > 72) {
    throw new Error("360° uchun 2 tadan 72 tagacha rasm tanlang.");
  }

  if (files.some(f => !f.type.startsWith("image/") || f.size > 5 * 1024 * 1024)) {
    throw new Error("360° fayllari rasm bo‘lishi va har biri 5 MB dan oshmasligi kerak.");
  }

  const urls = [];
  for (const file of files) {
    statusEl.textContent = `360° rasm yuklanmoqda: ${urls.length + 1}/${files.length}`;
    urls.push(await uploadImage(file));
  }
  return urls;
}

// Bo‘sh maydon: qoldiq hisoblanmaydi
function readStock(value) {
  if (value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("Qoldiq 0 yoki undan katta butun son bo‘lsin.");
  }
  return n;
}

function readDiscount(value) {
  const n = Number(value || 0);
  if (!Number.isInteger(n) || n < 0 || n > 99) {
    throw new Error("Chegirma 0 dan 99 gacha butun son bo‘lsin.");
  }
  return n;
}

// ADMIN MAHSULOT QO‘SHISH
$("productForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!isAdmin) return;

  $("productStatus").textContent = "Mahsulot qo‘shilmoqda...";

  try {
    const stock = readStock($("productStock").value);
    const discount = readDiscount($("productDiscount").value);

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

    const images360 = await upload360($("productImages360").files, $("productStatus"));
    if (images360.length) product.images360 = images360;
    if (stock !== null) product.stock = stock;
    if (discount) product.discount = discount;

    const { error } = await supabase
      .from("products")
      .insert(product);

    if (error) throw error;

    $("productStatus").textContent = "Mahsulot qo‘shildi!";
    $("productForm").reset();

    await loadProducts();
    await loadAdminData(true);

  } catch (error) {
    $("productStatus").textContent = error.message;
    console.error(error);
  }
});

// ADMIN MA'LUMOTLARI
async function loadAdminData(force = false) {
  if (!isAdmin) return;

  // MAHSULOTLAR
  const { data: items, error: itemError } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (itemError) {
    $("adminProductList").textContent = "Mahsulotlarni yuklab bo‘lmadi.";
  } else if (force || !isAdminListBusy()) {
    renderAdminProducts(items || []);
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
      🗑 SHIKOYATLARNI O‘CHIRISH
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

// Admin yozayotgan paytda avtomatik yangilanish kiritilgan qiymatni o‘chirmasin
function isAdminListBusy() {
  const list = $("adminProductList");
  if (list.contains(document.activeElement) || list.querySelector("[data-busy]")) return true;

  return [...list.querySelectorAll("input")].some(input =>
    input.type === "file" ? input.files.length > 0 : input.value !== input.defaultValue
  );
}

function renderAdminProducts(items) {
  const list = $("adminProductList");

  list.innerHTML = items.map(p => `
    <div class="admin-item" data-product="${safe(p.id)}">
      <strong>${safe(p.name)}</strong>
      <span>${money(p.price)}</span>

      <div class="admin-fields">
        <label>QOLDIQ (dona)
          <input data-stock type="number" min="0" step="1" value="${hasStock(p) ? Number(p.stock) : ""}" placeholder="Hisoblanmaydi">
        </label>
        <label>CHEGIRMA (%)
          <input data-discount type="number" min="0" max="99" step="1" value="${discountOf(p)}">
        </label>
      </div>
      <button type="button" data-save>SAQLASH</button>

      <label class="admin-360">360° RASMLAR (${frames360(p).length} ta)
        <input data-files type="file" accept="image/*" multiple>
      </label>
      <button type="button" data-upload360>360° YUKLASH</button>
      ${frames360(p).length ? `<button type="button" data-remove360>360° NI OLIB TASHLASH</button>` : ""}

      <button type="button" data-delete-product="${safe(p.id)}">
        O‘CHIRISH
      </button>
      <p data-status></p>
    </div>
  `).join("") || "Mahsulotlar yo‘q.";

  list.querySelectorAll("[data-product]").forEach(row => {
    const id = row.dataset.product;
    const q = selector => row.querySelector(selector);
    const status = q("[data-status]");

    q("[data-save]").addEventListener("click", () => runRowAction(row, async () => {
      await updateProduct(id, {
        stock: readStock(q("[data-stock]").value),
        discount: readDiscount(q("[data-discount]").value)
      });
      q("[data-stock]").defaultValue = q("[data-stock]").value;
      q("[data-discount]").defaultValue = q("[data-discount]").value;
      status.textContent = "Saqlandi!";
    }));

    q("[data-upload360]").addEventListener("click", () => runRowAction(row, async () => {
      const urls = await upload360(q("[data-files]").files, status);
      if (!urls.length) throw new Error("Avval rasmlarni tanlang.");
      await updateProduct(id, { images360: urls });
      q("[data-files]").value = "";
      status.textContent = "360° rasmlar saqlandi!";
    }));

    q("[data-remove360]")?.addEventListener("click", () => runRowAction(row, async () => {
      if (!confirm("360° rasmlar olib tashlansinmi?")) return;
      await updateProduct(id, { images360: [] });
      status.textContent = "360° rasmlar olib tashlandi.";
    }));

    q("[data-delete-product]").addEventListener("click", () => deleteProduct(id));
  });
}

async function runRowAction(row, action) {
  const buttons = row.querySelectorAll("button");
  const status = row.querySelector("[data-status]");

  row.dataset.busy = "1";
  buttons.forEach(b => { b.disabled = true; });
  status.textContent = "Bajarilmoqda...";

  try {
    await action();
  } catch (error) {
    status.textContent = "XATOLIK: " + error.message;
    console.error(error);
  } finally {
    delete row.dataset.busy;
    buttons.forEach(b => { b.disabled = false; });
  }
}

async function updateProduct(id, changes) {
  if (!isAdmin) throw new Error("Admin sifatida kiring.");

  const { data, error } = await supabase
    .from("products")
    .update(changes)
    .eq("id", id)
    .select("id");

  if (error) throw error;
  if (!data?.length) {
    throw new Error("O‘zgarish saqlanmadi. Supabase’da UPDATE ruxsatini tekshiring.");
  }

  await loadProducts();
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
  await loadAdminData(true);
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

// SHAXSIY KABINET (faqat shu qurilmada; bu xavfsiz autentifikatsiya emas)
const PROFILE_KEY = "vortex-profile";
const HISTORY_KEY = "vortex-orders";

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function getProfile() {
  return readStore(PROFILE_KEY, null);
}

function phoneKey(phone) {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length === 9 ? "998" + digits : digits;
}

function saveOrderToHistory(order) {
  const profile = getProfile();
  if (!profile) return;

  const history = readStore(HISTORY_KEY, {});
  const key = phoneKey(profile.phone);

  history[key] = [
    { name: order.product_name, price: order.product_price, date: new Date().toISOString() },
    ...(history[key] || [])
  ].slice(0, 100);

  writeStore(HISTORY_KEY, history);
}

function renderAccount() {
  const profile = getProfile();

  $("accountName").value = profile?.name || "";
  $("accountPhone").value = profile?.phone || "";
  $("accountSubmit").textContent = profile ? "O‘ZGARISHLARNI SAQLASH" : "KIRISH →";
  $("accountCabinet").hidden = !profile;

  if (!profile) return;

  const orders = readStore(HISTORY_KEY, {})[phoneKey(profile.phone)] || [];

  $("orderHistory").innerHTML = orders.map(o => `
    <div class="history-item">
      <strong>${safe(o.name)}</strong>
      <p>${money(o.price)} · ${new Date(o.date).toLocaleDateString("ru-RU")}</p>
    </div>
  `).join("") || "<p class=\"account-note\">Hozircha buyurtmalar yo‘q.</p>";
}

$("accountButton")?.addEventListener("click", () => {
  $("accountStatus").textContent = "";
  renderAccount();
  show("accountModal");
});

$("closeAccountModal")?.addEventListener("click", () => hide("accountModal"));

$("accountForm")?.addEventListener("submit", e => {
  e.preventDefault();

  const old = getProfile();
  const profile = {
    name: $("accountName").value.trim(),
    phone: $("accountPhone").value.trim()
  };
  const key = phoneKey(profile.phone);

  if (!profile.name || key.length < 9) {
    $("accountStatus").textContent = "Ism va telefon raqamini to‘g‘ri kiriting.";
    return;
  }

  if (!writeStore(PROFILE_KEY, profile)) {
    $("accountStatus").textContent = "Brauzer ma’lumotni saqlashga ruxsat bermadi.";
    return;
  }

  // Raqam o‘zgarsa, buyurtmalar tarixi yangi raqamga ko‘chadi
  if (old && phoneKey(old.phone) !== key) {
    const history = readStore(HISTORY_KEY, {});
    const oldKey = phoneKey(old.phone);
    history[key] = [...(history[oldKey] || []), ...(history[key] || [])];
    delete history[oldKey];
    writeStore(HISTORY_KEY, history);
  }

  renderAccount();
  $("accountStatus").textContent = old ? "Ma’lumotlar saqlandi!" : "Kabinetga kirdingiz!";
});

$("accountLogout")?.addEventListener("click", () => {
  localStorage.removeItem(PROFILE_KEY);
  $("orderForm").reset();
  renderAccount();
  $("accountStatus").textContent = "Kabinetdan chiqdingiz.";
});

// BOSHLANG‘ICH YUKLASH
loadProducts();
loadChat();
checkAdminSession();

setInterval(loadChat, 5000);

setInterval(() => {
  if (isAdmin) loadAdminData();
}, 15000);
