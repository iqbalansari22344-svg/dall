(async () => {
  const { $, esc, rs } = UB;
  if (!UB.auth.token()) { location.replace("/login?next=/account"); return; }

  let me, orders;
  try {
    [me, orders] = await Promise.all([UB.api("/api/me"), UB.api("/api/my-orders")]);
  } catch (e) {
    if (e.status === 401) { UB.auth.clear(); location.replace("/login?next=/account"); return; }
    $("#accRoot").innerHTML = `<div class="notice err">${esc(e.message)}</div>`;
    return;
  }
  const u = me.user;
  $("#accRoot").innerHTML = `<div class="acc-layout">
    <aside class="box"><h3>${esc(u.name)}</h3>
      <p class="muted">${esc(u.email)}</p>${u.phone ? `<p class="muted">${esc(u.phone)}</p>` : ""}
      <p style="margin-top:14px"><a class="btn btn-ghost small full" href="/wishlist">♡ My Wishlist</a></p>
      <p style="margin-top:10px"><a class="btn btn-ghost small full" href="/track">Track an Order</a></p>
      <p style="margin-top:10px"><button class="btn btn-dark small full" id="logoutBtn">Logout</button></p></aside>
    <section><h2 style="margin-bottom:14px">Order History</h2>
      ${orders.orders.length ? orders.orders.map(o => `
        <div class="order-card">
          <div class="order-top"><b>Order #${o.id}</b><span class="status ${esc(o.status)}">${esc(UB.STATUS_LABEL[o.status] || o.status)}</span></div>
          <p class="muted" style="font-size:.85rem">${UB.fmtDate(o.created)} • ${esc(o.city)} • ${esc(o.payment.toUpperCase())}</p>
          <div style="margin:10px 0">${o.items.map(i => `<div class="mini-line"><span>${esc(i.name)} × ${i.qty}</span><span>${rs(i.price * i.qty)}</span></div>`).join("")}</div>
          <div class="order-top"><b>Total: ${rs(o.total)}</b><a class="link-btn" href="/track?id=${o.id}">Track →</a></div>
        </div>`).join("")
        : `<div class="box center"><p>Abhi tak aapne koi order nahi diya.</p><p><a class="btn btn-primary" href="/shop">Shop Now</a></p></div>`}
    </section></div>`;
  $("#logoutBtn").onclick = async () => {
    try { await UB.api("/api/logout", { method: "POST", body: {} }); } catch { /* ignore */ }
    UB.auth.clear();
    location.href = "/";
  };
})();
