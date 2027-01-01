function stockIcon(x) {
  const icons = new Map([
    ["Weapons", "⚔️"],
    ["Armor & Shields", "🛡️"],
    ["Adventuring Gear", "🎒"],
    ["Food & Drinks", "🍞"],
    ["Potions", "🧪"],
    ["Gemstones", "💎"],
    ["Spell Scrolls", "📜"],
    ["Magic Items", "🪄"],
    ["Trade Goods", "⚖️"],
    ["Services", "🔧"],
  ]);
  return (
    '<span aria-hidden="true">' + (icons.get(category(x)) || "📦") + "</span>"
  );
}
function merchantUI() {
  return (
    merchantDesk() +
    `<article><label>City <select id="mc">${data.cities.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("")}</select></label><label>Specialty <select id="ms">${opts(specialties, "General Store")}</select></label><label>Stock draws <input id="mq" type="number" min="1" max="50" value="8"></label><button onclick="merchantRoll()">Generate inventory</button></article><div id="merchantresult"></div>`
  );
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
  if (["Gold (1 lb.)", "Platinum (1 lb.)"].includes(x.name))
    return shop === "Jeweler";
  if (x.rarity === "Artifact") return false;
  const mundane = !x.rarity || x.rarity === "Mundane";
  switch (shop) {
    case "General Store":
      return (
        mundane &&
        !(x.referenceId?.startsWith?.("dnd5e:") && x.price > 100) &&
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

function drawInventory(s, count) {
  const items = catalog();
  const p = items.filter((x) => !scrollReferences.has(x) && stocks(s, x));
  if (s === "Magic Shop")
    for (let l = 0; l <= 3; l++)
      p.push({
        ...scroll(l),
        type: "Spell Scroll",
        price: scrollPrices[l],
      });

  const drawn = new Map();
  for (let i = 0; i < count && p.length; i++) {
    const x = p[Math.floor(Math.random() * p.length)];
    if (!drawn.has(x))
      drawn.set(x, { item: x, index: items.indexOf(x), qty: 0 });
    drawn.get(x).qty++;
  }
  return [...drawn.values()];
}
function merchantRoll() {
  const city = +$("mc").value,
    c = data.cities[city],
    s = $("ms").value;
  shopLabel = s + " — " + (c?.name || "");
  const rows = drawInventory(s, num("mq", 1, 50));
  quickContext = { city, specialty: s, rows, epoch };
  merchantStock = rows.map(({ item, qty }) => ({
    ...item,
    qty,
    price: localPrice(item, c),
  }));
  $("merchantresult").innerHTML =
    `<article><h3>${esc(c?.name || "")} — ${esc(s)}</h3>${merchantStock.map((x) => `<p>${stockIcon(x)} ${x.qty} × ${esc(x.name)} — ${cash(x.price)} each</p>`).join("")}<button onclick="saveMerchant(this)">Save inventory</button><button onclick="shopEditor('quick')">Save as merchant</button></article>`;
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
