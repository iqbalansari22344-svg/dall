(() => {
  const { $ } = UB;
  const form = $("#contactForm"), u = UB.auth.user();
  if (u) { form.name.value = u.name || ""; form.email.value = u.email || ""; form.phone.value = u.phone || ""; }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("#cErr"), ok = $("#cOk"), btn = form.querySelector("button[type=submit]");
    err.textContent = ok.textContent = ""; btn.disabled = true;
    try {
      await UB.api("/api/contact", { method: "POST", body: Object.fromEntries(new FormData(form).entries()) });
      ok.textContent = "Shukriya! Aapka message mil gaya hai. Hum 24 ghanton mein jawab denge.";
      form.message.value = "";
    } catch (ex) { err.textContent = ex.message; }
    btn.disabled = false;
  });
})();
