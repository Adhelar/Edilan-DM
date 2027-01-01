// Shared reference, separate from the user's editable campaign tables.
const basicEvents = [
  [
    2,
    10,
    "Disastrous",
    "A sudden crisis threatens the entire expedition.",
    "A flash flood splits the party as the ford collapses. Rescue stranded companions or secure the pack animals first.",
    "A landslide buries the only pass. A trapped caravan calls for help as more rocks start to fall.",
    "A wildfire surrounds the campsite. The only clear route leads straight toward a frightened stampede.",
  ],
  [
    11,
    20,
    "Dangerous event",
    "An immediate threat demands a choice.",
    "Raiders block the bridge while a second group circles behind the party.",
    "A wounded predator guards its young beside the trail. Take the long way around or find a way to calm it.",
    "A broken wagon rolls downhill toward a crowd. Its driver is caught in the reins.",
  ],
  [
    21,
    50,
    "Bad",
    "A setback costs time, resources or goodwill.",
    "A washed-out trail forces a two-hour detour unless the party repairs the crossing.",
    "A suspicious patrol delays the party while checking a report of stolen goods.",
    "One of the packs tears on a thorn hedge. Recover the scattered supplies before nightfall.",
  ],
  [
    51,
    80,
    "Good",
    "A small opportunity makes the journey easier.",
    "A beekeeper offers fresh food and directions to a sheltered campsite.",
    "A ferryman offers a free crossing in exchange for news from the road.",
    "A trail marker reveals a shortcut that saves an hour of travel.",
  ],
  [
    81,
    90,
    "Very good",
    "A generous ally offers lasting help.",
    "A grateful healer offers treatment and a safe place for the party to rest.",
    "A scout shares a map showing a hidden route around the next hostile outpost.",
    "A merchant offers supplies and a letter of introduction to a trusted local contact.",
  ],
  [
    91,
    99,
    "Exceptional event",
    "A rare discovery opens a new opportunity.",
    "An ancient gate opens at sunset. Beyond it lies an untouched sanctuary and a map to a lost vault.",
    "A visiting noble recognizes the party and offers a favor that can secure an audience with the ruler.",
    "A rescued explorer shares the location of a forgotten treasury and offers to guide the expedition.",
  ],
].map(([a, b, name, desc, ...scenes]) => ({
  a,
  b,
  name,
  desc,
  fields: [
    { name: "Encounter", options: scenes.map((text) => ({ text, weight: 1 })) },
  ],
}));
function basicRanges() {
  return (
    "<article>" +
    basicEvents
      .map((e) => "<p><b>" + e.a + "–" + e.b + "</b> · " + esc(e.name) + "</p>")
      .join("") +
    "<small>1 and 100 · DM choice</small></article>"
  );
}
function tablePreview() {
  $("ranges").innerHTML = $("table").value === "basic" ? basicRanges() : "";
  $("result").innerHTML = "";
  activeEvent = null;
}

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
  activeEvent = (
    $("table").value === "basic"
      ? basicEvents
      : data.tables[Number($("table").value)]?.events
  )?.find((x) => n >= x.a && n <= x.b);
  locked = [];
  details = [];
  eventLoot = [];
  if (!activeEvent) {
    $("result").textContent =
      $("table").value === "basic" ? "DM choice · " + n : "No matching event";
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
    `<article><small>${esc(e.a)}-${esc(e.b)}</small><h2>${esc(e.name)}</h2><p>${esc(e.desc || "")}</p>${e.fields.map((f, i) => `<article><small>${esc(f.name)}</small><p>${esc(details[i])}</p><button onclick="lockEvent(${i})">${locked.includes(i) ? "Unlock" : "Lock"}</button><button onclick="rerollEvent(${i})" ${locked.includes(i) ? "disabled" : ""}>Reroll</button></article>`).join("")}${basicEvents.includes(e) ? "" : `<h3>Rewards</h3>${rewardCards(eventLoot)}<button onclick="lockEvent(-1)">${locked.includes(-1) ? "Unlock" : "Lock"} rewards</button><button onclick="rerollEvent(-1)">Reroll rewards</button>`}<button onclick="rerollEvent()">Regenerate details</button><button onclick="saveEvent(this)">Save encounter</button></article>`;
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
