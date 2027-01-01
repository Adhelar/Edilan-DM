const coins = { PC: 1, PA: 10, PE: 50, PO: 100, PP: 1000 };
// Decimal multiplication before rounding. One half copper rounds up.
function decimalParts(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw Error("Invalid amount");
  const [digits, exponent = "0"] = String(n).split("e");
  const [whole, fraction = ""] = digits.split(".");
  return [BigInt(whole + fraction), Number(exponent) - fraction.length];
}
function copperAtRate(price, rate = 100) {
  const [a, b] = decimalParts(price),
    [c, d] = decimalParts(rate);
  const power = b + d;
  if (power >= 0) return a * c * 10n ** BigInt(power);
  const divisor = 10n ** BigInt(-power);
  return (a * c + divisor / 2n) / divisor;
}

function cash(value, unit = "PO") {
  if (!Object.hasOwn(coins, unit)) unit = "PO";
  let rest = copperAtRate(value);
  const parts = [];
  const denominations = {
    PP: ["PP", "PO", "PA", "PC"],
    PO: ["PO", "PA", "PC"],
    PE: ["PE", "PA", "PC"],
    PA: ["PA", "PC"],
    PC: ["PC"],
  };
  for (const coin of denominations[unit]) {
    const size = BigInt(coins[coin]),
      count = rest / size;
    if (count) parts.push(String(count) + " " + coin);
    rest %= size;
  }
  return parts.join(" ") || "0 " + unit;
}
function coinInputs(prefix, price) {
  const pc = price == null ? 0n : copperAtRate(price);
  return ["PA", "PC"]
    .map(
      (coin, i) =>
        "<label>" +
        coin +
        ' <input min="0" step="1" type="number" id="' +
        prefix +
        coin +
        '" placeholder="0" value="' +
        ((pc / (i ? 1n : 10n)) % 10n || "") +
        '"></label>',
    )
    .join("");
}
function coinTotal(prefix, unit) {
  const fields = [prefix, prefix + "PA", prefix + "PC"].map((id) => $(id));
  if (
    fields.some(
      (f) =>
        f.validity?.badInput || !Number.isSafeInteger(+f.value) || +f.value < 0,
    )
  )
    throw Error("Use whole coins");
  if (fields.every((f) => f.value === "")) return null;
  const total = fields.reduce(
    (sum, f, i) =>
      sum + BigInt(+f.value) * BigInt(coins[[unit, "PA", "PC"][i]]),
    0n,
  );
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) throw Error("Amount too large");
  return Number(total) / 100;
}
function asGold(value, unit) {
  if (!Object.hasOwn(coins, unit)) throw Error("Unknown currency");
  const [amount, power] = decimalParts(value);
  const n = Number(String(amount * BigInt(coins[unit])) + "e" + (power - 2));
  if (!Number.isFinite(n)) throw Error("Price too high");
  return n;
}
function categories() {
  return [
    ...new Set([
      ...baseCats,
      ...(data.categories || []),
      ...data.items.map((x) => x.category).filter(Boolean),
      ...data.cities.flatMap((c) => Object.keys(c.rates || {})),
    ]),
  ];
}
function category(x) {
  if (x.category) return x.category;
  if (typeGroups.has(x.type)) return typeGroups.get(x.type);
  const known = referencesByName.get(x.name?.toLowerCase());
  if (known) return known.category;
  if (/\b(rations?|bread|cheese|ale|wine|meal|meat|food)\b/i.test(x.name))
    return "Food & Drinks";
  if (
    /\b(ruby|diamond|emerald|sapphire|agate|gemstone|amethyst|topaz|opal)\b/i.test(
      x.name,
    )
  )
    return "Gemstones";
  return "Adventuring Gear";
}
function factor(c, k) {
  return (
    (c?.rates && Object.hasOwn(c.rates, k) ? c.rates[k] : null) ??
    c?.mult ??
    100
  );
}
function quote(x, c) {
  const group = category(x),
    rate = factor(c, group);
  const copper = x.price == null ? null : copperAtRate(x.price, rate);
  return {
    category: group,
    basePrice: x.price,
    rate,
    copper,
    price: copper === null ? null : Number(copper) / 100,
  };
}
function localPrice(x, c) {
  return quote(x, c).price;
}
function setRate(i, j, v) {
  const c = data.cities[i],
    k = categories()[j];
  if (
    !c ||
    (j !== -1 && !k) ||
    String(v).trim() === "" ||
    !Number.isFinite(+v) ||
    +v < 0 ||
    +v > 1000
  ) {
    status("Enter a rate between 0 and 1000%.");
    return false;
  }
  if (j === -1) c.mult = +v;
  else c.rates = { ...c.rates, [k]: +v };
  return save();
}
function refreshRates(i) {
  const c = data.cities[i];
  categories().forEach((k, j) => {
    const field = $("rate-" + i + "-" + j);
    if (!field) return;
    const custom = Object.hasOwn(c.rates || {}, k);
    field.value = factor(c, k);
    $("inherit-" + i + "-" + j).disabled = !custom;
    $("inherit-" + i + "-" + j).textContent = custom
      ? "Use city rate"
      : "Inherited";
  });
}
function changeRate(field, i, j) {
  if (!setRate(i, j, field.value))
    field.value =
      j === -1
        ? (data.cities[i].mult ?? 100)
        : factor(data.cities[i], categories()[j]);
  refreshRates(i);
}
function inheritRate(i, j) {
  const c = data.cities[i],
    k = categories()[j];
  if (!Object.hasOwn(c.rates || {}, k)) return;
  delete c.rates[k];
  save();
  refreshRates(i);
}
function addCategory() {
  const n = prompt("Category name")?.trim();
  if (n && !categories().includes(n)) {
    data.categories = [...(data.categories || []), n];
    save();
    render();
  }
}
function cityUI() {
  return (
    '<h2>Regional Economy</h2><p>100% = base price. Categories inherit the city rate until edited.</p><button onclick="addCity()">+ City</button><button onclick="addCategory()">+ Category</button>' +
    data.cities
      .map(
        (c, i) =>
          `<article><h3>${esc(c.name)}</h3><label>City rate (%) <input id="city-${i}" type="number" step="any" min="0" max="1000" value="${esc(c.mult ?? 100)}" onchange="changeRate(this,${i},-1)"></label><div class="rates">${categories()
            .map((k, j) => {
              const custom = Object.hasOwn(c.rates || {}, k);
              return `<div><label>${esc(k)} (%)<input type="number" id="rate-${i}-${j}" step="any" min="0" max="1000" value="${esc(factor(c, k))}" onchange="changeRate(this,${i},${j})"></label><button id="inherit-${i}-${j}" onclick="inheritRate(${i},${j})" ${custom ? "" : "disabled"}>${custom ? "Use city rate" : "Inherited"}</button></div>`;
            })
            .join(
              "",
            )}</div><button onclick="resetRates(${i})">Reset to 100%</button><button onclick="deleteCity(${i})">Delete city</button></article>`,
      )
      .join("")
  );
}
function resetRates(i) {
  if (confirm("Reset the city and all category prices to 100%?")) {
    data.cities[i].mult = 100;
    data.cities[i].rates = {};
    save();
    render();
  }
}
function deleteCity(i) {
  const c = data.cities[i];
  if (!c) return;
  if (data._edilanShops?.some((m) => m.cityId === c._edilanId))
    return alert("Move or delete this city's merchants first.");
  if (
    !confirm(
      "Delete " + c.name + " including regional prices and its schedule?",
    )
  )
    return;
  updateCampaign(() => {
    checkpoint("deletion", JSON.stringify(data));
    data.cities.splice(i, 1);
  });
}
function addCity() {
  const name = prompt("City name");
  if (name) {
    data.cities.push({ name, mult: 100 });
    save();
    render();
  }
}
function regionalPrices() {
  const c = data.cities[+$("pc").value],
    q = $("ps").value,
    k = $("pfilter")?.value || "All",
    unit = $("currency")?.value || "PO";
  $("pr").innerHTML =
    catalog()
      .filter(
        (x) =>
          x.price != null &&
          matchesItem(x, q) &&
          (k === "All" || category(x) === k),
      )
      .map((x) => {
        const result = quote(x, c);
        return `<article>${esc(x.name)} <b>${cash(result.price, unit)}</b><small> · Base ${cash(x.price, unit)} · ${esc(result.category)} · ${esc(result.rate)}%</small></article>`;
      })
      .join("") || "<p>No matching prices.</p>";
}
