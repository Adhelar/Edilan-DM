function scroll(l) {
  const n = spells[l][Math.floor(Math.random() * spells[l].length)];
  return {
    name: "Spell Scroll of " + n,
    desc: `${l === 0 ? "Cantrip" : "Level " + l} · ${rarity[l]} · Save DC ${[13, 13, 13, 15, 15, 17, 17, 18, 18, 19][l]} · Spell attack +${[5, 5, 5, 7, 7, 9, 9, 10, 10, 11][l]}. Single-use spell scroll (2014 rules).`,
  };
}
function spellUI() {
  return (
    "<small>Sample library · full SRD import pending</small>" +
    spells
      .map(
        (a, i) =>
          `<article><h3>${i === 0 ? "Cantrips" : "Level " + i}</h3>${a.map((n) => `<p>${esc(n)}</p>`).join("")}</article>`,
      )
      .join("")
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
function rewards(kind, max, level, budget, count) {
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
  return `<article><label>Category <select id="kind">${opts(types, "Any")}</select></label><label>Maximum rarity <select id="rar">${opts(rarities, "Uncommon")}</select></label><label>Maximum spell level <input id="level" type="number" min="0" max="9" value="3"></label><label>Total budget (PO) <input id="budget" step="1" type="number" min="0" value="500"></label><div class="filters">${coinInputs("budget", 0)}</div><label>Number of rewards <input id="qty" type="number" min="1" max="50" value="2"></label><button onclick="generateLoot()">Generate Loot</button></article><div id="lootresult"></div><small>Sample catalog. Magic item and scroll prices are configurable estimates, not official fixed prices.</small>`;
}
function generateLoot() {
  let amount;
  try {
    amount = coinTotal("budget", "PO") ?? 0;
  } catch {
    alert("Enter whole coins.");
    return;
  }
  currentLoot = rewards(
    $("kind").value,
    $("rar").value,
    num("level", 0, 9),
    Math.min(1e9, amount),
    num("qty", 1, 50),
  );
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
