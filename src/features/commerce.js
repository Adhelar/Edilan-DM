// Prices on catalogue entries are in PO. Ledgers and balances are whole PC.
const specialties = [
  "General Store",
  "Blacksmith",
  "Alchemist",
  "Magic Shop",
  "Jeweler",
];
let selectedShop = null,
  quickContext = null;
const moneyOK = (n) =>
  Number.isSafeInteger(n) && n >= 0 && n <= 100000000000000;
const countOK = (n) => Number.isInteger(n) && n >= 0 && n <= 999999;
const percentOK = (n) => Number.isFinite(n) && n >= 0 && n <= 1000;
function validateShops(doc) {
  if (!Object.hasOwn(doc, "_edilanShops")) return;
  const ids = new Set();
  function unique(id) {
    if (typeof id !== "string" || !id || ids.has(id)) return false;
    ids.add(id);
    return true;
  }
  if (
    !Array.isArray(doc._edilanShops) ||
    !doc._edilanShops.every(
      (m) =>
        named(m) &&
        m.name.trim() &&
        unique(m.id) &&
        doc.cities.some(
          (c) => c._edilanId === m.cityId && typeof m.cityId === "string",
        ) &&
        specialties.includes(m.specialty) &&
        typeof m.notes === "string" &&
        moneyOK(m.funds) &&
        percentOK(m.sell) &&
        percentOK(m.buy) &&
        m.buy <= m.sell &&
        countOK(m.day) &&
        countOK(m.period) &&
        m.period > 0 &&
        countOK(m.last) &&
        m.last <= m.day &&
        Array.isArray(m.stock) &&
        m.stock.every(
          (l) =>
            record(l) &&
            unique(l.id) &&
            typeof l.link === "string" &&
            named(l.item) &&
            number(l.item.price) &&
            typeof l.item.category === "string" &&
            countOK(l.qty) &&
            countOK(l.target),
        ) &&
        Array.isArray(m.journal) &&
        m.journal.every(
          (t) =>
            record(t) &&
            typeof t.at === "string" &&
            countOK(t.day) &&
            typeof t.action === "string" &&
            typeof t.name === "string" &&
            moneyOK(t.before) &&
            moneyOK(t.after) &&
            countOK(t.qty) &&
            moneyOK(t.unit) &&
            moneyOK(t.total) &&
            t.total === t.qty * t.unit,
        ),
    )
  )
    throw Error("Invalid merchant data");
}
function currentShop() {
  return data._edilanShops?.find((m) => m.id === selectedShop);
}
function settingsOK(m) {
  if (!m.name.trim() || !m.cityId || !specialties.includes(m.specialty))
    throw Error("Choose a city, specialty and name.");
  if (
    !moneyOK(m.funds) ||
    !percentOK(m.buy) ||
    !percentOK(m.sell) ||
    m.buy > m.sell
  )
    throw Error(
      "Use a valid purse and rates from 0 to 1000%. Buy rate cannot exceed sell rate.",
    );
  if (!countOK(m.period) || !m.period)
    throw Error("Restock interval must be at least one day.");
}
function newShop(settings) {
  settingsOK(settings);
  return {
    ...settings,
    id: newIdentity(),
    stock: [],
    journal: [],
    day: 0,
    last: 0,
  };
}
function addStock(m, x, qty) {
  if (!x || !stocks(m.specialty, x))
    throw Error("This item does not match the specialty.");
  if (!countOK(qty) || !qty) throw Error("Enter a positive whole quantity.");
  const link = x._edilanId
    ? "item:" + x._edilanId
    : x.referenceId
      ? "ref:" + x.referenceId
      : "scroll:" + x.name;
  const line = m.stock.find((l) => l.link === link);
  if (line) {
    if (!countOK(line.qty + qty) || !countOK(line.target + qty))
      throw Error("Stock limit exceeded.");
    line.qty += qty;
    line.target += qty;
    return;
  }
  m.stock.push({
    id: newIdentity(),
    link,
    qty,
    target: qty,
    item: {
      name: x.name,
      category: category(x),
      price: +x.price,
      desc: x.desc || "",
    },
  });
}
function shopQuote(m, line, items = catalog()) {
  const city = data.cities.find((c) => c._edilanId === m.cityId);
  const linked = line.link.startsWith("item:")
    ? items.find((x) => "item:" + x._edilanId === line.link)
    : line.link.startsWith("ref:")
      ? referencesById.get(line.link.slice(4))
      : null;
  const x = linked?.price != null ? linked : line.item;
  return {
    ...merchantPrices(m, x, city),
    snapshot: linked?.price == null && !line.link.startsWith("scroll:"),
  };
}
function merchantPrices(m, x, city) {
  const regional = quote(x, city).copper;
  function apply(rate) {
    const [amount, power] = decimalParts(rate);
    const denominator = 10n ** BigInt(2 - power);
    const pc = Number((regional * amount + denominator / 2n) / denominator);
    return moneyOK(pc) ? pc : null;
  }
  return {
    name: x.name,
    buy: apply(m.buy),
    sell: apply(m.sell),
  };
}
function journal(m, action, name = "", qty = 0, unit = 0, before = m.funds) {
  const t = {
    at: new Date().toISOString(),
    day: m.day,
    action,
    name,
    qty,
    unit,
    total: qty * unit,
    before,
    after: m.funds,
  };
  m.journal.unshift(t);
  return t;
}
function trade(m, line, side, qty) {
  if (!line || !["sell", "buy"].includes(side) || !countOK(qty) || !qty)
    throw Error("Invalid transaction quantity.");
  const q = shopQuote(m, line),
    unit = q[side],
    total = unit * qty,
    sign = side === "sell" ? 1 : -1;
  const balance = m.funds + sign * total,
    remaining = line.qty - sign * qty;
  if (!moneyOK(unit) || !moneyOK(total)) throw Error("Price out of range.");
  if (!countOK(remaining))
    throw Error("Insufficient stock or quantity limit reached.");
  if (!moneyOK(balance))
    throw Error("Insufficient merchant funds or purse limit reached.");
  const before = m.funds;
  m.funds = balance;
  line.qty = remaining;
  return journal(
    m,
    side === "sell" ? "Sold" : "Bought",
    q.name,
    qty,
    unit,
    before,
  );
}
function restock(m) {
  for (const line of m.stock) line.qty = Math.max(line.qty, line.target);
  m.last = m.day;
  journal(m, "Restocked");
}
function advanceShop(m, days) {
  if (!countOK(days) || !days || !countOK(m.day + days))
    throw Error("Enter a valid number of days.");
  m.day += days;
  const elapsed = m.day - m.last;
  if (elapsed >= m.period) {
    restock(m);
    m.last = m.day - (elapsed % m.period);
  }
}
// Only publish changes after the entire candidate document has passed validation.
function updateShop(change) {
  return updateCampaign(() => {
    data._edilanShops ??= [];
    const m = change(currentShop());
    if (m) selectedShop = m.id;
  });
}
function updateCampaign(apply) {
  const original = data,
    previous = selectedShop;
  try {
    if (blocked || unsaved)
      throw Error(
        "Storage unavailable. Export the workspace before continuing.",
      );
    checkState();
    data = prepareDocument(original);
    apply();
    validate(data);
    if (!save()) {
      data = original;
      selectedShop = previous;
      unsaved = false;
      status("Change cancelled. Check storage and retry.");
      return false;
    }
  } catch (e) {
    data = original;
    selectedShop = previous;
    alert(e.message);
    return false;
  }
  editing = false;
  render();
  return true;
}
function shopAction(action, index) {
  updateShop((m) => {
    if (!m) throw Error("Select a shop first.");
    const line = m.stock[index];
    if (action === "sell" || action === "buy" || action === "purchase") {
      let target = line,
        amount;
      if (action === "purchase") {
        const item = catalog()[readField("addItem")];
        if (!item || !stocks(m.specialty, item))
          throw Error("Choose an eligible item.");
        const link = item._edilanId
          ? "item:" + item._edilanId
          : "ref:" + item.referenceId;
        target = m.stock.find((l) => l.link === link);
        if (!target) {
          addStock(m, item, 1);
          target = m.stock.at(-1);
          target.qty = target.target = 0;
        }
        amount = readField("addQty");
      } else amount = readField("move" + index);
      const t = trade(
        m,
        target,
        action === "purchase" ? "buy" : action,
        amount,
      );
      data.history.unshift(
        m.name +
          " · Day " +
          t.day +
          " · " +
          t.action +
          " " +
          t.qty +
          " × " +
          t.name +
          " — " +
          cash(t.total / 100),
      );
    } else if (action === "add") {
      const x = catalog()[readField("addItem")];
      addStock(m, x, +$("addQty").value);
      journal(m, "Added stock", x.name, +$("addQty").value);
    } else if (action === "adjust") {
      const qty = readField("qty" + index),
        target = readField("target" + index);
      if (!countOK(qty) || !countOK(target))
        throw Error("Use whole nonnegative quantities.");
      line.qty = qty;
      line.target = target;
      journal(m, "Stock adjusted", shopQuote(m, line).name, qty);
    } else if (action === "remove") {
      m.stock.splice(index, 1);
      journal(m, "Removed stock", line.item.name);
    } else if (action === "restock") restock(m);
    else if (action === "advance") advanceShop(m, readField("days"));
    else throw Error("Unknown action.");
  });
}
