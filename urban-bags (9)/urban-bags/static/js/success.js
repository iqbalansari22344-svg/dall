(() => {
  const { $, esc, rs } = UB;
  let o = null;
  try { o = JSON.parse(sessionStorage.getItem("ub_last") || "null"); } catch { /* ignore */ }
  const root = $("#successRoot");
  if (!o) {
    root.innerHTML = `<div class="empty-state"><div class="big">📦</div><h2>Koi recent order nahi mila</h2>
      <p class="muted">Apna purana order dekhne ke liye Track Order use karein.</p>
      <p><a class="btn btn-dark" href="/track">Track Order</a> <a class="btn btn-ghost" href="/shop">Shop</a></p></div>`;
    return;
  }
  const pay = {
    cod: "Delivery par cash ada karein.",
    easypaisa: "Hamari team aapko Easypaisa payment ki details WhatsApp/call par bhejegi.",
    jazzcash: "Hamari team aapko JazzCash payment ki details WhatsApp/call par bhejegi.",
    card: "Hamari team aapko card payment ka secure link bhejegi.",
  }[o.payment] || "";
  root.innerHTML = `<div class="box success-box">
    <div class="tick">✔</div><h1 class="page-title">Shukriya, ${esc((o.name || "").split(" ")[0])}!</h1>
    <p class="page-sub">Aapka order place ho gaya hai.</p>
    <p style="font-size:1.1rem">Order number: <b>#${esc(o.id)}</b></p>
    <p style="font-size:1.1rem">Total: <b>${rs(o.total)}</b></p>
    <ul class="steps"><li><b>1.</b> Hum aapka order confirm karenge (call/SMS par).</li>
      <li><b>2.</b> ${esc(pay)}</li><li><b>3.</b> Order 2–5 working days mein aap tak pahunch jayega.</li></ul>
    <p class="muted" style="font-size:.85rem">Apna order number sambhal kar rakhein — Track Order page par use hoga.</p>
    <p style="margin-top:18px"><a class="btn btn-primary" href="/track?id=${encodeURIComponent(o.id)}">Track Order</a>
      <a class="btn btn-ghost" href="/shop">Continue Shopping</a></p></div>`;
})();
