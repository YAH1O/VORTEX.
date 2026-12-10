
// BUYURTMA YUBORISH
$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (!currentProduct) {
    alert("Mahsulot tanlanmagan!");
    return;
  }

  console.log("CURRENT PRODUCT:", currentProduct);

  const rawPrice = currentProduct.price ?? currentProduct.product_price;
  const productPrice = Number(
    String(rawPrice ?? "").replace(/[^\d.-]/g, "")
  );

  if (!Number.isFinite(productPrice) || productPrice <= 0) {
    alert("Mahsulot narxi topilmadi. Admin panelda narxni tekshiring.");
    console.error("NARX XATOSI:", rawPrice, currentProduct);
    return;
  }

  const order = {
    product_id: currentProduct.id,
    product_name: currentProduct.name,
    product_price: productPrice,
    customer_name: $("orderName").value.trim(),
    address: $("orderAddress").value.trim(),
    phone: $("orderPhone").value.trim(),
    telegram: $("orderTelegram").value.trim()
  };

  $("orderStatus").textContent = "Yuborilmoqda...";

  const { error } = await supabase
    .from("orders")
    .insert(order);

  if (error) {
    const msg = [
      error.message,
      error.details,
      error.hint,
      error.code
    ].filter(Boolean).join(" | ");

    $("orderStatus").textContent = "XATOLIK: " + msg;
    alert("BUYURTMA XATOSI: " + msg);
    console.error("ORDER ERROR:", error);
    return;
  }

  $("orderStatus").textContent =
    "BUYURTMA MUVAFFAQIYATLI YUBORILDI!";

  $("orderForm").reset();
  currentProduct = null;

  if (isAdmin) {
    await loadAdminData();
  }
});
