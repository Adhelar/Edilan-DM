let tab = "Home";
const tabs = [
  "Home",
  "Items",
  "Tables",
  "Loot",
  "Prices",
  "Spells",
  "Merchants",
  "Cities",
  "History",
  "Data",
];
function go(t) {
  tab = t;
  render();
}
function dashboard() {
  const cards = [
    ["Items", "⚔", "Item Compendium", "Official & Homebrew Items"],
    ["Tables", "⚄", "Roll Tables", "Dynamic d100 Encounters"],
    ["Loot", "◇", "Loot Generator", "Treasure & Spell Scrolls"],
    ["Prices", "◉", "Price Compendium", "Equipment prices"],
    ["Spells", "✧", "Spell Library", "Spells & Magic"],
    ["Merchants", "▤", "Merchants", "Stock, trades & restocking"],
    ["Cities", "♜", "Cities of Edilan", "Regional Economy"],
    ["History", "◷", "Session History", "Saved Encounters"],
  ];
  return (
    '<small>CAMPAIGN WORKSPACE · D&D 5e (2014)</small><h2>Dungeon Master Dashboard</h2><div class="dashboard">' +
    cards
      .map(
        ([t, i, n, d]) =>
          `<button class="tile" onclick="go('${t}')"><span class="symbol">${i}</span><b>${n}</b><small>${d}</small></button>`,
      )
      .join("") +
    '</div><h2>Quick Actions</h2><div class="quick"><button onclick="go(\'Tables\')">⚄ Enter d100</button><button onclick="go(\'Loot\')">◇ Generate loot</button><button onclick="go(\'Data\')">⇩ Backup data</button></div>'
  );
}
function renderItems() {
  $("main").innerHTML =
    '<h2>Item Compendium</h2><button onclick="editItem(-1)">+ Item</button><input id="iq" placeholder="Search" oninput="itemList()"><select id="ifilter" onchange="itemList()">' +
    opts(["All", ...categories()], "All") +
    `</select><div class="filters"><label>Type<select id="kindFilter" onchange="itemList()">${opts(types, "Any")}</select></label><label>Rarity<select id="rareFilter" onchange="itemList()">${opts(["All", ...rarities], "All")}</select></label><label>Collection<select id="scopeFilter" onchange="itemList()">${opts(["All", "Personal", "Reference"], "All")}</select></label></div><div id="ilist"></div>`;
  itemList();
}
function renderPrices() {
  $("main").innerHTML =
    `<h2>Regional Prices</h2><label>City <select id="pc" onchange="regionalPrices()">${data.cities.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join("")}</select></label><input id="ps" placeholder="Search" oninput="regionalPrices()"><label>Currency<select id="currency" onchange="regionalPrices()">${opts(Object.keys(coins), "PO")}</select></label><div id="pr"></div>`;
  let el = document.createElement("select");
  el.id = "pfilter";
  el.innerHTML = opts(["All", ...categories()], "All");
  el.onchange = regionalPrices;
  $("ps").after(el);
  regionalPrices();
}
function tablesUI() {
  return `<select id="table" onchange="tablePreview()"><option value="basic">Basic encounters · d100</option>${data.tables.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join("")}</select><div id="ranges">${basicRanges()}</div><input id="roll" type="number" min="1" max="100" placeholder="d100"><button onclick="eventRoll()">Resolve</button><div id="result"></div><button onclick="editTables()">Edit campaign tables (JSON)</button>`;
}
function dataUI() {
  return (
    '<button onclick="backup()">Export JSON</button><label>Import JSON (replaces local data)<input type="file" accept=".json" onchange="restore(this.files[0])"></label><p>Cloud sync: use the account controls above.</p>' +
    recoveryUI()
  );
}
function historyUI() {
  return (
    "<h2>History</h2>" +
    data.history.map((x) => `<article><pre>${esc(x)}</pre></article>`).join("")
  );
}
const screens = {
  Home: dashboard,
  Tables: tablesUI,
  Data: dataUI,
  Loot: lootUI,
  Spells: spellUI,
  Merchants: merchantUI,
};
function render() {
  editing = false;
  document
    .querySelectorAll("#nav button")
    .forEach((b) => b.classList.toggle("active", b.textContent === tab));
  if (tab === "Items") return renderItems();
  if (tab === "Prices") return renderPrices();
  if (tab === "Cities") return ($("main").innerHTML = cityUI());
  if (tab === "History") return ($("main").innerHTML = historyUI());
  $("main").innerHTML = "<h2>" + esc(tab) + "</h2>" + screens[tab]();
}
