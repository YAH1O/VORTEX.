
// CHAT XABAR YUBORISH
$("chatForm").addEventListener("submit", async e => {
  e.preventDefault();

  const name = $("chatName").value.trim();
  const message = $("chatText").value.trim();

  if (!name || !message) {
    $("chatStatus").textContent = "Ism va xabarni kiriting!";
    return;
  }

  $("chatStatus").textContent = "Yuborilmoqda...";

  try {
    const { error } = await supabase.from("messages").insert({
      name,
      message
    });

    if (error) {
      console.error("CHAT XATOSI:", error);
      $("chatStatus").textContent = "Xato: " + error.message;
      return;
    }

    $("chatStatus").textContent = "Xabar yuborildi!";
    $("chatText").value = "";
    await loadChat();

  } catch (error) {
    console.error(error);
    $("chatStatus").textContent = "Xato: " + error.message;
  }
});
