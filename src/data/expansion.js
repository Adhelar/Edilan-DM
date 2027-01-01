// Prices and weapon statistics: D&D Basic Rules (2014), chapter 5.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/equipment
const extraReferences = [
  ["Light Hammer", 2, "1d4 bludgeoning · light, thrown 20/60"],
  ["Sickle", 1, "1d4 slashing · light"],
  ["Dart", 0.05, "1d4 piercing · finesse, thrown 20/60"],
  ["Sling", 0.1, "1d4 bludgeoning · ammunition 30/120"],
  ["Battleaxe", 10, "1d8 slashing · versatile 1d10"],
  ["Flail", 10, "1d8 bludgeoning"],
  ["Glaive", 20, "1d10 slashing · heavy, reach, two-handed"],
  ["Greataxe", 30, "1d12 slashing · heavy, two-handed"],
  ["Halberd", 20, "1d10 slashing · heavy, reach, two-handed"],
  ["Lance", 10, "1d12 piercing · reach, special"],
  ["Maul", 10, "2d6 bludgeoning · heavy, two-handed"],
  ["Morningstar", 15, "1d8 piercing"],
  ["Pike", 5, "1d10 piercing · heavy, reach, two-handed"],
  ["Trident", 5, "1d6 piercing · thrown 20/60, versatile 1d8"],
  ["War Pick", 5, "1d8 piercing"],
  ["Warhammer", 15, "1d8 bludgeoning · versatile 1d10"],
  ["Whip", 2, "1d4 slashing · finesse, reach"],
].map(([name, price, desc]) => ({
  name,
  price,
  desc,
  type: "Weapon",
  category: "Weapons",
}));
for (const [name, price, desc] of [
  ["Abacus", 2, "Counting frame for accounts and trade."],
  ["Basket", 0.4, "Woven container for carrying supplies."],
  ["Bell", 1, "Small signalling bell."],
  ["Blanket", 0.5, "An extra layer for a cold night."],
  ["Bucket", 0.05, "Open container for water or loose goods."],
  ["Candle", 0.01, "Small portable light source."],
  ["Chalk (1 piece)", 0.01, "Mark a trail or sketch a map."],
])
  extraReferences.push({
    name,
    price,
    desc,
    type: "Equipment",
    category: "Adventuring Gear",
  });
for (const [material, price] of [
  ["Wheat", 0.01],
  ["Flour", 0.02],
  ["Salt", 0.05],
  ["Iron", 0.1],
  ["Copper", 0.5],
  ["Silver", 5],
])
  extraReferences.push({
    name: material + " (1 lb.)",
    price,
    desc: "Trade price per pound.",
    type: "Equipment",
    category: "Trade Goods",
  });
const originalGroups = new Map([
  ...[
    "Bread (loaf)",
    "Ale (mug)",
    "Meat (chunk)",
    "Cheese (hunk)",
    "Rations (1 day)",
  ].map((s) => [s, "Food & Drinks"]),
  ...["Agate", "Amethyst", "Topaz", "Emerald", "Ruby", "Diamond"].map((s) => [
    s,
    "Gemstones",
  ]),
]);
const typeGroups = new Map([
  ["Weapon", "Weapons"],
  ["Armor", "Armor & Shields"],
  ["Potion", "Potions"],
  ["Spell Scroll", "Spell Scrolls"],
  ["Wondrous Item", "Magic Items"],
  ["Trade Goods", "Trade Goods"],
  ["Services", "Services"],
]);
const referenceItems = [...seedItems, ...extraReferences].map((x) => ({
  rarity: "Mundane",
  source: "Basic Rules 2014 · Equipment",
  ...x,
  category:
    x.category ||
    originalGroups.get(x.name) ||
    typeGroups.get(x.type) ||
    "Adventuring Gear",
  referenceId:
    "2014:" +
    x.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/-$/, ""),
}));
referenceItems.push(...foundryItems);
const referencesByName = new Map(
  referenceItems.map((x) => [x.name.toLowerCase(), x]),
);
const referencesById = new Map(referenceItems.map((x) => [x.referenceId, x]));
const scrollPrices = [25, 75, 150, 300, 600, 1200, 2500, 5000, 10000, 25000];
