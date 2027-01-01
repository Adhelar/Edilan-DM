const campaignMonths = [
  "Ilvara",
  "Seduan",
  "Essral",
  "Vagur",
  "Amara",
  "D'Eyria",
  "Umbre",
  "Sadora",
  "Ferse",
  "Ignas",
  "Zemir",
  "Omne",
];
let calendarCity = 0;
function validClock(t) {
  return (
    record(t) &&
    ["session", "year", "month", "day"].every(
      (k) => Number.isInteger(t[k]) && t[k] >= 1 && t[k] <= 999999,
    ) &&
    t.month <= 12 &&
    t.day <= 30
  );
}
function validSchedule(events) {
  return (
    Array.isArray(events) &&
    events.length <= 500 &&
    events.every(
      (e) =>
        record(e) &&
        typeof e.title === "string" &&
        typeof e.notes === "string" &&
        Array.isArray(e.days) &&
        e.days.length > 0 &&
        e.days.every((n) => Number.isInteger(n) && n >= 1 && n <= 30),
    )
  );
}
function campaignDate() {
  return data._edilanClock ?? { session: 1, year: 1, month: 1, day: 1 };
}
function elapsedDays(t) {
  return (t.year - 1) * 360 + (t.month - 1) * 30 + t.day - 1;
}
function sessionsUI() {
  const t = campaignDate();
  if (!data.cities[calendarCity]) calendarCity = 0;
  return `<article><h3>Session ${t.session} · ${t.day} ${campaignMonths[t.month - 1]}, Year ${t.year}</h3>
 <p>${elapsedDays(t)} days since 1 Ilvara, Year 1</p>
 <div class="shopbar" oninput="editing=true">
 ${shopField("Session", "sessionNo", t.session, 1)}
 ${shopField("Year", "campaignYear", t.year, 1)}
 <label>Month<select id="campaignMonth">${campaignMonths.map((name, i) => `<option value="${i + 1}" ${i + 1 === t.month ? "selected" : ""}>${name}</option>`).join("")}</select></label>
 ${shopField("Day", "campaignDay", t.day, 1, 30)}</div>
 <div class="shopbar"><button onclick="saveClock()">Save</button><button onclick="saveClock('day')">Next day</button><button onclick="saveClock('session')">Next session</button></div></article>
 ${data.cities.length ? `<label>City<select onchange="calendarCity=+this.value;$('agenda').innerHTML=cityAgenda()">${data.cities.map((c, i) => `<option value="${i}" ${i === calendarCity ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label><div id="agenda">${cityAgenda()}</div>` : "<p>Add a city to view local activities.</p>"}`;
}
function saveClock(step) {
  try {
    const t = {
      year: readField("campaignYear"),
      month: readField("campaignMonth"),
      day: readField("campaignDay"),
      session: readField("sessionNo"),
    };
    if (!validClock(t))
      throw Error("Use whole numbers and a day from 1 to 30.");
    if (step === "session") t.session++;
    if (step === "day" && ++t.day > 30) {
      t.day = 1;
      if (++t.month > 12) {
        t.month = 1;
        t.year++;
      }
    }
    updateCampaign(() => {
      data._edilanClock = t;
    });
  } catch (e) {
    alert(e.message);
  }
}
function cityAgenda() {
  const city = data.cities[calendarCity],
    t = campaignDate(),
    events = city._edilanSchedule || [];
  let list = "";
  for (let day = 1; day <= 30; day++) {
    const today = day === t.day;
    const rows = events.filter((e) => e.days.includes(day));
    if (!today && !rows.length) continue;
    list += `<article><b>${day} ${campaignMonths[t.month - 1]}${today ? " · Today" : ""}</b>${rows.map((e) => `<details ${today ? "open" : ""}><summary>${esc(e.title)}</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(e.notes)}</p></details>`).join("") || "<p>No scheduled activity.</p>"}</article>`;
  }
  return `<h3>${esc(city.name)} · Monthly activities</h3><label>Import city schedule (.json)<input type="file" accept=".json" onchange="importSchedule(this.files[0]);this.value=''"></label>${list}`;
}
async function importSchedule(file) {
  if (!file) return;
  const i = calendarCity,
    city = data.cities[i],
    start = epoch;
  try {
    if (file.size > 1000000) throw Error("Schedule exceeds 1 MB.");
    const pack = JSON.parse(await file.text());
    if (
      start !== epoch ||
      city !== data.cities[i] ||
      i !== calendarCity ||
      editing ||
      tab !== "Sessions"
    )
      throw Error("Save changes and select the city again.");
    if (
      pack?.city !== city.name ||
      !validSchedule(pack.events) ||
      !pack.events.length
    )
      throw Error("Invalid schedule or wrong city.");
    if (
      !confirm(
        (city._edilanSchedule ? "Replace" : "Import") +
          " monthly activities for " +
          city.name +
          "?",
      )
    )
      return;
    updateCampaign(() => {
      data.cities[i]._edilanSchedule = pack.events;
    });
  } catch (e) {
    alert(e.message);
  }
}
