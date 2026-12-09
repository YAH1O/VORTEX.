
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);

let isAdmin = false;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function formatPrice(price) {
  return Number(price).toLocaleString("uz-UZ") + " so‘m";
}

// ADMIN LOGIN
$("adminButton").addEventListener("click", () => {
  $("loginModal").style.display = "flex";
});

$("closeModal").addEventListener("click", () => {
  $("loginModal").style.display = "none";
});

$("loginModal").addEventListener("click", (event) => {
  if (event.target === $("loginModal")) {
    $("loginModal").style.display = "none";
  }
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  $("loginMessage").textContent = "Tekshirilmoqda...";

  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    $("loginMessage").textContent = "Email yoki parol noto‘g‘ri!";
    return;
  }

  $("loginForm").reset();
  $("loginModal").style.display = "none";
  $("loginMessage").textContent = "";

  await checkAdmin();
  $("adminPanel").scrollIntoView({ behavior: "smooth" });
});

$("logoutButton").addEventListener("click", async () => {
  await supabase.auth.signOut();
  isAdmin = false;
  $("adminPanel").style.display = "none";
});

// ADMIN SESSION
async function checkAdmin() {
  const { data } = await supabase.auth.getSession();
  isAdmin = !!data.session;

  $("adminPanel").style.display = isAdmin ? "block" : "none";

  if (isAdmin) {
    await loadAdminProducts();
    await loadComplaints();
  }
}

supabase.auth.onAuthStateChange(() => {
  setTimeout(() => checkAdmin(), 0);
});

// PRODUCTS
async function loadProducts() {
  const list = $("productList");
  list.innerHTML = "<p>Mahsulotlar yuklanmoqda...</p>";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.innerHTML = "<p>Mahsulotlarni yuklashda xato. Policy sozlamalarini tekshiring.</p>";
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = "<p>Mahsulotlar hozircha mavjud emas.</p>";
    return;
  }

  list.innerHTML = data.map((product) => {
    const images = [product.image1, product.image2, product.image3]
      .filter(Boolean);

    return `
      <article class="product-card">
        ${images.map((url) => `
          <img src="${escapeHTML(url)}" alt="${escapeHTML(product.name)}" loading="lazy">
        `).join("")}
        <h3>${escapeHTML(product.name)}</h3>
        <p>${formatPrice(product.price)}</p>
      </article>
    `;
  }).join("");
}

async function loadAdminProducts() {
  const list = $("adminProductList");

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Mahsulotlarni yuklab bo‘lmadi.";
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = "<p>Mahsulot yo‘q.</p>";
    return;
  }

  list.innerHTML = data.map((product) => `
    <div class="admin-item">
      <span>${escapeHTML(product.name)} — ${formatPrice(product.price)}</span>
      <button class="delete-btn" data-id="${product.id}">O‘CHIRISH</button>
    </div>
  `).join("");

  list.querySelectorAll("[data-id]").forEach((button) => {
    button.addEventListener("click", () => deleteProduct(button.dataset.id));
  });
}

async function uploadProductImage(file) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("Faqat rasm faylini tanlang.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Har bir rasm 5 MB dan kichik bo‘lishi kerak.");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${Date.now()}-${crypto.randomUUID()}-${safeName}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(path);

  return data.publicUrl;
}

$("productForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!isAdmin) return;

  const name = $("productName").value.trim();
  const price = Number($("productPrice").value);

  if (!name || !Number.isFinite(price) || price <= 0) {
    $("productStatus").textContent = "Mahsulot nomi va narxini tekshiring.";
    return;
  }

  $("productStatus").textContent = "Mahsulot qo‘shilmoqda...";

  try {
    const image1 = await uploadProductImage($("productImage1").files[0]);
    const image2 = await uploadProductImage($("productImage2").files[0]);
    const image3 = await uploadProductImage($("productImage3").files[0]);

    const { error } = await supabase.from("products").insert({
      name,
      price,
      image1,
      image2,
      image3
    });

    if (error) throw error;

    $("productForm").reset();
    $("productStatus").textContent = "Mahsulot muvaffaqiyatli qo‘shildi!";

    await loadProducts();
    await loadAdminProducts();
  } catch (error) {
    $("productStatus").textContent = "Xato: " + error.message;
  }
});

async function deleteProduct(id) {
  if (!isAdmin) return;
  if (!confirm("Bu mahsulotni o‘chirmoqchimisiz?")) return;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("O‘chirishda xato: " + error.message);
    return;
  }

  await loadProducts();
  await loadAdminProducts();
}

// COMPLAINTS
$("complaintForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("complaintName").value.trim();
  const message = $("complaintText").value.trim();

  if (!name || !message) return;

  $("complaintMessage").textContent = "Yuborilmoqda...";

  const { error } = await supabase
    .from("complaints")
    .insert({ name, message });

  if (error) {
    $("complaintMessage").textContent =
      "Yuborishda xato. RLS policy sozlamalarini tekshiring.";
    return;
  }

  $("complaintForm").reset();
  $("complaintMessage").textContent = "Shikoyatingiz muvaffaqiyatli yuborildi!";
});

async function loadComplaints() {
  if (!isAdmin) return;

  const list = $("complaintList");
  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Shikoyatlarni yuklashda xato.";
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = "<p>Hozircha shikoyatlar yo‘q.</p>";
    return;
  }

  list.innerHTML = data.map((item) => `
    <div class="admin-item">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <p>${escapeHTML(item.message)}</p>
        <small>${escapeHTML(item.created_at)}</small>
      </div>
    </div>
  `).join("");
}

// LIVE CHAT
function renderChatMessage(item) {
  const messages = $("chatMessages");

  const message = document.createElement("div");
  message.className = "chat-message";

  const username = document.createElement("strong");
  username.textContent = item.username;

  const content = document.createElement("p");
  content.textContent = item.message;

  message.append(username, content);
  messages.appendChild(message);
}

async function loadChat() {
  const box = $("chatMessages");
  box.innerHTML = "<p>Xabarlar yuklanmoqda...</p>";

  const { data, error } = await supabase
    .from("chat")
    .select("id, username, message, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    box.innerHTML = "<p>Chatni yuklashda xato. Policy sozlamalarini tekshiring.</p>";
    return;
  }

  box.innerHTML = "";

  (data || []).reverse().forEach(renderChatMessage);
  box.scrollTop = box.scrollHeight;
}

$("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("chatName").value.trim();
  const message = $("chatText").value.trim();

  if (!username || !message) return;

  $("chatStatus").textContent = "Yuborilmoqda...";

  const { error } = await supabase
    .from("chat")
    .insert({ username, message });

  if (error) {
    $("chatStatus").textContent = "Xabar yuborilmadi. Chat policy sozlamalarini tekshiring.";
    return;
  }

  $("chatText").value = "";
  $("chatStatus").textContent = "";
});

supabase
  .channel("vortex-live-chat")
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "chat"
    },
    (payload) => {
      renderChatMessage(payload.new);
      const box = $("chatMessages");
      box.scrollTop = box.scrollHeight;
    }
  )
  .subscribe();

// START
loadProducts();
loadChat();
checkAdmin();
