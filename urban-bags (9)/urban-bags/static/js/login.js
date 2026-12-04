(() => {
  const { $, $$ } = UB;
  const next = UB.safeNext(UB.param("next"));
  if (UB.auth.token() && UB.auth.user()) { location.replace(next); return; }

  function show(tab) {
    $$(".tabs button").forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on));
    });
    $("#loginForm").hidden = tab !== "login";
    $("#registerForm").hidden = tab !== "register";
    $("#authTitle").textContent = tab === "login" ? "Welcome back" : "Naya account banayein";
    document.title = (tab === "login" ? "Login" : "Register") + " — Urban Bags";
  }
  $$(".tabs button").forEach(b => b.onclick = () => show(b.dataset.tab));
  show(UB.param("tab") === "register" ? "register" : "login");

  async function submit(e, path) {
    e.preventDefault();
    const form = e.target, err = form.querySelector(".form-err"), btn = form.querySelector("button[type=submit]");
    err.textContent = ""; btn.disabled = true;
    try {
      const r = await UB.api(path, { method: "POST", body: Object.fromEntries(new FormData(form).entries()) });
      UB.auth.set(r.token, r.user);
      location.href = next;
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  }
  $("#loginForm").addEventListener("submit", e => submit(e, "/api/login"));
  $("#registerForm").addEventListener("submit", e => submit(e, "/api/register"));
})();
