(() => {
  const { $, $$, esc, rs } = UB;
  const KEY = "ub_admin";
  const getTok = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
  const setTok = t => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* ignore */ } };
  const A = (path, body) => UB.api(path, { admin: true, ...(body ? { method: "POST", body } : {}) });

  function showLogin(msg) {
    $("#adminPanel").hidden = true; $("#adminLogin").hidden = false;
    $("#aErr").textContent = msg || "";
  }

  async function load() {
    let od, ms, pr;
    try {
      [od, ms, pr] = await Promise.all([A("/api/admin/orders"), A("/api/admin/messages"), UB.api("/api/products")]);
    } catch (e) {
      if (e.status === 401) { setTok(null); showLogin(); return; }
      showLogin(e.message); return;
    }
    $("#adminLogin").hidden = true; $("#adminPanel").hidden = false;
    const s = od.stats;
    $("#stats").innerHTML = [[s.orders, "Total orders"], [s.pending, "Pending"], [rs(s.revenue), "Revenue (non-cancelled)"], [s.users, "Customers"]]
      .map(([v, l]) => `<div class="stat"><strong>${esc(v)}</strong><span>${l}</span></div>`).join("");

    $("#ordersBody").innerHTML = od.orders.length ? od.orders.map(o => `<tr>
      <td><b>#${o.id}</b><br><small>${UB.fmtDate(o.created)}</small></td>
      <td>${esc(o.name)}<br><small>${esc(o.phone)}${o.email ? "<br>" + esc(o.email) : ""}</small></td>
      <td>${esc(o.address)}<br><small>${esc(o.city)}</small></td>
      <td>${o.items.map(i => `${esc(i.name)} × ${i.qty}`).join("<br>")}</td>
      <td><b>${rs(o.total)}</b><br><small>${esc(o.payment.toUpperCase())}${o.coupon ? " • " + esc(o.coupon) : ""}</small></td>
      <td><select data-status="${o.id}" aria-label="Order status">${od.statuses.map(st =>
        `<option value="${st}" ${st === o.status ? "selected" : ""}>${esc(UB.STATUS_LABEL[st] || st)}</option>`).join("")}</select></td></tr>`).join("")
      : `<tr><td colspan="6" class="muted">Abhi koi order nahi.</td></tr>`;

    $("#productsBody").innerHTML = pr.products.slice().sort((a, b) => a.id - b.id).map(p => `<tr>
      <td>${p.id}</td><td>${esc(p.name)}<br><small>${esc(p.style)} • ${esc(p.color)}</small></td>
      <td><input type="number" min="1" value="${p.price}" data-price="${p.id}" aria-label="Price"></td>
      <td><input type="number" min="0" value="${p.stock}" data-stock="${p.id}" aria-label="Stock"></td>
      <td><button class="btn btn-dark small" data-save="${p.id}">Save</button></td></tr>`).join("");

    $("#msgsBody").innerHTML = ms.messages.length ? ms.messages.map(m => `<tr>
      <td>${UB.fmtDate(m.created)}</td><td>${esc(m.name)}<br><small>${esc(m.email)}${m.phone ? "<br>" + esc(m.phone) : ""}</small></td>
      <td style="white-space:pre-wrap">${esc(m.message)}</td></tr>`).join("")
      : `<tr><td colspan="3" class="muted">Koi message nahi.</td></tr>`;
  }

  $("#adminLoginForm").addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const r = await UB.api("/api/admin/login", { method: "POST", body: { password: e.target.password.value } });
      setTok(r.token); e.target.reset(); load();
    } catch (ex) { $("#aErr").textContent = ex.message; }
  });

  document.addEventListener("change", async e => {
    const id = e.target.dataset && e.target.dataset.status;
    if (!id) return;
    try { await A(`/api/admin/orders/${id}/status`, { status: e.target.value }); UB.toast("Status update ho gaya"); load(); }
    catch (ex) { UB.toast(ex.message); load(); }
  });
  document.addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.save) {
      const id = b.dataset.save;
      try {
        await A(`/api/admin/products/${id}`, { price: $(`[data-price="${id}"]`).value, stock: $(`[data-stock="${id}"]`).value });
        UB.toast("Product save ho gaya");
      } catch (ex) { UB.toast(ex.message); }
    } else if (b.dataset.tab) {
      $$("[data-tab]").forEach(x => x.classList.toggle("on", x === b));
      $$(".atab").forEach(s => s.hidden = s.id !== b.dataset.tab);
    } else if (b.id === "adminLogout") { setTok(null); showLogin(); }
  });

  if (getTok()) load(); else showLogin();
})();
