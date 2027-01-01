function merchantUI() {
  return `<article><label>City <select id="mc">${data.cities.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("")}</select></label><label>Specialty <select id="ms">${opts(["General Store", "Blacksmith", "Alchemist", "Magic Shop", "Jeweler"], "General Store")}</select></label><label>Stock draws <input id="mq" type="number" min="1" max="50" value="8"></label><button onclick="merchantRoll()">Generate inventory</button></article><div id="merchantresult"></div>`;
}
let shopLabel,
  merchantStock = [];

function stocks(shop, x) {
  if (x.price == null) return false;
  const group = category(x);
  if (
    group === "Gemstones" ||
    referencesByName.get(x.name.toLowerCase())?.category === "Gemstones"
  )
    return shop === "Jeweler";
  const mundane = !x.rarity || x.rarity === "Mundane";
  switch (shop) {
    case "General Store":
      return (
        mundane &&
        ["Equipment", "Trade Goods"].includes(x.type) &&
        ["Adventuring Gear", "Trade Goods", "Food & Drinks"].includes(group)
      );
    case "Blacksmith":
      return mundane && ["Weapon", "Armor"].includes(x.type);
    case "Alchemist":
      return x.type === "Potion" || group === "Potions";
    case "Magic Shop":
      return (
        ["Wondrous Item", "Spell Scroll"].includes(x.type) ||
        group === "Magic Items" ||
        (!mundane && ["Weapon", "Armor"].includes(x.type))
      );
    default:
      return false;
  }
}
function merchantRoll() {
  let c = data.cities[+$("mc").value],
    s = $("ms").value;
  const p = catalog().filter((x) => stocks(s, x));
  if (s === "Magic Shop")
    for (let l = 0; l <= 3; l++)
      p.push({
        ...scroll(l),
        type: "Spell Scroll",
        price: scrollPrices[l],
      });
  shopLabel = s + " — " + (c?.name || "");
  merchantStock = [];
  const drawn = new Map();
  for (let i = 0; i < num("mq", 1, 50) && p.length; i++) {
    let x = p[Math.floor(Math.random() * p.length)],
      old = drawn.get(x);
    if (old) old.qty++;
    else {
      const line = { ...x, qty: 1, price: localPrice(x, c) };
      drawn.set(x, line);
      merchantStock.push(line);
    }
  }
  $("merchantresult").innerHTML =
    `<article><h3>${esc(c?.name || "")} — ${esc(s)}</h3>${merchantStock.map((x) => `<p>${x.qty} × ${esc(x.name)} — ${cash(x.price)} each</p>`).join("")}<button onclick="saveMerchant(this)">Save inventory</button></article>`;
}
function saveMerchant(b) {
  data.history.unshift(
    "Merchant: " +
      shopLabel +
      "\n" +
      merchantStock
        .map((x) => x.qty + " × " + x.name + " — " + cash(x.price))
        .join("\n"),
  );
  save();
  b.disabled = true;
}
