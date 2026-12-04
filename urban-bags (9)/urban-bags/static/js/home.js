(async () => {
  const { $, esc } = UB;
  const m = await UB.meta();

  $("#heroArt").innerHTML = m.hero
    ? `<img src="${esc(m.hero)}" alt="Urban Bags backpack, crossbody and tote collection">`
    : UB.bagSVG("backpack", "olive");

  $("#catGrid").innerHTML = m.styles.map(s => {
    const [title, sub] = UB.STYLE_INFO[s] || [s, ""];
    const img = m.category_images && m.category_images[s];
    const art = img ? `<img src="${esc(img)}" alt="${esc(title)}" loading="lazy">` : UB.bagSVG(s, "olive");
    return `<a class="cat" href="/shop?style=${encodeURIComponent(s)}"><div class="cat-img">${art}</div><h3>${esc(title)}</h3><p>${esc(sub)}</p></a>`;
  }).join("");

  try {
    const { products } = await UB.api("/api/products?bestseller=1");
    $("#bestGrid").innerHTML = products.map(p => UB.card(p)).join("");
  } catch (e) { UB.toast(e.message); }

  try {
    const { reviews } = await UB.api("/api/reviews");
    $("#reviewGrid").innerHTML = reviews.slice(0, 4).map(r =>
      `<div class="review">${UB.stars(r.rating)}<p>“${esc(r.text)}”</p>
        <div class="who">${esc(r.name)}<span>${esc(r.role || "")}</span></div></div>`).join("");
  } catch { /* reviews are optional */ }

  UB.bindNewsletter($("#subForm"), $("#subMsg"));
})();
