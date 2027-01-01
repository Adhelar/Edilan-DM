const scrollsByLevel = spells.map(() => []);
const scrollReferences = new Set();
for (const spell of spellLibrary) {
  const l = spell.level;
  const item = {
    name: "Spell Scroll of " + spell.name,
    type: "Spell Scroll",
    category: "Spell Scrolls",
    rarity: rarity[l],
    referenceId: "scroll:" + spell.id,
    source: "SRD 5.1 · 2014",
    price: scrollPrices[l],
    desc: `${l === 0 ? "Cantrip" : "Level " + l} · ${rarity[l]} · Save DC ${[13, 13, 13, 15, 15, 17, 17, 18, 18, 19][l]} · Spell attack +${[5, 5, 5, 7, 7, 9, 9, 10, 10, 11][l]}. Single-use spell scroll (2014 rules).`,
  };
  scrollsByLevel[l].push(item);
  scrollReferences.add(item);
  referenceItems.push(item);
  referencesById.set(item.referenceId, item);
  referencesByName.set(item.name.toLowerCase(), item);
}
function scroll(l) {
  const choices = scrollsByLevel[l];
  return { ...choices[Math.floor(Math.random() * choices.length)] };
}
function spellUI() {
  return `<label>Search spells <input type="search" oninput="$('spellList').innerHTML=spellList(this.value)"></label><div id="spellList">${spellList("")}</div>`;
}
function spellList(query) {
  const q = normalizedSearch(query.trim());
  return (
    scrollsByLevel
      .map((group, l) => {
        const rows = spellLibrary
          .filter((s) => s.level === l)
          .map((s, i) => {
            if (!normalizedSearch(s.name + " " + s.info).includes(q)) return "";
            return `<details><summary>${esc(s.name)}</summary><p>${esc(s.info)}</p><p style="white-space:pre-line">${esc(s.desc)}</p><small>Scroll · ${cash(group[i].price)} · ${esc(group[i].desc)}</small></details>`;
          })
          .join("");
        return rows
          ? `<article><h3>${l ? "Level " + l : "Cantrips"}</h3>${rows}</article>`
          : "";
      })
      .join("") || "<p>No matching spells.</p>"
  );
}
let currentLoot;
function weighted(a) {
  let t = a.reduce((s, x) => s + Math.max(0, +x.weight || 0), 0);
  if (!t) return null;
  let r = Math.random() * t;
  return a.find((x) => (r -= Math.max(0, +x.weight || 0)) < 0) || null;
}
function poolLoot(kind, max, level, budget) {
  let rank = rarities.indexOf(max);
  let p = catalog().filter(
    (x) =>
      !scrollReferences.has(x) &&
      x.price != null &&
      Number(x.price) >= 0 &&
      copperAtRate(x.price) <= copperAtRate(budget) &&
      rarities.indexOf(x.rarity) >= 0 &&
      rarities.indexOf(x.rarity) <= rank &&
      (kind === "Any" || kind === x.type),
  );
  if (kind === "Any" || kind === "Spell Scroll") {
    for (let l = 0; l <= level; l++) {
      let price = scrollPrices[l];
      if (price <= budget && rarities.indexOf(rarity[l]) <= rank)
        p.push({
          ...scroll(l),
          type: "Spell Scroll",
          rarity: rarity[l],
          price,
          weight: 10 - l,
        });
    }
  }
  return p.map((x) => ({ ...x, weight: x.weight || 1 }));
}
// Try the usual weighted draw first. Search distinct prices only on shortfall.
function minimumRewards(kind, max, level, budget, count, minimum) {
  const low = copperAtRate(minimum),
    high = copperAtRate(budget);
  if (low > high) return [];
  const draw = rewards(kind, max, level, budget, count);
  if (draw.reduce((sum, x) => sum + copperAtRate(x.price), 0n) >= low)
    return draw;
  const groups = new Map();
  for (const x of poolLoot(kind, max, level, budget)) {
    const price = copperAtRate(x.price);
    if (!price) continue;
    if (!groups.has(price)) groups.set(price, []);
    groups.get(price).push(x);
  }
  const prices = [...groups.keys()].sort((a, b) => Number(b - a));
  const path = [];
  let attempts = 50000;
  function find(start, total) {
    if (total >= low) return true;
    const slots = count - path.length;
    if (!slots) return false;
    for (let i = start; i < prices.length; i++) {
      const price = prices[i];
      if (--attempts < 0 || total + price * BigInt(slots) < low) break;
      if (total + price > high) continue;
      path.push(price);
      if (find(i, total + price)) return true;
      path.pop();
    }
    return false;
  }
  if (!find(0, 0n)) return [];
  const result = path.map((price) => weighted(groups.get(price)));
  const left = high - path.reduce((s, p) => s + p, 0n);
  return result.concat(
    rewards(kind, max, level, Number(left) / 100, count - result.length),
  );
}
function rewards(kind, max, level, budget, count, minimum = 0) {
  if (minimum > 0)
    return minimumRewards(kind, max, level, budget, count, minimum);
  let out = [];
  for (let i = 0; i < count; i++) {
    let x = weighted(poolLoot(kind, max, level, budget));
    if (!x) break;
    out.push(x);
    budget = Number(copperAtRate(budget) - copperAtRate(x.price)) / 100;
  }
  return out;
}
function rewardCards(a) {
  return a.length
    ? a
        .map(
          (x) =>
            `<article><b>${esc(x.name)}</b> · ${cash(+x.price)}<p>${esc(x.desc)}</p><small>${esc(x.rarity)}</small></article>`,
        )
        .join("")
    : "<p>No eligible reward within budget.</p>";
}
function lootUI() {
  return `<article><label>Category <select id="kind">${opts(types, "Any")}</select></label><label>Maximum rarity <select id="rar">${opts(rarities, "Uncommon")}</select></label><label>Maximum spell level <input id="level" type="number" min="0" max="9" value="3"></label><label>Minimum total (PO) <input id="minimum" step="1" type="number" min="0" value="0"></label><div class="filters">${coinInputs("minimum", 0)}</div><label>Maximum total (PO) <input id="budget" step="1" type="number" min="0" value="500"></label><div class="filters">${coinInputs("budget", 0)}</div><label>Number of rewards <input id="qty" type="number" min="1" max="50" value="2"></label><button onclick="generateLoot()">Generate Loot</button></article><div id="lootresult"></div><small>Magic item and scroll prices are configurable estimates, not official fixed prices.</small>`;
}
function generateLoot() {
  let amount, minimum;
  currentLoot = [];
  $("lootresult").innerHTML = "";
  try {
    minimum = coinTotal("minimum", "PO") ?? 0;
    amount = coinTotal("budget", "PO") ?? 0;
  } catch {
    alert("Enter whole coins.");
    return;
  }
  if (minimum > Math.min(1e9, amount)) {
    alert("Minimum exceeds the maximum budget (limit 1,000,000,000 PO).");
    return;
  }
  currentLoot = rewards(
    $("kind").value,
    $("rar").value,
    num("level", 0, 9),
    Math.min(1e9, amount),
    num("qty", 1, 50),
    minimum,
  );
  if (!currentLoot.length) {
    $("lootresult").innerHTML =
      "<p>No matching draw found. Adjust the budget, quantity or filters.</p>";
    return;
  }
  $("lootresult").innerHTML =
    rewardCards(currentLoot) +
    `<p>Total: ${cash(Number(currentLoot.reduce((s, x) => s + copperAtRate(x.price), 0n)) / 100)}</p><button onclick="recordLoot(this)">Save to history</button>`;
}
function recordLoot(b) {
  data.history.unshift(
    currentLoot.map((x) => x.name + " — " + x.desc).join("\n"),
  );
  save();
  b.disabled = true;
}
