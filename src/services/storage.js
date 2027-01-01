let session = null,
  busy = false,
  timer,
  epoch = 0,
  base = null,
  corrupt = false,
  blocked = false,
  unsaved = false,
  conflict = null,
  editing = false;
function readSession() {
  const s = JSON.parse(store.read("edilan-auth"));
  return typeof s?.user?.id === "string" &&
    s.user.id &&
    typeof s.access_token === "string" &&
    Number.isFinite(s.expires_at)
    ? s
    : null;
}
function key() {
  return session ? "edilan-user-" + session.user.id : "edilan-guest";
}
function openCampaign() {
  corrupt = false;
  blocked = false;
  unsaved = false;
  conflict = null;
  editing = false;
  base = null;
  try {
    base = store.read(key());
    data =
      base === null ? structuredClone(defaults) : validate(JSON.parse(base));
  } catch {
    corrupt = base !== null;
    blocked = true;
    data = structuredClone(defaults);
  }
}
let data;
function checkState() {
  if (blocked)
    throw Error("Storage locked. Export raw data in Data before recovery.");
  if (
    (readSession()?.user.id ?? null) !== (session?.user.id ?? null) ||
    store.read(key()) !== base
  ) {
    blocked = true;
    throw Error("Another tab changed this workspace. Export edits and reload.");
  }
}
function checkpoint(label, raw) {
  if (raw !== null) store.write(key() + "-backup-" + label, raw);
}
function localSave(upgrade = false) {
  checkState();
  const next = upgrade ? prepareDocument(data) : validate(data);
  if (
    upgrade &&
    base !== null &&
    !Object.hasOwn(JSON.parse(base), "_edilanVersion")
  )
    checkpoint("migration", base);
  const raw = JSON.stringify(next);
  store.write(key(), raw);
  data = next;
  base = raw;
  unsaved = false;
}
function save(upgrade = true) {
  epoch++;
  clearTimeout(timer);
  try {
    localSave(upgrade);
  } catch (e) {
    unsaved = true;
    status("Not saved. Export JSON now.");
    alert("Save failed: " + e.message + " — Export JSON now.");
    return false;
  }
  if (session) {
    status("Local changes saved — sync pending");
    timer = setTimeout(syncNow, 1000);
  } else status("Saved locally");
  return true;
}
function replaceData(next) {
  validate(next);
  checkState();
  checkpoint("local", base);
  const raw = JSON.stringify(next);
  store.write(key(), raw);
  data = next;
  base = raw;
  epoch++;
  editing = false;
  unsaved = false;
}
const store = Object.freeze({
  read: (key) => localStorage.getItem(key),
  write: (key, value) => localStorage.setItem(key, value),
  remove: (key) => localStorage.removeItem(key),
});
// Préparation isolée. Ne jamais appeler implicitement à l'ouverture d'une campagne.
// Le magasin de destination doit avoir été créé dans une base de test distincte.
async function stageCampaign(db) {
  checkState();
  const owner = key(),
    raw = base;
  if (unsaved || raw === null) throw Error("A saved workspace is required");
  validate(JSON.parse(raw));
  const tx = db.transaction("campaigns", "readwrite");
  const target = tx.objectStore("campaigns");
  const completion = new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || Error("Staging cancelled"));
  });
  // add ne remplace jamais une copie déjà créée.
  target.add(raw, owner);
  const verification = target.get(owner);
  verification.onsuccess = () => {
    if (
      verification.result !== raw ||
      owner !== key() ||
      raw !== base ||
      store.read(owner) !== raw
    )
      tx.abort();
  };
  await completion;
  return owner;
}
