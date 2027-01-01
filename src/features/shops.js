function readField(id) {
  const f = $(id);
  if (f.value.trim() === "" || !Number.isFinite(+f.value))
    throw Error("Complete all numeric fields.");
  return +f.value;
}
function shopField(label, id, value, min = 0, max = 999999, step = 1) {
  return `<label>${label}<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
}
function chooseShop(i) {
  selectedShop = data._edilanShops?.[i]?.id ?? null;
  render();
}
function shopEditor(mode) {
  if (!data.cities.length) {
    alert("Add a city in Cities first.");
    return;
  }
  const m = mode === "edit" ? currentShop() : null;
  const quick = mode === "quick" ? quickContext : null;
  if (mode === "quick" && (!quick || quick.epoch !== epoch)) {
    alert("Generate the inventory again.");
    return;
  }
  editing = true;
  $("main").innerHTML =
    `<h2>${m ? "Edit merchant" : "New merchant"}</h2><article class="shop"><label>Shop or merchant name<input id="shopName" value="${esc(m?.name)}" placeholder="Merchant name"></label>
 <div class="filters"><label>City<select id="shopCity">${data.cities.map((c, i) => `<option value="${i}" ${(m ? m.cityId === c._edilanId : quick?.city === i) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
 <label>Specialty<select id="shopType" ${quick || m?.stock.length ? "disabled" : ""}>${opts(specialties, m?.specialty || quick?.specialty || specialties[0])}</select></label></div>
 ${m?.stock.length ? "<small>Empty the inventory before changing specialty.</small>" : ""}
 <h3>Merchant purse</h3><div class="filters">${shopField("PO", "funds", Math.floor((m?.funds ?? 10000) / 100), 0, 1000000000000)}${coinInputs("funds", (m?.funds ?? 10000) / 100)}</div>
 <h3>Rates applied to regional prices</h3><div class="filters">${shopField("Merchant sells (%)", "sellRate", m?.sell ?? 100, 0, 1000, "any")}${shopField("Merchant buys (%)", "buyRate", m?.buy ?? 50, 0, 1000, "any")}${shopField("Restock every (days)", "period", m?.period ?? 7)}</div>
 <label>Notes / NPC<textarea id="shopNotes">${esc(m?.notes)}</textarea></label>
 ${m ? "" : quick ? "<p>Keep the generated stock.</p>" : shopField("Initial stock draws (0 for empty)", "initial", 8, 0, 50)}
 <button onclick="storeShop('${mode}')">Save merchant</button><button onclick="render()">Cancel</button></article>`;
}
function storeShop(mode) {
  updateShop((existing) => {
    const city = data.cities[readField("shopCity")];
    const fields = {
      name: $("shopName").value.trim(),
      cityId: city?._edilanId,
      specialty: $("shopType").value,
      notes: $("shopNotes").value,
      funds: Number(copperAtRate(coinTotal("funds", "PO") ?? 0)),
      sell: readField("sellRate"),
      buy: readField("buyRate"),
      period: readField("period"),
    };
    settingsOK(fields);
    if (mode === "edit") {
      const before = existing.funds;
      if (existing.stock.length && existing.specialty !== fields.specialty)
        throw Error("Empty the stock first.");
      if (existing.period !== fields.period) existing.last = existing.day;
      Object.assign(existing, fields);
      journal(existing, "Settings updated", "", 0, 0, before);
      return existing;
    }
    const m = newShop(fields);
    if (mode === "quick") {
      if (!quickContext || quickContext.epoch !== epoch)
        throw Error("Generate stock again.");
      const items = catalog();
      for (const row of quickContext.rows)
        addStock(m, row.index >= 0 ? items[row.index] : row.item, row.qty);
    } else {
      const count = readField("initial");
      if (!countOK(count) || count > 50) throw Error("Choose 0–50 draws.");
      for (const row of drawInventory(m.specialty, count))
        addStock(m, row.item, row.qty);
    }
    journal(m, "Opened");
    data._edilanShops.push(m);
    return m;
  });
}
function deleteMerchant() {
  const m = currentShop();
  if (!m || !confirm("Delete " + m.name + " including inventory and ledger?"))
    return;
  updateShop((shop) => {
    checkpoint("deletion", JSON.stringify(data));
    data._edilanShops.splice(data._edilanShops.indexOf(shop), 1);
    selectedShop = null;
  });
}
function merchantDesk() {
  const shops = data._edilanShops || [],
    m = currentShop();
  return `<section class="shop"><div class="shopbar"><label>Saved merchants<select id="shops" onchange="chooseShop(+this.value)"><option value="-1">Select a shop (${shops.length})</option>${shops.map((shop, i) => `<option value="${i}" ${m === shop ? "selected" : ""}>${esc(shop.name)} · ${esc(data.cities.find((c) => c._edilanId === shop.cityId)?.name)}</option>`).join("")}</select></label><button onclick="shopEditor('new')">+ New merchant</button></div>${m ? shopDetail(m) : ""}</section><h3>Quick inventory</h3>`;
}
function shopDetail(m) {
  const items = catalog(),
    city = data.cities.find((c) => c._edilanId === m.cityId);
  return `<article><h2>${esc(m.name)}</h2><p>${esc(city.name)} · ${esc(m.specialty)} · Day ${m.day}</p>
 <div class="shopbar"><b>Purse · ${cash(m.funds / 100)}</b><span>Sells ${m.sell}% · Buys ${m.buy}%</span><button onclick="shopEditor('edit')">Edit merchant</button><button onclick="deleteMerchant()">Delete merchant</button></div>
 ${m.notes ? "<pre>" + esc(m.notes) + "</pre>" : ""}
 <p>Next restock · Day ${m.last + m.period} (every ${m.period} days)</p>
 <div class="shopbar">${shopField("Campaign days", "days", 1, 1)}<button onclick="shopAction('advance')">Advance days</button><button onclick="shopAction('restock')">Restock now</button></div>
 </article><h3>Inventory · ${m.stock.reduce((s, x) => s + x.qty, 0)} units</h3>
 <div class="shopbar"><label>Catalogue<select id="addItem">${items.map((x, i) => (stocks(m.specialty, x) ? `<option value="${i}">${esc(x.name)} · Buy ${bidLabel(m, x, city)} · #${i + 1}</option>` : "")).join("")}</select></label>${shopField("Quantity", "addQty", 1, 1)}<button onclick="shopAction('add')">Add stock</button><button onclick="shopAction(&#39;purchase&#39;)">Buy from player</button></div>
 <small>Sell and buy are from the merchant’s perspective. Add stock is a free DM adjustment. Buy from player pays from the merchant’s purse. Player balances are not tracked.</small>
 ${m.stock.map((l, i) => stockCard(m, l, i, items)).join("") || "<p>Empty inventory. Add an item above.</p>"}
 <details><summary>Merchant ledger (${m.journal.length})</summary>${m.journal.map((t) => `<article><small>Day ${t.day} · ${esc(t.at.slice(0, 10))}</small><p>${esc(t.action)} ${t.name ? esc(t.name) + " × " + t.qty : ""} ${["Sold", "Bought"].includes(t.action) ? " · " + cash(t.total / 100) : ""}</p><small>Purse · ${cash(t.before / 100)} → ${cash(t.after / 100)}</small></article>`).join("")}</details>`;
}
function stockCard(m, l, i, items) {
  const q = shopQuote(m, l, items);
  const price = (v) => (v == null ? "Unavailable" : cash(v / 100));
  return `<article class="stock"><b>${stockIcon(l.item)} ${esc(q.name)}</b> · ${l.qty} in stock · Target ${l.target}
 ${q.snapshot ? "<small> · Stored price</small>" : ""}
 <div class="shopbar">${shopField("Units", "move" + i, 1, 1)}
 <button ${!l.qty || q.sell === null ? "disabled" : ""} onclick="shopAction('sell',${i})">Sell · ${price(q.sell)} each</button>
 <button ${q.buy === null || m.funds < q.buy ? "disabled" : ""} onclick="shopAction('buy',${i})">Buy · ${price(q.buy)} each</button></div>
 <details><summary>Adjust stock</summary><div class="shopbar">${shopField("On hand", "qty" + i, l.qty)}${shopField("Restock to", "target" + i, l.target)}<button onclick="shopAction('adjust',${i})">Apply</button><button onclick="if(confirm('Remove this stock line?'))shopAction('remove',${i})">Remove</button></div></details></article>`;
}
function bidLabel(m, x, city) {
  const bid = merchantPrices(m, x, city).buy;
  return bid === null ? "unavailable" : cash(bid / 100);
}
