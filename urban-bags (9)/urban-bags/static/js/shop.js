(async () => {
  const { $, $$, esc } = UB;
  const m = await UB.meta();
  const sp = new URLSearchParams(location.search);
  const f = {
    q: sp.get("q") || "", styles: new Set(sp.getAll("style")), colors: new Set(sp.getAll("color")),
    min: sp.get("min_price") || "", max: sp.get("max_price") || "", sort: sp.get("sort") || "",
  };

  const qs = () => {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    f.styles.forEach(v => p.append("style", v));
    f.colors.forEach(v => p.append("color", v));
    if (f.min) p.set("min_price", f.min);
    if (f.max) p.set("max_price", f.max);
    if (f.sort) p.set("sort", f.sort);
    return p.toString();
  };

  function buildFilters() {
    $("#styleFilters").innerHTML = m.styles.map(s =>
      `<label class="chk"><input type="checkbox" data-style="${esc(s)}" ${f.styles.has(s) ? "checked" : ""}> ${esc(s)}</label>`).join("");
    $("#colorFilters").innerHTML = m.colors.map(c =>
      `<button type="button" class="sw ${f.colors.has(c) ? "on" : ""}" data-color="${esc(c)}" title="${esc(c)}" aria-label="${esc(c)}" aria-pressed="${f.colors.has(c)}" style="background:${UB.COLORS[c] || "#999"}"></button>`).join("");
    $("#minPrice").value = f.min; $("#maxPrice").value = f.max;
    if (m.min_price) { $("#minPrice").placeholder = m.min_price; $("#maxPrice").placeholder = m.max_price; }
    $("#sortSelect").value = f.sort;
  }

  function buildChips() {
    const chips = [];
    if (f.q) chips.push(["q", `Search: “${f.q}”`]);
    f.styles.forEach(s => chips.push(["style:" + s, s]));
    f.colors.forEach(c => chips.push(["color:" + c, c]));
    if (f.min || f.max) chips.push(["price", `Rs. ${f.min || "0"} – ${f.max || "∞"}`]);
    $("#chips").innerHTML = chips.map(([k, label]) =>
      `<span class="chip">${esc(label)}<button data-chip="${esc(k)}" aria-label="Remove filter">✕</button></span>`).join("");
  }

  async function load() {
    const s = qs();
    history.replaceState(null, "", "/shop" + (s ? "?" + s : ""));
    const one = f.styles.size === 1 ? [...f.styles][0] : null;
    $("#shopTitle").textContent = one ? (UB.STYLE_INFO[one] || [one])[0] : "All Bags";
    document.title = $("#shopTitle").textContent + " — Urban Bags";
    buildChips();
    try {
      const { products, count } = await UB.api("/api/products" + (s ? "?" + s : ""));
      $("#productGrid").innerHTML = products.map(p => UB.card(p)).join("");
      $("#emptyMsg").hidden = count > 0;
      $("#resultCount").textContent = count + (count === 1 ? " bag" : " bags");
    } catch (e) { UB.toast(e.message); }
  }

  document.addEventListener("change", e => {
    const s = e.target.dataset && e.target.dataset.style;
    if (s && e.target.type === "checkbox") {
      e.target.checked ? f.styles.add(s) : f.styles.delete(s);
      load();
    }
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.color) {
      const c = b.dataset.color;
      f.colors.has(c) ? f.colors.delete(c) : f.colors.add(c);
      b.classList.toggle("on"); b.setAttribute("aria-pressed", String(f.colors.has(c)));
      load();
    } else if (b.dataset.chip) {
      const [k, v] = b.dataset.chip.split(":");
      if (k === "q") { f.q = ""; $("#searchInput").value = ""; }
      else if (k === "style") f.styles.delete(v);
      else if (k === "color") f.colors.delete(v);
      else if (k === "price") { f.min = f.max = ""; }
      buildFilters(); load();
    }
  });
  $("#sortSelect").onchange = e => { f.sort = e.target.value; load(); };
  $("#applyPrice").onclick = () => { f.min = $("#minPrice").value; f.max = $("#maxPrice").value; load(); };
  $("#clearFilters").onclick = () => {
    f.q = f.min = f.max = f.sort = ""; f.styles.clear(); f.colors.clear();
    $("#searchInput").value = ""; buildFilters(); load();
  };
  $("#filterToggle").onclick = () => $("#filters").classList.toggle("open");

  buildFilters();
  load();
})();
