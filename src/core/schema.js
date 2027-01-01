const record = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const named = (x) => record(x) && typeof x.name === "string";
const number = (x) =>
  (typeof x === "number" || (typeof x === "string" && x.trim() !== "")) &&
  Number.isFinite(+x) &&
  +x >= 0;
const optional = (x, check) => x == null || check(x);
const strings = (a) =>
  Array.isArray(a) && a.every((s) => typeof s === "string");
function validTables(tables) {
  return (
    Array.isArray(tables) &&
    tables.every(
      (t) =>
        named(t) &&
        Array.isArray(t.events) &&
        t.events.every(
          (e) =>
            named(e) &&
            Number.isInteger(e.a) &&
            Number.isInteger(e.b) &&
            e.a >= 1 &&
            e.b <= 100 &&
            e.a <= e.b &&
            Array.isArray(e.fields) &&
            e.fields.every(
              (f) =>
                named(f) &&
                Array.isArray(f.options) &&
                f.options.every(
                  (o) =>
                    record(o) &&
                    typeof o.text === "string" &&
                    optional(o.weight, number),
                ),
            ) &&
            optional(
              e.reward,
              (r) =>
                record(r) &&
                ["count", "budget", "level"].every((k) =>
                  optional(r[k], number),
                ),
            ),
        ),
    )
  );
}
function validate(d) {
  if (
    !record(d) ||
    !strings(d.history) ||
    !optional(d.categories, strings) ||
    !validTables(d.tables) ||
    !Array.isArray(d.items) ||
    !d.items.every(
      (x) =>
        named(x) &&
        optional(x.price, number) &&
        optional(x.weight, number) &&
        ["desc", "category", "type", "rarity"].every((k) =>
          optional(x[k], (v) => typeof v === "string"),
        ),
    ) ||
    !optional(d._edilanClock, validClock) ||
    !Array.isArray(d.cities) ||
    !d.cities.every(
      (c) =>
        named(c) &&
        optional(c._edilanSchedule, validSchedule) &&
        optional(c.mult, number) &&
        optional(c.rates, (r) => record(r) && Object.values(r).every(number)),
    )
  )
    throw Error("Invalid campaign structure");
  checkVersion(d);
  validateShops(d);
  checkIdentities(d, false);
  return d;
}
// Version absente = document historique. Une lecture ne modifie jamais le document.
const documentVersion = 1;
function checkVersion(doc) {
  if (
    Object.hasOwn(doc, "_edilanVersion") &&
    doc._edilanVersion !== documentVersion
  )
    throw Error(
      "Unsupported EDILAN version. Export raw data before continuing.",
    );
}
function prepareDocument(input) {
  const next = structuredClone(validate(input));
  next._edilanVersion = documentVersion;
  checkIdentities(next, true);
  return next;
}
function checkIdentities(next, assign) {
  const used = new Set();
  for (const entity of [
    ...next.items,
    ...next.cities,
    ...next.tables,
    ...next.tables.flatMap((t) => t.events),
  ]) {
    if (!assign && !Object.hasOwn(entity, "_edilanId")) continue;
    if (!Object.hasOwn(entity, "_edilanId")) entity._edilanId = newIdentity();
    if (
      typeof entity._edilanId !== "string" ||
      !entity._edilanId ||
      used.has(entity._edilanId)
    )
      throw Error("Invalid or duplicate EDILAN identifier");
    used.add(entity._edilanId);
  }
  return next;
}

// randomUUID est réservé aux contextes sécurisés. Les anciens hôtes HTTP
// disposent encore de getRandomValues pour produire un identifiant local.
function newIdentity() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
