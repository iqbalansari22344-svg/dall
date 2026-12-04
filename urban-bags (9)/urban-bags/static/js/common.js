/* Urban Bags — shared code for every page: API, cart, wishlist, login state, header/footer/cart drawer. */
(() => {
  "use strict";
  const UB = (window.UB = {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rs = n => "Rs. " + Number(n).toLocaleString("en-PK");
  Object.assign(UB, { $, $$, esc, rs });

  UB.COLORS = {
    black: "#1a1a1a", olive: "#6b7a3a", tan: "#b08d5b", white: "#f4f1ea", red: "#b3262e", blue: "#2f4b7c",
    grey: "#9a9aa2", beige: "#d8c3a5", cream: "#efe6d2", pink: "#e48ab0", brown: "#7a4e2d", green: "#4f8a4b",
    multi: "conic-gradient(#e0679a,#f2c14e,#5fb36b,#4f8fd8,#9b7fd1,#e0679a)",
  };
  UB.STYLE_INFO = {
    backpack: ["Backpacks", "Campus & everyday"],
    handbag: ["Handbags", "Statement pieces"],
    shoulder: ["Shoulder Bags", "Small & stylish"],
    crossbody: ["Crossbody", "Light & hands-free"],
    tote: ["Totes", "Carry-everything"],
    laptop: ["Laptop Bags", "Work-ready"],
  };
  UB.STATUS_LABEL = { pending: "Pending", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
  UB.fmtDate = t => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  UB.safeNext = u => (typeof u === "string" && /^\/(?![\/\\])/.test(u) ? u : "/account");
  UB.param = k => new URLSearchParams(location.search).get(k);

  /* ---------- fallback bag drawing (used only if a product has no picture) ---------- */
  UB.bagSVG = (style, color) => {
    const c0 = UB.COLORS[color] || "#444", c = c0.startsWith("conic") ? "#777" : c0, dark = "rgba(0,0,0,.22)", light = "rgba(255,255,255,.22)";
    const strap = color === "white" ? "#cfc9bb" : "rgba(0,0,0,.35)";
    const shapes = {
      backpack: `<path d="M70 70 Q100 20 130 70" fill="none" stroke="${strap}" stroke-width="9" stroke-linecap="round"/><rect x="45" y="60" width="110" height="130" rx="30" fill="${c}"/><rect x="62" y="125" width="76" height="46" rx="12" fill="${dark}"/><rect x="75" y="140" width="50" height="5" rx="2.5" fill="${light}"/>`,
      crossbody: `<path d="M40 30 Q100 -10 160 30" fill="none" stroke="${strap}" stroke-width="8" stroke-linecap="round"/><rect x="40" y="70" width="120" height="90" rx="22" fill="${c}"/><circle cx="100" cy="116" r="7" fill="${light}"/>`,
      tote: `<path d="M65 80 Q65 25 85 25 Q105 25 105 80 M95 80 Q95 25 115 25 Q135 25 135 80" fill="none" stroke="${strap}" stroke-width="8" stroke-linecap="round"/><path d="M38 80 H162 L152 180 Q151 188 143 188 H57 Q49 188 48 180Z" fill="${c}"/><rect x="72" y="120" width="56" height="34" rx="6" fill="${dark}"/>`,
      laptop: `<path d="M70 62 Q100 22 130 62" fill="none" stroke="${strap}" stroke-width="9" stroke-linecap="round"/><rect x="28" y="58" width="144" height="110" rx="14" fill="${c}"/><rect x="28" y="58" width="144" height="34" rx="14" fill="${dark}"/><rect x="52" y="112" width="96" height="40" rx="8" fill="${dark}"/>`,
    };
    return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(style)} bag in ${esc(color)}">${shapes[style] || shapes.tote}</svg>`;
  };
  UB.pic = p => p.image
    ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`
    : UB.bagSVG(p.style, p.color);

  /* ---------- toast ---------- */
  UB.toast = msg => {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(UB.toast.t);
    UB.toast.t = setTimeout(() => t.classList.remove("show"), 2400);
  };

  /* ---------- login state ---------- */
  UB.auth = {
    token: () => localStorage.getItem("ub_token"),
    user() { try { return JSON.parse(localStorage.getItem("ub_user") || "null"); } catch { return null; } },
    set(token, user) {
      localStorage.setItem("ub_token", token);
      localStorage.setItem("ub_user", JSON.stringify(user));
      document.dispatchEvent(new Event("ub:auth"));
    },
    clear() {
      localStorage.removeItem("ub_token");
      localStorage.removeItem("ub_user");
      document.dispatchEvent(new Event("ub:auth"));
    },
  };

  /* ---------- API ---------- */
  UB.api = async (path, opts = {}) => {
    const { admin, body, ...rest } = opts;
    const headers = { ...(rest.headers || {}) };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const t = UB.auth.token();
    if (t) headers.Authorization = "Bearer " + t;
    if (admin) headers["X-Admin-Token"] = sessionStorage.getItem("ub_admin") || "";
    const res = await fetch(path, { ...rest, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    let data = {};
    try { data = await res.json(); } catch { /* not json */ }
    if (!res.ok) {
      const e = new Error(data.error || "Kuch masla aa gaya, dobara koshish karein.");
      e.status = res.status;
      throw e;
    }
    return data;
  };
  let metaPromise;
  UB.meta = () => (metaPromise ||= UB.api("/api/meta").catch(() => ({
    styles: [], colors: [], shipping_flat: 250, free_shipping_over: 8000, category_images: {},
  })));

  /* ---------- cart (saved in this browser) ---------- */
  const CK = "ub_cart";
  const readCart = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CK) || "[]");
      return Array.isArray(v) ? v.filter(i => i && i.id && i.qty > 0) : [];
    } catch { return []; }
  };
  const writeCart = c => {
    try { localStorage.setItem(CK, JSON.stringify(c)); } catch { /* storage full/blocked */ }
    document.dispatchEvent(new Event("ub:cart"));
  };
  UB.cart = {
    items: readCart,
    count: () => readCart().reduce((s, i) => s + i.qty, 0),
    subtotal: () => readCart().reduce((s, i) => s + i.price * i.qty, 0),
    add(p, qty = 1) {
      const c = readCart(), ex = c.find(i => i.id === p.id);
      if (ex) ex.qty = Math.min(10, ex.qty + qty);
      else c.push({ id: p.id, name: p.name, price: p.price, color: p.color, style: p.style, image: p.image || null, qty: Math.min(10, qty) });
      writeCart(c);
    },
    setQty(id, q) {
      let c = readCart();
      const it = c.find(i => i.id === id);
      if (!it) return;
      it.qty = Math.min(10, q);
      if (it.qty <= 0) c = c.filter(i => i.id !== id);
      writeCart(c);
    },
    remove: id => writeCart(readCart().filter(i => i.id !== id)),
    clear: () => writeCart([]),
  };

  /* ---------- wishlist ---------- */
  const readWish = () => { try { const v = JSON.parse(localStorage.getItem("ub_wish") || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
  UB.wish = {
    ids: readWish,
    has: id => readWish().includes(id),
    toggle(id) {
      const w = readWish(), i = w.indexOf(id);
      i >= 0 ? w.splice(i, 1) : w.push(id);
      try { localStorage.setItem("ub_wish", JSON.stringify(w)); } catch { /* ignore */ }
      document.dispatchEvent(new Event("ub:wish"));
      return i < 0;
    },
  };

  /* ---------- product card (used on home, shop, wishlist, product pages) ---------- */
  UB.cache = new Map();
  UB.card = p => {
    UB.cache.set(p.id, p);
    const tag = p.badge ? `<span class="tag ${p.badge === "New" ? "new" : ""}">${esc(p.badge)}</span>` : "";
    const wished = UB.wish.has(p.id), out = p.stock <= 0;
    return `<article class="card">
      <a class="thumb" href="/product?id=${p.id}" aria-label="${esc(p.name)}">${tag}${UB.pic(p)}</a>
      <button class="wish ${wished ? "on" : ""}" data-wish="${p.id}" aria-pressed="${wished}" aria-label="Wishlist">${wished ? "♥" : "♡"}</button>
      <div class="info">
        <span class="style">${esc(p.style)}</span>
        <h3><a href="/product?id=${p.id}">${esc(p.name)}</a></h3>
        <p class="desc">${esc(p.description)}</p>
        <div class="row"><span class="price">${rs(p.price)}</span>
          <span><i class="dot" style="background:${UB.COLORS[p.color] || "#999"}"></i><small class="muted">${esc(p.color)}</small></span></div>
        <button class="btn btn-dark small full" data-add="${p.id}" ${out ? "disabled" : ""}>${out ? "Out of stock" : "Add to Cart"}</button>
      </div></article>`;
  };

  UB.stars = n => `<span class="stars" aria-label="${n} out of 5">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>`;

  UB.bindNewsletter = (form, msg) => form && form.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      await UB.api("/api/subscribe", { method: "POST", body: { email: form.email.value } });
      msg.textContent = "Shukriya! Apna 10% off code: WELCOME10 🎉";
      form.reset();
    } catch (err) { msg.textContent = err.message; }
  });

  /* ---------- layout: header, footer, cart drawer ---------- */
  const headerHTML = () => `
<a class="skip" href="#main">Skip to content</a>
<div class="announce">Free shipping on orders over Rs. 8,000 &nbsp;•&nbsp; Cash on Delivery &nbsp;•&nbsp; Code <b>WELCOME10</b> = 10% off</div>
<header class="header"><div class="container nav">
  <button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu" aria-expanded="false">☰</button>
  <a href="/" class="logo">URBAN<span>BAGS</span></a>
  <nav class="links" id="navLinks" aria-label="Main">
    <a href="/">Home</a><a href="/shop">Shop</a>
    <a href="/shop?style=backpack">Backpacks</a><a href="/shop?style=handbag">Handbags</a><a href="/shop?style=shoulder">Shoulder</a>
    <a href="/shop?style=crossbody">Crossbody</a><a href="/shop?style=tote">Totes</a>
    <a href="/about">About</a><a href="/contact">Contact</a>
    <a class="m-only" href="/wishlist">♡ Wishlist</a><a class="m-only" href="/track">Track Order</a>
    <a class="m-only" href="/login" data-account-link>My Account</a>
  </nav>
  <form class="search" action="/shop" method="get" role="search">
    <input name="q" id="searchInput" type="search" placeholder="Search bags…" aria-label="Search bags" autocomplete="off">
    <button type="submit" aria-label="Search">🔍</button>
  </form>
  <a class="icon-btn d-only" href="/wishlist" aria-label="Wishlist">♡<span class="badge" id="wishCount" hidden>0</span></a>
  <a class="icon-btn d-only" href="/login" id="accountLink" data-account-link aria-label="Account">👤</a>
  <button class="icon-btn cart-btn" id="cartBtn" aria-label="Open cart">🛍<span class="badge" id="cartCount">0</span></button>
</div></header>`;

  const footerHTML = () => `
<footer class="footer"><div class="container foot-grid">
  <div><a href="/" class="logo light">URBAN<span>BAGS</span></a>
    <p>Trendy, durable bags for everyday life. Made for students and young professionals.</p>
    <p class="pay-note">We accept: Cash on Delivery • Easypaisa • JazzCash • Card</p></div>
  <div><h4>Shop</h4><a href="/shop">All Bags</a><a href="/shop?style=backpack">Backpacks</a><a href="/shop?style=handbag">Handbags</a><a href="/shop?style=shoulder">Shoulder Bags</a><a href="/shop?style=crossbody">Crossbody</a><a href="/shop?style=tote">Totes</a></div>
  <div><h4>Help</h4><a href="/track">Track Order</a><a href="/shipping-returns">Shipping &amp; Returns</a><a href="/faq">FAQ</a><a href="/contact">Contact Us</a><a href="/account">My Account</a></div>
  <div><h4>Contact</h4><p>hello@urbanbags.pk</p><p>+92 300 0000000</p><p>Mon–Sat, 10am–7pm</p><a href="/about">About Urban Bags</a></div>
</div><div class="container copy">© ${new Date().getFullYear()} Urban Bags. All rights reserved.</div></footer>`;

  const drawerHTML = () => `
<div class="overlay" id="overlay" hidden></div>
<aside class="drawer" id="cartDrawer" aria-hidden="true" aria-label="Shopping cart">
  <div class="drawer-head"><h3>Your Cart</h3><button class="icon-btn" id="closeCart" aria-label="Close cart">✕</button></div>
  <div class="drawer-body" id="cartItems"></div>
  <div class="drawer-foot" id="cartFoot"></div>
</aside>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

  document.body.insertAdjacentHTML("afterbegin", headerHTML());
  document.body.insertAdjacentHTML("beforeend", footerHTML() + drawerHTML());

  /* active nav link */
  $$("#navLinks a").forEach(a => {
    const u = new URL(a.href);
    if (u.pathname === location.pathname && u.search === location.search) a.classList.add("active");
  });
  if (location.pathname === "/shop" && !location.search) $('#navLinks a[href="/shop"]')?.classList.add("active");
  const si = $("#searchInput"), q = UB.param("q");
  if (si && q && location.pathname === "/shop") si.value = q;

  /* ---------- drawer ---------- */
  UB.openDrawer = open => {
    $("#cartDrawer").classList.toggle("open", open);
    $("#cartDrawer").setAttribute("aria-hidden", String(!open));
    $("#overlay").hidden = !open;
    document.body.style.overflow = open ? "hidden" : "";
    if (open) renderDrawer();
  };

  async function renderDrawer() {
    const items = UB.cart.items(), body = $("#cartItems"), foot = $("#cartFoot");
    if (!items.length) {
      body.innerHTML = `<p class="cart-empty">Aapka cart khali hai 🛍<br>Kuch pasandeeda bag add karein!<br><br><a class="btn btn-dark small" href="/shop">Shop Now</a></p>`;
      foot.innerHTML = "";
      return;
    }
    body.innerHTML = items.map(i => `
      <div class="ci">
        <a class="t" href="/product?id=${i.id}">${UB.pic(i)}</a>
        <div><h4><a href="/product?id=${i.id}">${esc(i.name)}</a></h4><small>${rs(i.price)} • ${esc(i.color)}</small>
          <div class="qty"><button data-dec="${i.id}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-inc="${i.id}" aria-label="Increase">+</button></div></div>
        <div style="text-align:right"><strong>${rs(i.price * i.qty)}</strong><br><button class="rm" data-rm="${i.id}">Remove</button></div>
      </div>`).join("");
    const m = await UB.meta(), sub = UB.cart.subtotal(), left = m.free_shipping_over - sub;
    foot.innerHTML = `
      <p class="ship-note">${left > 0 ? `${rs(left)} aur add karein — shipping FREE!` : "🎉 Aapko free shipping mil gayi!"}</p>
      <div class="tot"><span>Subtotal</span><span>${rs(sub)}</span></div>
      <p class="muted" style="font-size:.78rem">Shipping aur coupon checkout par calculate hote hain.</p>
      <div class="drawer-btns"><a class="btn btn-ghost" href="/cart">View Cart</a><a class="btn btn-primary" href="/checkout">Checkout</a></div>`;
  }

  function refreshBadges() {
    const n = UB.cart.count(), b = $("#cartCount");
    b.textContent = n; b.hidden = n === 0;
    const w = UB.wish.ids().length, wb = $("#wishCount");
    wb.textContent = w; wb.hidden = w === 0;
    $$("[data-account-link]").forEach(a => {
      const u = UB.auth.user();
      a.href = u ? "/account" : "/login";
      if (a.id === "accountLink") { a.title = u ? u.name : "Login"; a.classList.toggle("signed", !!u); }
    });
  }
  refreshBadges();
  document.addEventListener("ub:cart", () => { refreshBadges(); if ($("#cartDrawer").classList.contains("open")) renderDrawer(); });
  document.addEventListener("ub:wish", refreshBadges);
  document.addEventListener("ub:auth", refreshBadges);

  /* ---------- global click handling ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a");
    if (!t) return;
    if (t.dataset.add) {
      const p = UB.cache.get(+t.dataset.add);
      if (p) { UB.cart.add(p, 1); UB.toast(p.name + " cart mein add ho gaya"); UB.openDrawer(true); }
      return;
    }
    if (t.dataset.wish) {
      const on = UB.wish.toggle(+t.dataset.wish);
      $$(`[data-wish="${t.dataset.wish}"]`).forEach(b => { b.classList.toggle("on", on); b.textContent = on ? "♥" : "♡"; b.setAttribute("aria-pressed", String(on)); });
      UB.toast(on ? "Wishlist mein add ho gaya" : "Wishlist se hata diya");
      return;
    }
    if (t.dataset.inc) { const i = UB.cart.items().find(x => x.id === +t.dataset.inc); if (i) UB.cart.setQty(i.id, i.qty + 1); return; }
    if (t.dataset.dec) { const i = UB.cart.items().find(x => x.id === +t.dataset.dec); if (i) UB.cart.setQty(i.id, i.qty - 1); return; }
    if (t.dataset.rm && t.closest("#cartDrawer")) { UB.cart.remove(+t.dataset.rm); return; }
  });
  $("#cartBtn").onclick = () => UB.openDrawer(true);
  $("#closeCart").onclick = $("#overlay").onclick = () => UB.openDrawer(false);
  document.addEventListener("keydown", e => { if (e.key === "Escape") UB.openDrawer(false); });
  $("#menuBtn").onclick = () => {
    const open = $("#navLinks").classList.toggle("open");
    $("#menuBtn").setAttribute("aria-expanded", String(open));
  };
})();
