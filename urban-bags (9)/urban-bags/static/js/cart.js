(() => {
  const { $, esc, rs } = UB;
  let coupon = "";
  try { coupon = sessionStorage.getItem("ub_coupon") || ""; } catch { /* ignore */ }
  const saveCoupon = c => { coupon = c; try { c ? sessionStorage.setItem("ub_coupon", c) : sessionStorage.removeItem("ub_coupon"); } catch { /* ignore */ } };
  let seq = 0;

  async function render() {
    const mine = ++seq, items = UB.cart.items(), root = $("#cartPage");
    if (!items.length) {
      root.innerHTML = `<div class="empty-state"><div class="big">🛍</div><h2>Aapka cart khali hai</h2>
        <p class="muted">Kuch pasandeeda bag add karein aur yahan wapas aayein.</p>
        <p><a class="btn btn-dark" href="/shop">Shopping shuru karein</a></p></div>`;
      return;
    }
    let q;
    try {
      q = await UB.api("/api/quote", { method: "POST", body: { items: items.map(i => ({ id: i.id, qty: i.qty })), coupon } });
    } catch (e) { root.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
    if (mine !== seq) return; // a newer render is running
    const live = new Set(q.lines.map(l => l.id));
    const gone = items.filter(i => !live.has(i.id));
    if (gone.length) { gone.forEach(i => UB.cart.remove(i.id)); return; } // re-renders via ub:cart
    if (q.coupon_error) { saveCoupon(""); }

    const rows = q.lines.map(l => {
      const warn = l.stock < l.qty;
      return `<div class="cart-row">
        <a class="t" href="/product?id=${l.id}">${UB.pic(l)}</a>
        <div><h3><a href="/product?id=${l.id}">${esc(l.name)}</a></h3>
          <small class="muted">${rs(l.price)} • ${esc(l.color)}</small>
          <div class="qty"><button data-dec="${l.id}" aria-label="Decrease">−</button><span>${l.qty}</span><button data-inc="${l.id}" aria-label="Increase">+</button></div>
          ${warn ? `<div class="form-err">${l.stock > 0 ? `Sirf ${l.stock} available hain` : "Out of stock"}</div>` : ""}</div>
        <div class="line-total">${rs(l.price * l.qty)}<br><button class="rm" data-rm="${l.id}">Remove</button></div></div>`;
    }).join("");
    const blocked = q.lines.some(l => l.stock < l.qty);
    root.innerHTML = `<div class="cart-layout">
      <div class="box">${rows}</div>
      <aside class="box sum"><h3>Order Summary</h3>
        <div class="tot"><span>Subtotal</span><span>${rs(q.subtotal)}</span></div>
        ${q.discount ? `<div class="tot disc"><span>Discount (${esc(q.coupon)})</span><span>− ${rs(q.discount)}</span></div>` : ""}
        <div class="tot"><span>Shipping</span><span>${q.shipping ? rs(q.shipping) : "Free"}</span></div>
        <div class="tot big"><span>Total</span><span>${rs(q.total)}</span></div>
        <form class="coupon" id="couponForm"><input id="couponInput" placeholder="Coupon code" value="${esc(q.coupon || "")}" aria-label="Coupon code"><button class="btn btn-dark small" type="submit">${q.coupon ? "Update" : "Apply"}</button></form>
        ${q.coupon ? `<p class="form-ok">✔ ${esc(q.coupon_label)} lag gaya <button class="link-btn" id="rmCoupon">hataein</button></p>` : ""}
        ${q.coupon_error ? `<p class="form-err">${esc(q.coupon_error)}</p>` : ""}
        <p class="muted" style="font-size:.8rem;margin:6px 0 14px">Try: <b>WELCOME10</b> (10% off) • <b>FREESHIP</b></p>
        ${blocked ? `<p class="form-err">Pehle upar wali stock ki problem theek karein.</p>` : ""}
        <a class="btn btn-primary full" href="/checkout" ${blocked ? 'aria-disabled="true" style="pointer-events:none;opacity:.5"' : ""}>Proceed to Checkout</a>
        <p class="center" style="margin-top:12px"><a class="link-btn" href="/shop">← Continue shopping</a></p>
      </aside></div>`;
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.rm && b.closest("#cartPage")) UB.cart.remove(+b.dataset.rm);
    if (b.id === "rmCoupon") { saveCoupon(""); render(); }
  });
  document.addEventListener("submit", e => {
    if (e.target.id === "couponForm") {
      e.preventDefault();
      saveCoupon($("#couponInput").value.trim().toUpperCase());
      render();
    }
  });
  document.addEventListener("ub:cart", render);
  render();
})();
