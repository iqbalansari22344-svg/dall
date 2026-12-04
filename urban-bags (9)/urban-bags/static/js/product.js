(async () => {
  const { $, esc, rs } = UB;
  const root = $("#pd");
  const id = parseInt(UB.param("id"), 10);

  const notFound = () => {
    root.innerHTML = `<div class="empty-state"><div class="big">🤷</div><h2>Product nahi mila</h2>
      <p class="muted">Ye bag shayad ab available nahi hai.</p>
      <p><a class="btn btn-dark" href="/shop">Shop par wapas jayein</a></p></div>`;
    document.title = "Product not found — Urban Bags";
    $("#pdMore").hidden = true;
  };
  if (!id) return notFound();

  let p;
  try { p = await UB.api("/api/products/" + id); } catch { return notFound(); }
  UB.cache.set(p.id, p);
  document.title = p.name + " — Urban Bags";
  $("#crumbName").textContent = p.name;
  $("#crumbStyle").textContent = (UB.STYLE_INFO[p.style] || [p.style])[0];
  $("#crumbStyle").href = "/shop?style=" + encodeURIComponent(p.style);

  const out = p.stock <= 0;
  const stockHTML = out ? `<span class="stock-out">Out of stock</span>`
    : p.stock <= 5 ? `<span class="stock-low">Sirf ${p.stock} bache hain!</span>`
    : `<span class="stock-ok">✔ In stock</span>`;
  let qty = 1;
  const maxQty = Math.max(1, Math.min(10, p.stock));

  root.innerHTML = `
    <div class="pd-img">${p.badge ? `<span class="tag ${p.badge === "New" ? "new" : ""}">${esc(p.badge)}</span>` : ""}${UB.pic(p)}</div>
    <div class="pd-info">
      <span class="style muted" style="text-transform:uppercase;letter-spacing:.12em;font-size:.78rem">${esc(p.style)}</span>
      <h1>${esc(p.name)}</h1>
      <div class="pd-meta"><span id="avgStars"></span>${stockHTML}<span><i class="dot" style="background:${UB.COLORS[p.color] || "#999"}"></i>${esc(p.color)}</span></div>
      <div class="pd-price">${rs(p.price)}</div>
      <p class="pd-desc">${esc(p.description)}</p>
      <div class="pd-actions">
        <div class="qty-lg"><button id="qMinus" aria-label="Decrease">−</button><input id="qVal" value="1" readonly aria-label="Quantity"><button id="qPlus" aria-label="Increase">+</button></div>
        <button class="btn btn-primary" id="addBtn" ${out ? "disabled" : ""}>${out ? "Out of stock" : "Add to Cart"}</button>
        <button class="btn btn-ghost" id="buyBtn" ${out ? "disabled" : ""}>Buy Now</button>
        <button class="btn btn-ghost" data-wish="${p.id}" aria-pressed="${UB.wish.has(p.id)}">${UB.wish.has(p.id) ? "♥ Saved" : "♡ Wishlist"}</button>
      </div>
      <ul class="pd-points">
        <li>1-year warranty on stitching &amp; zips</li><li>Quality finish &amp; sturdy hardware</li>
        <li>7-day easy returns</li><li>Free shipping over Rs. 8,000 • Cash on Delivery</li>
      </ul>
    </div>`;

  const qv = $("#qVal");
  $("#qMinus").onclick = () => { qty = Math.max(1, qty - 1); qv.value = qty; };
  $("#qPlus").onclick = () => { qty = Math.min(maxQty, qty + 1); qv.value = qty; };
  $("#addBtn").onclick = () => { UB.cart.add(p, qty); UB.toast(p.name + " cart mein add ho gaya"); UB.openDrawer(true); };
  $("#buyBtn").onclick = () => { UB.cart.add(p, qty); location.href = "/checkout"; };
  /* the heart button here is handled by common.js; just keep its label in sync */
  document.addEventListener("ub:wish", () => {
    const b = $(`button[data-wish="${p.id}"].btn`);
    if (b) b.textContent = UB.wish.has(p.id) ? "♥ Saved" : "♡ Wishlist";
  });

  /* reviews */
  async function loadReviews() {
    try {
      const { reviews } = await UB.api("/api/reviews?product_id=" + p.id);
      $("#revList").innerHTML = reviews.length
        ? reviews.map(r => `<div class="rev-item">${UB.stars(r.rating)}<p>${esc(r.text)}</p>
            <div class="who">${esc(r.name)}<span>${esc(r.role || "")} ${r.created ? "• " + UB.fmtDate(r.created) : ""}</span></div></div>`).join("")
        : `<p class="muted">Abhi tak koi review nahi. Pehla review aap likhein!</p>`;
      if (reviews.length) {
        const avg = Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length);
        $("#avgStars").innerHTML = UB.stars(avg) + ` <small class="muted">(${reviews.length})</small>`;
      }
    } catch { /* ignore */ }
  }
  loadReviews();
  const u = UB.auth.user(), rf = $("#revForm");
  if (u) rf.name.value = u.name;
  rf.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#revMsg"); msg.textContent = "";
    try {
      await UB.api("/api/reviews", { method: "POST", body: { name: rf.name.value, role: rf.role.value, rating: rf.rating.value, text: rf.text.value, product_id: p.id } });
      rf.text.value = ""; UB.toast("Review ke liye shukriya!"); loadReviews();
    } catch (err) { msg.textContent = err.message; }
  });

  /* related */
  try {
    const { products } = await UB.api("/api/products?style=" + encodeURIComponent(p.style));
    const rel = products.filter(x => x.id !== p.id).slice(0, 4);
    $("#relGrid").innerHTML = rel.map(x => UB.card(x)).join("");
    if (!rel.length) $("#relBlock").hidden = true;
  } catch { $("#relBlock").hidden = true; }
})();
