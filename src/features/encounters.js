function editTables() {
  editing = true;
  $("main").innerHTML =
    '<h2>Tables JSON</h2><textarea id="raw" style="height:400px">' +
    esc(JSON.stringify(data.tables, null, 2)) +
    "</textarea><button onclick=\"try{let a=JSON.parse($('raw').value);if(!validTables(a))throw Error();data.tables=a;save();render()}catch(e){alert('Invalid table JSON')}\">Save</button>";
}
let resolvedRoll,
  activeEvent = null,
  details = [],
  eventLoot = [],
  locked = [];
function eventRoll() {
  let n = Number($("roll").value);
  if (!Number.isInteger(n) || n < 1 || n > 100) return;
  resolvedRoll = n;
  activeEvent = data.tables[Number($("table").value)]?.events.find(
    (x) => n >= x.a && n <= x.b,
  );
  locked = [];
  details = [];
  eventLoot = [];
  if (!activeEvent) {
    $("result").textContent = "No matching event";
    return;
  }
  rerollEvent();
}
function rerollEvent(i) {
  let e = activeEvent;
  if (!e) return;
  e.fields.forEach((f, j) => {
    if ((i === undefined || i === j) && !locked.includes(j))
      details[j] = weighted(f.options)?.text || "—";
  });
  if ((i === undefined || i === -1) && !locked.includes(-1)) {
    let r =
      e.reward ||
      (e.name === "A Stranger in Need"
        ? { count: 2, budget: 500, rarity: "Uncommon", level: 3, kind: "Any" }
        : null);
    eventLoot = r
      ? rewards(
          r.kind || "Any",
          r.rarity || "Uncommon",
          Math.min(9, Math.max(0, +r.level || 0)),
          Math.max(0, +r.budget || 0),
          Math.min(50, Math.max(0, +r.count || 0)),
        )
      : [];
  }
  showEvent();
}
function lockEvent(i) {
  locked = locked.includes(i) ? locked.filter((x) => x !== i) : [...locked, i];
  showEvent();
}
function showEvent() {
  let e = activeEvent;
  $("result").innerHTML =
    `<article><small>${esc(e.a)}-${esc(e.b)}</small><h2>${esc(e.name)}</h2><p>${esc(e.desc || "")}</p>${e.fields.map((f, i) => `<article><small>${esc(f.name)}</small><p>${esc(details[i])}</p><button onclick="lockEvent(${i})">${locked.includes(i) ? "Unlock" : "Lock"}</button><button onclick="rerollEvent(${i})" ${locked.includes(i) ? "disabled" : ""}>Reroll</button></article>`).join("")}<h3>Rewards</h3>${rewardCards(eventLoot)}<button onclick="lockEvent(-1)">${locked.includes(-1) ? "Unlock" : "Lock"} rewards</button><button onclick="rerollEvent(-1)">Reroll rewards</button><button onclick="rerollEvent()">Regenerate details</button><button onclick="saveEvent(this)">Save encounter</button></article>`;
}
function saveEvent(b) {
  data.history.unshift(
    resolvedRoll +
      " — " +
      activeEvent.name +
      "\n" +
      activeEvent.fields.map((f, i) => f.name + ": " + details[i]).join("\n") +
      "\n" +
      eventLoot.map((x) => x.name + " — " + x.desc).join("\n"),
  );
  save();
  b.disabled = true;
}
