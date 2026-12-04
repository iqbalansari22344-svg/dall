(async () => {
  const { $, esc, rs } = UB;
  const items = UB.cart.items();
  if (!items.length) { location.replace("/cart"); return; }

  let coupon = "";
  try { coupon = sessionStorage.getItem("ub_coupon") || ""; } catch { /* ignore */ }
  const body = () => ({ items: UB.cart.items().map(i => ({ id: i.id, qty: i.qty })), coupon });

  const form = $("#checkoutForm"), u = UB.auth.user();
  if (u) {
    form.name.value = u.name || ""; form.email.value = u.email || ""; form.phone.value = u.phone || "";
    $("#loginHint").hidden = true;
  } else {
    $("#loginHint").hidden = false;
  }

  let q;
  try { q = await UB.api("/api/quote", { method: "POST", body: body() }); }
  catch (e) { $("#sumBox").innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }

  if (!q.lines.length) { location.replace("/cart"); return; }
  $("#sumBox").innerHTML = `<h3>Your Order</h3>` +
    q.lines.map(l => `<div class="mini-line"><span>${esc(l.name)} × ${l.qty}</span><span>${rs(l.price * l.qty)}</span></div>`).join("") +
    `<div class="tot"><span>Subtotal</span><span>${rs(q.subtotal)}</span></div>` +
    (q.discount ? `<div class="tot disc"><span>Discount (${esc(q.coupon)})</span><span>− ${rs(q.discount)}</span></div>` : "") +
    `<div class="tot"><span>Shipping</span><span>${q.shipping ? rs(q.shipping) : "Free"}</span></div>
     <div class="tot big"><span>Total</span><span>${rs(q.total)}</span></div>
     ${q.warnings.length ? `<p class="form-err">${esc(q.warnings.join(" • "))}</p>` : ""}
     <p class="center" style="margin-top:10px"><a class="link-btn" href="/cart">← Edit cart</a></p>`;

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = $("#placeBtn"), err = $("#coErr");
    err.textContent = "";
    const data = Object.fromEntries(new FormData(form).entries());
    btn.disabled = true; btn.textContent = "Placing order…";
    try {
      const r = await UB.api("/api/orders", { method: "POST", body: { ...data, ...body() } });
      try {
        sessionStorage.setItem("ub_last", JSON.stringify({ id: r.order_id, total: r.total, payment: data.payment, name: data.name }));
        sessionStorage.removeItem("ub_coupon");
      } catch { /* ignore */ }
      UB.cart.clear();
      location.href = "/order-success";
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false; btn.textContent = "Place Order";
      if (ex.status === 409) $("#coErr").insertAdjacentHTML("afterend", `<p><a class="link-btn" href="/cart">Cart check karein →</a></p>`);
    }
  });
})();
