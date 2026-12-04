(async () => {
  const { $ } = UB;
  let all = [];
  try { all = (await UB.api("/api/products")).products; } catch (e) { UB.toast(e.message); }

  function render() {
    const ids = new Set(UB.wish.ids());
    const list = all.filter(p => ids.has(p.id));
    $("#wishGrid").innerHTML = list.map(p => UB.card(p)).join("");
    $("#wishEmpty").hidden = list.length > 0;
    $("#wishCountTxt").textContent = list.length ? `${list.length} saved ${list.length === 1 ? "bag" : "bags"}` : "";
  }
  render();
  document.addEventListener("ub:wish", render);
})();
