(() => {
  const { $, esc, rs } = UB;
  const form = $("#trackForm");
  const idParam = UB.param("id");
  if (idParam) form.order_id.value = idParam;
  const u = UB.auth.user();
  if (u && u.phone) form.phone.value = u.phone;

  const STEPS = ["pending", "confirmed", "shipped", "delivered"];

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("#trackErr"), out = $("#trackResult");
    err.textContent = ""; out.innerHTML = "";
    try {
      const { order: o } = await UB.api("/api/track", { method: "POST", body: { order_id: form.order_id.value, phone: form.phone.value } });
      const idx = STEPS.indexOf(o.status);
      out.innerHTML = `<div class="box" style="margin-top:20px">
        <div class="order-top"><h3>Order #${o.id}</h3><span class="status ${esc(o.status)}">${esc(UB.STATUS_LABEL[o.status] || o.status)}</span></div>
        <p class="muted" style="font-size:.85rem">Placed on ${UB.fmtDate(o.created)} • ${esc(o.city)} • ${esc(o.payment.toUpperCase())}</p>
        ${o.status === "cancelled"
          ? `<div class="notice err" style="margin-top:14px">Ye order cancel ho chuka hai.</div>`
          : `<div class="timeline">${STEPS.map((s, i) => `<div class="${i <= idx ? "done" : ""}">${esc(UB.STATUS_LABEL[s])}</div>`).join("")}</div>`}
        ${o.items.map(i => `<div class="mini-line"><span>${esc(i.name)} × ${i.qty}</span><span>${rs(i.price * i.qty)}</span></div>`).join("")}
        <div class="tot"><span>Shipping</span><span>${o.shipping ? rs(o.shipping) : "Free"}</span></div>
        ${o.discount ? `<div class="tot disc"><span>Discount</span><span>− ${rs(o.discount)}</span></div>` : ""}
        <div class="tot big"><span>Total</span><span>${rs(o.total)}</span></div></div>`;
    } catch (ex) { err.textContent = ex.message; }
  });
  if (idParam && form.phone.value) form.requestSubmit();
})();
