import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";

const read = (name) =>
  readFileSync(new URL("../" + name, import.meta.url), "utf8");
const scripts = Array.from(
  read("index.html").matchAll(/<script src="(.+?)"/g),
  (m) => m[1],
);
const source = scripts.map(read).join("\n;\n");
const fixture = {
  items: [
    {
      name: "Épée test",
      type: "Weapon",
      category: "Weapons",
      price: 15,
      desc: '<été> & "île"',
      extra: { x: 1 },
    },
  ],
  cities: [{ name: "Ville test", mult: 90, rates: { Weapons: 120 } }],
  tables: [{ name: "T", events: [{ a: 1, b: 2, name: "E", fields: [] }] }],
  history: ["ligne 1\nligne 2"],
  categories: ["Épices"],
  extension: { a: true },
};

// Aucun accès au navigateur réel. Chaque test possède son stockage et son réseau simulés.
function app(initial, accept = true) {
  const storage = new Map(),
    nodes = {},
    calls = [],
    alerts = [];
  if (initial) storage.set("edilan-guest", JSON.stringify(initial));
  const node = () => ({ value: "", click() {}, after() {}, append() {} });
  const ctx = {
    crypto: globalThis.crypto,
    AbortController,
    structuredClone,
    Blob,
    navigator: { onLine: true },
    location: { protocol: "file:" },
    document: {
      getElementById: (id) => (nodes[id] ??= node()),
      querySelectorAll: () => [],
      createElement: node,
    },
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    URL: {
      createObjectURL: (b) => {
        ctx.download = b;
        return "blob:test";
      },
    },
    confirm: () => accept,
    alert: (s) => alerts.push(s),
    window: { addEventListener() {} },
    setTimeout() {},
    clearTimeout() {},
    setInterval() {},
    fetch: async (url, opts) => {
      calls.push({ url, ...opts });
      assert.ok(ctx.replies?.length, "Réponse simulée manquante");
      return { ok: true, status: 200, json: async () => ctx.replies.shift() };
    },
  };
  const run = (code) => runInNewContext(code, ctx, { timeout: 3000 });
  run(source);
  run("Math.random=()=>0");
  return {
    run,
    ctx,
    nodes,
    calls,
    alerts,
    storage,
    stored: () => JSON.parse(storage.get(run("key()"))),
    connect: (replies) => {
      ctx.replies = replies;
      if (initial) storage.set("edilan-user-test", JSON.stringify(initial));
      run(
        "session={user:{id:'test'},expires_at:9999999999,access_token:'fake'};authStore(session);openCampaign()",
      );
    },
  };
}

test("Référence 0.5 : catalogue, sorts et contenu initial", () => {
  const { run } = app();
  assert.equal(run("seedItems.length"), 50);
  assert.equal(run("catalog().length"), 1154);
  assert.equal(run("spells.flat().length"), 25);
  assert.equal(run("spellLibrary.length"), 319);
  assert.equal(run("scrollReferences.size"), 319);
  assert.equal(run("data.cities[0].name"), "Garde Chastel");
  assert.equal(run("data.tables[0].name"), "Road Encounters");
  assert.equal(run("categories().length"), 10);
});
test("Les dix écrans se rendent sans exception dans le DOM simulé", () => {
  const { run } = app();
  assert.equal(run("tabs.length"), 10);
  run("tabs.forEach(go)");
});
test("Personnalisation du prix et héritage des attributs", () => {
  const { run } = app();
  run("data.items[1].price=17");
  assert.equal(run("catalog().filter(x=>x.name==='Longsword').length"), 1);
  assert.equal(run("catalog()[1].price"), 17);
  assert.equal(run("catalog()[1].type"), "Weapon");
});
test("Prix : catégorie, taux général, gratuité, valeur par défaut", () => {
  const { run } = app(fixture);
  for (const [city, price] of [
    ["data.cities[0]", 18],
    ["{mult:90}", 13.5],
    ["{mult:90,rates:{Weapons:0}}", 0],
    ["undefined", 15],
  ]) {
    assert.equal(run("localPrice(data.items[0]," + city + ")"), price);
  }
});
test("Taux : bornes et conservation après rechargement", () => {
  const { run, stored } = app(fixture);
  run("setRate(0,0,1000);setRate(0,0,-1);setRate(0,0,1001)");
  assert.equal(app(stored()).run('factor(data.cities[0],"Weapons")'), 1000);
});
test("Forgeron : regroupement et tarif de ville", () => {
  const { run } = app(fixture);
  run(
    "$('mc').value=0;$('ms').value='Blacksmith';$('mq').value=8;merchantRoll()",
  );
  assert.equal(run("merchantStock.length"), 1);
  assert.equal(run("merchantStock[0].qty"), 8);
  assert.equal(run("merchantStock[0].price"), 18);
});
test("Parchemins : budget cumulé et plafond de niveau", () => {
  const { run } = app();
  assert.equal(run("rewards('Spell Scroll','Common',0,50,5).length"), 2);
  assert.equal(run("poolLoot('Spell Scroll','Legendary',2,50000).length"), 3);
  assert.equal(run("rewards('Spell Scroll','Common',0,24,1).length"), 0);
});
test("Rencontre originale : bornes inclusives, verrouillage et historique", () => {
  const { run, stored } = app();
  run("$('table').value=0");
  for (const n of [90, 91, 99, 100]) {
    run("$('roll').value=" + n + ";eventRoll()");
    assert.equal(
      run("activeEvent?.name"),
      n === 91 || n === 99 ? "A Stranger in Need" : undefined,
    );
  }
  run(
    "$('roll').value=91;eventRoll();lockEvent(0);Math.random=()=>0.99;rerollEvent();saveEvent({})",
  );
  assert.match(stored().history[0], /Un alchimiste/);
  assert.match(stored().history[0], /Accident de chariot/);
});
test("Export et restauration intégrale, y compris extensions, sans session", async () => {
  const a = app(fixture),
    b = app();
  a.connect([]);
  a.run("authStore(session);backup()");
  const raw = await a.ctx.download.text();
  assert.deepEqual(JSON.parse(raw), fixture);
  b.ctx.file = { text: async () => raw };
  await b.run("restore(file)");
  assert.deepEqual(b.stored(), fixture);
  assert.equal(b.calls.length, 0);
});
test("Import annulé, illisible ou incomplet : stockage intact", async () => {
  for (const [raw, accept] of [
    ["{", true],
    ["{}", true],
    [JSON.stringify({ ...fixture, items: [] }), false],
  ]) {
    const a = app(fixture, accept);
    a.ctx.file = { text: async () => raw };
    await a.run("restore(file)");
    assert.deepEqual(a.stored(), fixture);
    assert.equal(a.alerts.length, Number(accept));
  }
});
test("Hors ligne : sauvegarde locale sans requête", async () => {
  const a = app(fixture);
  a.connect([]);
  await a.run(
    "navigator.onLine=false;data.history.unshift('test');save();syncNow()",
  );
  assert.equal(a.stored().history[0], "test");
  assert.equal(a.calls.length, 0);
});
test("Supabase simulé : création puis modification conditionnelle", async () => {
  const a = app(fixture);
  a.connect([
    [],
    [{ updated_at: "v1" }],
    [{ updated_at: "v1", data: fixture }],
    [{ updated_at: "v2" }],
  ]);
  await a.run("syncNow()");
  await a.run("data.history.unshift('modif');save();syncNow()");
  assert.deepEqual(
    a.calls.map((x) => x.method),
    ["GET", "POST", "GET", "PATCH"],
  );
  assert.match(a.calls[3].url, /updated_at=eq.v1/);
  assert.equal(a.run("meta().version"), "v2");
});
test("Conflit refusé : aucun envoi ni remplacement", async () => {
  const a = app(fixture, false);
  a.connect([[{ updated_at: "v2", data: { ...fixture, history: [] } }]]);
  await a.run("syncNow()");
  assert.deepEqual(a.stored(), fixture);
  assert.deepEqual(
    a.calls.map((x) => x.method),
    ["GET"],
  );
});
test("Version distante plus récente sans changement local", async () => {
  const a = app(fixture, false);
  const remote = { ...fixture, history: ["distant"] };
  a.connect([[{ updated_at: "v2", data: remote }]]);
  await a.run(
    "putMeta({version:'v1',snapshot:JSON.stringify(data)});syncNow()",
  );
  assert.deepEqual(a.stored(), remote);
  assert.equal(a.run("meta().version"), "v2");
});
test("Service worker : précache et navigation hors connexion", async () => {
  const handlers = {},
    files = [];
  const caches = {
    open: async () => ({ addAll: async (list) => files.push(...list) }),
    match: async (key) => (key === "./index.html" ? "cached" : undefined),
  };
  runInNewContext(read("sw.js"), {
    self: { addEventListener: (k, f) => (handlers[k] = f), skipWaiting() {} },
    location: { origin: "https://example.test" },
    URL,
    caches,
    fetch: async () => {
      throw Error("offline");
    },
  });
  let result;
  handlers.install({ waitUntil: (p) => (result = p) });
  await result;
  assert.ok(files.includes(JSON.parse(read("manifest.json")).start_url));
  assert.ok(files.includes("./manifest.json"));
  handlers.fetch({
    request: { method: "GET", mode: "navigate", url: "https://example.test/" },
    respondWith: (p) => (result = p),
  });
  assert.equal(await result, "cached");
});
test("0.5 : aucune attribution automatique à un compte", async () => {
  const a = app();
  const raw = JSON.stringify(fixture);
  a.storage.set("edilan", raw);
  a.connect([[]]);
  await a.run("syncNow()");
  assert.equal(a.storage.get("edilan"), raw);
  assert.equal(a.calls.length, 1);
  assert.equal(a.storage.has("edilan-user-test"), false);
});
test("Compte A, invité et compte B isolés, y compris après reconnexion", () => {
  const a = app();
  a.run("data.history=['guest'];save()");
  a.connect([]);
  a.run("data.history=['A'];save();changeAccount(null)");
  assert.deepEqual(a.stored().history, ["guest"]);
  a.run(
    "changeAccount({user:{id:'B'},expires_at:9999999999,access_token:'b'})",
  );
  assert.equal(a.run("data.history.length"), 0);
  a.run("data.history=['B'];save()");
  a.connect([]);
  assert.deepEqual(a.stored().history, ["A"]);
});
test("Échec de quota : aucun envoi, édition exportable", async () => {
  const a = app(fixture);
  a.connect([]);
  a.ctx.localStorage.setItem = () => {
    throw Error("quota");
  };
  assert.equal(a.run("data.history.push('edit');save()"), false);
  await a.run("syncNow()");
  assert.equal(a.calls.length, 0);
  assert.deepEqual(a.stored(), fixture);
  a.run("backup()");
  assert.equal(JSON.parse(await a.ctx.download.text()).history.at(-1), "edit");
});
test("Corruption locale : blocage des écritures et export brut", async () => {
  const a = app();
  a.storage.set("edilan-guest", "{bad");
  a.run("openCampaign();save();recover('')");
  assert.equal(a.storage.get("edilan-guest"), "{bad");
  assert.equal(await a.ctx.download.text(), "{bad");
});
test("Autre onglet : pas d’écrasement", () => {
  const a = app(fixture);
  const changed = { ...fixture, history: ["other"] };
  a.storage.set("edilan-guest", JSON.stringify(changed));
  assert.equal(a.run("save()"), false);
  assert.deepEqual(a.stored(), changed);
});
test("Import : rejeter les structures imbriquées et taux non numériques", async () => {
  const a = app(fixture);
  for (const patch of [
    { cities: [{ name: "X", rates: { Weapons: "<img>" } }] },
    { items: [null] },
    { tables: [{ name: "X", events: [{ a: "<b>" }] }] },
    { history: [{}] },
  ]) {
    a.ctx.file = { text: async () => JSON.stringify({ ...fixture, ...patch }) };
    await a.run("restore(file)");
    assert.deepEqual(a.stored(), fixture);
  }
  assert.equal(a.alerts.length, 4);
});
test("Conflit : charger le distant préserve une copie locale", async () => {
  const a = app(fixture),
    row = { updated_at: "b", data: { ...fixture, history: ["other"] } };
  a.connect([[row], [row]]);
  await a.run("syncNow()");
  await a.run("syncNow(1)");
  assert.deepEqual(a.stored(), row.data);
  assert.deepEqual(
    JSON.parse(a.storage.get("edilan-user-test-backup-local")),
    fixture,
  );
});
test("Conflit : conserver le local sauvegarde le distant avant PATCH", async () => {
  const a = app(fixture),
    row = { updated_at: "b", data: { ...fixture, history: ["other"] } };
  a.connect([[row], [row], [{ updated_at: "c" }]]);
  await a.run("syncNow()");
  await a.run("syncNow(2)");
  assert.equal(a.calls.at(-1).method, "PATCH");
  assert.deepEqual(
    JSON.parse(a.storage.get("edilan-user-test-backup-cloud")),
    row.data,
  );
  assert.deepEqual(a.stored(), fixture);
});
test("Conflit : révision intermédiaire invalide la décision", async () => {
  const a = app(fixture),
    row = { updated_at: "b", data: { ...fixture, history: ["other"] } };
  a.connect([[row], [{ ...row, updated_at: "c" }]]);
  await a.run("syncNow()");
  await a.run("syncNow(2)");
  assert.deepEqual(
    a.calls.map((c) => c.method),
    ["GET", "GET"],
  );
  assert.equal(a.run("conflict.version"), "c");
});
test("Distant mal formé : aucune modification locale", async () => {
  const a = app(fixture);
  a.connect([[{ updated_at: "b", data: { ...fixture, items: [null] } }]]);
  await a.run("syncNow()");
  assert.deepEqual(a.stored(), fixture);
  assert.match(a.nodes.cloudstatus.textContent, /paused/);
});
test("Scale Mail : bon taux, catégorie explicite prioritaire", () => {
  const a = app();
  assert.equal(
    a.run("category(catalog().find(x=>x.name==='Scale Mail'))"),
    "Armor & Shields",
  );
  assert.equal(
    a.run("category({type:'Armor',name:'Scale Mail',category:'Special'})"),
    "Special",
  );
});
test("Personnalisation annulée sans écriture", () => {
  const a = app(fixture);
  a.run("$('p').parentElement={after(){}}; customize(3,-1);render()");
  assert.deepEqual(a.stored(), fixture);
  assert.equal(a.run("data.items.length"), 1);
});
test("Session expirée : refus de renouvellement sans perte", async () => {
  const a = app(fixture);
  a.connect([]);
  a.ctx.fetch = async () => ({ ok: false, status: 401 });
  await a.run("session.expires_at=0;syncNow()");
  assert.match(a.nodes.cloudstatus.textContent, /reconnect/);
  assert.deepEqual(a.stored(), fixture);
});
test("JSONB : ordre des propriétés sans faux conflit", async () => {
  const a = app(fixture);
  a.connect([
    [
      {
        updated_at: "v1",
        data: Object.fromEntries(Object.entries(fixture).reverse()),
      },
    ],
  ]);
  await a.run("syncNow()");
  assert.equal(a.nodes.cloudstatus.textContent, "Synced");
});
test("Restauration après corruption : archive exacte avant remplacement", async () => {
  const a = app();
  a.storage.set("edilan-guest", "{bad");
  a.run("openCampaign()");
  a.ctx.file = { text: async () => JSON.stringify(fixture) };
  await a.run("restore(file)");
  assert.deepEqual(a.stored(), fixture);
  assert.equal(a.storage.get("edilan-guest-backup-local"), "{bad");
});

test("0.7 : lecture sans migration et première modification réversible", () => {
  const a = app(fixture);
  assert.deepEqual(a.stored(), fixture);
  assert.equal(a.run("data.history.push('edit');save()"), true);
  assert.equal(
    a.storage.get("edilan-guest-backup-migration"),
    JSON.stringify(fixture),
  );
  const migrated = a.stored();
  assert.equal(migrated._edilanVersion, 1);
  const ids = [
    migrated.items[0],
    migrated.tables[0],
    migrated.tables[0].events[0],
    migrated.cities[0],
  ].map((e) => e._edilanId);
  assert.equal(new Set(ids).size, 4);
  assert.ok(ids.every(Boolean));
  assert.deepEqual(migrated.extension, fixture.extension);
  const b = app(migrated);
  b.run("data.items[0].name='Nouveau';save()");
  assert.equal(b.stored().items[0]._edilanId, ids[0]);
});
test("0.7 : séparation des identités de deux objets homonymes", () => {
  const a = app({ ...fixture, items: [fixture.items[0], fixture.items[0]] });
  a.run("save();catalogView(1)");
  assert.notEqual(a.stored().items[0]._edilanId, a.stored().items[1]._edilanId);
  assert.match(a.nodes.main.innerHTML, /customize\(1,1\)/);
});
test("0.7 : échec de copie de migration sans modification du document", () => {
  const a = app(fixture);
  a.ctx.localStorage.setItem = (k) => {
    throw Error(k);
  };
  assert.equal(a.run("save()"), false);
  assert.deepEqual(a.stored(), fixture);
});
test("0.7 : version inconnue préservée, import bloqué", async () => {
  const a = app(fixture);
  a.ctx.file = {
    text: async () => JSON.stringify({ ...fixture, _edilanVersion: 99 }),
  };
  await a.run("restore(file)");
  assert.deepEqual(a.stored(), fixture);
  assert.equal(a.alerts.length, 1);
});
test("0.7 : identifiants en double, écriture bloquée", () => {
  const a = app(fixture);
  assert.equal(
    a.run("data.items[0]._edilanId=data.tables[0]._edilanId='same';save()"),
    false,
  );
  assert.deepEqual(a.stored(), fixture);
});
test("0.7 : une seule définition par fonction et stockage centralisé", () => {
  const names = Array.from(
    source.matchAll(/function\s+(\w+)\s*\(/g),
    (m) => m[1],
  );
  assert.equal(new Set(names).size, names.length);
  for (const file of scripts.filter((f) => !f.endsWith("/storage.js")))
    assert.doesNotMatch(read(file), /\blocalStorage\b/);
});
test("0.7 : ressources du document et précache cohérents", () => {
  const ctx = { self: { addEventListener() {} } };
  const files = runInNewContext(read("sw.js") + "\n;assets", ctx);
  for (const file of [...scripts, "./styles/app.css"]) {
    assert.ok(files.includes(file), file);
    assert.ok(read(file).length > 0);
  }
});
test("0.8 : 80 références distinctes et classées sans changer les 50 originales", () => {
  const { run } = app();
  assert.equal(run("new Set(referenceItems.map(x=>x.referenceId)).size"), 1154);
  assert.equal(
    run(
      "referenceItems.every(x=>baseCats.includes(x.category)&&x.source&&x.price!=null)",
    ),
    true,
  );
  assert.equal(
    run(
      "referenceItems.slice(0,50).every((x,i)=>Object.keys(seedItems[i]).every(k=>x[k]===seedItems[i][k]))",
    ),
    true,
  );
});
test("0.8 : monnaies et fractions de cuivre", () => {
  const { run } = app();
  for (const [u, n] of Object.entries({
    PC: 100,
    PA: 10,
    PE: 2,
    PO: 1,
    PP: 0.1,
  })) {
    assert.equal(run('cash(1,"' + u + '")'), u === "PP" ? "1 PO" : n + " " + u);
    assert.equal(run("asGold(" + n + ',"' + u + '")'), 1);
  }
  assert.equal(run("cash(.01,'PP')"), "1 PC");
  assert.equal(run("cash(1.005)"), "1 PO 1 PC");
  assert.equal(run("copperAtRate(.01,50)"), 1n);
  assert.equal(run("copperAtRate(.01,49.9)"), 0n);
  assert.equal(run("copperAtRate(1.01,150)"), 152n);
});
test("0.8 : modifier le taux général conserve les exceptions et le zéro", () => {
  const { run, stored } = app(fixture);
  run("setRate(0,1,0);setRate(0,-1,175.5)");
  assert.equal(run("factor(data.cities[0],'Armor & Shields')"), 0);
  assert.equal(run("factor(data.cities[0],'Weapons')"), 120);
  assert.equal(run("factor(data.cities[0],'Potions')"), 175.5);
  run("inheritRate(0,0)");
  assert.equal(run("factor(data.cities[0],'Weapons')"), 175.5);
  assert.deepEqual(stored().cities[0].rates, { "Armor & Shields": 0 });
});
test("0.8 : un taux vide ou hors limites ne remplace pas le taux valide", () => {
  const { run, stored } = app(fixture);
  run("for(const v of ['',-1,'abc',1001])setRate(0,-1,v)");
  assert.deepEqual(stored(), fixture);
});
test("0.8 : catégorie importée et priorité des choix explicites", () => {
  const { run } = app(fixture);
  run("data.cities[0].rates['Artisanat']=55");
  assert.equal(run("categories().includes('Artisanat')"), true);
  assert.equal(
    run("category({name:'Scale Mail',category:'Artisanat'})"),
    "Artisanat",
  );
  assert.equal(run("category({name:'Whale bone'})"), "Adventuring Gear");
  assert.equal(run("category({name:'Ruby'})"), "Gemstones");
});
test("0.8 : recherche sans accents, par description et par catégorie", () => {
  const { run } = app(fixture);
  assert.equal(run("matchesItem(data.items[0],'epee ile')"), true);
  assert.equal(run("matchesItem(data.items[0],'weapon')"), true);
  assert.equal(run("matchesItem(data.items[0],'epee rare')"), false);
});
test("0.8 : variantes autonomes avec identité et champs personnalisés", () => {
  const { run, stored } = app(fixture);
  run(
    "save();variant(0);$('n').value='Double';$('p').value='15';$('priceUnit').value='PA';$('itype').value='Weapon';$('irarity').value='Mundane';$('icat').value='Weapons';storeItem(1)",
  );
  const [first, second] = stored().items;
  assert.notEqual(first._edilanId, second._edilanId);
  assert.equal(second._edilanVariantOf, first._edilanId);
  assert.equal(second.price, 1.5);
  assert.equal(first.price, 15);
  assert.deepEqual(second.extra, first.extra);
});
test("0.8 : masquer une seule référence personnalisée, indépendamment de la casse", () => {
  const { run } = app({ ...fixture, items: [{ name: "LONGSWORD", price: 8 }] });
  assert.equal(
    run("catalog().filter(x=>x.name.toLowerCase()==='longsword').length"),
    1,
  );
  assert.equal(run("catalog()[0].type"), "Weapon");
  assert.equal(run("catalog()[0].price"), 8);
});
test("0.8 : deux marchandises homonymes conservent leurs prix respectifs", () => {
  const a = app({
    ...fixture,
    items: [fixture.items[0], { ...fixture.items[0], price: 25 }],
  });
  a.run(
    "let rolls=[0,1.1/catalog().filter(x=>stocks('Blacksmith',x)).length];Math.random=()=>rolls.shift();$('mc').value=0;$('ms').value='Blacksmith';$('mq').value=2;merchantRoll()",
  );
  assert.equal(a.run("merchantStock.length"), 2);
  assert.equal(a.run("merchantStock[0].price"), 18);
  assert.equal(a.run("merchantStock[1].price"), 30);
});
test("0.8 : budget de trois pièces d’argent sans perte flottante", () => {
  const { run } = app({
    ...fixture,
    items: [{ name: "Test", type: "Weapon", rarity: "Mundane", price: 0.1 }],
  });
  assert.equal(run("rewards('Weapon','Mundane',0,.3,3).length"), 3);
});
test("0.8 : prix non défini distinct de la gratuité", () => {
  const { run } = app();
  assert.equal(run("localPrice({name:'X',price:null})"), null);
  assert.equal(run("localPrice({name:'X',price:0})"), 0);
});
test("0.8 : variante ancienne sans identifiant, lien après renommage et rechargement", () => {
  const a = app(fixture);
  a.run(
    "variant(0);$('n').value='Copie';$('p').value='10';$('itype').value='Weapon';$('irarity').value='Mundane';$('icat').value='Weapons';storeItem(1);data.items[0].name='Original';save()",
  );
  const b = app(a.stored());
  assert.match(b.run("provenance(catalog()[1],1)"), /Original/);
  assert.equal(
    b.stored().items[1]._edilanVariantOf,
    b.stored().items[0]._edilanId,
  );
});
test("0.8 : un tarif fractionnaire identique dans Prices et chez le marchand", () => {
  const a = app(fixture);
  a.run(
    "data.cities[0].rates.Weapons=12.5;$('pc').value='0';$('ps').value='epee';regionalPrices();$('mc').value='0';$('ms').value='Blacksmith';$('mq').value='1';merchantRoll()",
  );
  assert.match(a.nodes.pr.innerHTML, /1 PO 8 PA 8 PC/);
  assert.match(a.nodes.merchantresult.innerHTML, /1 PO 8 PA 8 PC/);
});
test("0.8.1 whole coins and carry", () => {
  const { run } = app();
  for (const [value, label] of [
    [12.34, "12 PO 3 PA 4 PC"],
    [0.05, "5 PC"],
    [0.5, "5 PA"],
    [0, "0 PO"],
    [9.999, "10 PO"],
  ])
    assert.equal(run("cash(" + value + ")"), label);
  assert.equal(
    run(
      "$('p').value='2';$('pPA').value='3';$('pPC').value='5';coinTotal('p','PO')",
    ),
    2.35,
  );
});
test("0.8.1 shop specialties", () => {
  const { run } = app();
  assert.equal(
    run(
      "catalog().filter(x=>stocks('Jeweler',x)&&category(x)==='Gemstones').length",
    ),
    6,
  );
  for (const [shop, item, ok] of [
    ["General Store", "diamond", false],
    ["General Store", "backpack", true],
    ["Magic Shop", "longsword +1", true],
    ["Blacksmith", "longsword +1", false],
  ])
    assert.equal(
      run("stocks('" + shop + "',referencesByName.get('" + item + "'))"),
      ok,
    );
  assert.equal(
    run(
      "catalog().filter(x=>stocks('General Store',x)).every(x=>['Adventuring Gear','Trade Goods','Food & Drinks'].includes(category(x)))",
    ),
    true,
  );
});
test("0.8.1 all 100 outcomes and campaign isolation", () => {
  const { run, stored } = app(fixture);
  run("$('table').value='basic'");
  for (let i = 1; i <= 100; i++) {
    const expected =
      i === 1 || i === 100
        ? undefined
        : i <= 10
          ? "Disastrous"
          : i <= 20
            ? "Dangerous event"
            : i <= 50
              ? "Bad"
              : i <= 80
                ? "Good"
                : i <= 90
                  ? "Very good"
                  : "Exceptional event";
    assert.equal(
      run("$('roll').value=" + i + ";eventRoll();activeEvent?.name"),
      expected,
    );
  }
  assert.deepEqual(stored(), fixture);
});
function forge() {
  const a = app(fixture);
  a.run(
    "updateShop(()=>{const m=newShop({name:'Forge',cityId:data.cities[0]._edilanId,specialty:'Blacksmith',notes:'',funds:10000,sell:125,buy:50,period:7});data._edilanShops.push(m);addStock(m,catalog()[0],3);return m;})",
  );
  assert.deepEqual(a.alerts, []);
  return a;
}
test("0.9 reload and stable references", () => {
  const d = forge().stored(),
    m = d._edilanShops[0];
  assert.deepEqual(app(d).stored(), d);
  assert.equal(m.cityId, d.cities[0]._edilanId);
  assert.equal(m.stock[0].link, "item:" + d.items[0]._edilanId);
  assert.deepEqual(d.extension, fixture.extension);
});
test("0.9 regional rate, markup and buyback", () => {
  const a = forge();
  a.run(
    "$('move0').value='2';shopAction('sell',0);$('move0').value='1';shopAction('buy',0)",
  );
  const m = a.stored()._edilanShops[0];
  assert.equal(m.funds, 13600);
  assert.equal(m.stock[0].qty, 2);
  assert.equal(m.journal[0].total, 900);
  assert.equal(m.journal[1].total, 4500);
});
test("0.9 stock, funds and quantity limits", () => {
  const a = forge(),
    d = a.stored();
  a.run(
    "for(const [action,n] of [['sell',4],['buy',12],['sell',0],['buy',0.5]]){$('move0').value=String(n);shopAction(action,0)}",
  );
  assert.equal(a.alerts.length, 4);
  assert.deepEqual(a.stored(), d);
});
test("0.9 quota rollback", () => {
  const a = forge(),
    d = a.stored();
  a.ctx.localStorage.setItem = () => {
    throw Error("quota");
  };
  a.run("$('move0').value='1';shopAction('sell',0)");
  assert.deepEqual(JSON.parse(a.run("JSON.stringify(data)")), d);
  assert.deepEqual(a.stored(), d);
});
test("0.9 periodic restock and surplus", () => {
  const a = forge();
  a.run(
    "$('move0').value='2';shopAction('sell',0);$('days').value='6';shopAction('advance')",
  );
  assert.equal(a.run("currentShop().stock[0].qty"), 1);
  a.run("$('days').value='10';shopAction('advance')");
  assert.equal(a.run("currentShop().stock[0].qty"), 3);
  assert.equal(a.run("currentShop().last"), 14);
  a.run("$('move0').value='1';shopAction('buy',0);shopAction('restock')");
  assert.equal(a.run("currentShop().stock[0].qty"), 4);
});
test("0.9 malformed merchant import rejected", async () => {
  const a = app(fixture),
    d = forge().stored();
  d._edilanShops[0].funds = -1;
  a.ctx.file = { text: async () => JSON.stringify(d) };
  await a.run("restore(file)");
  assert.deepEqual(a.stored(), fixture);
  assert.equal(a.alerts.length, 1);
});
test("0.9 export restore and cloud", async () => {
  const a = forge(),
    b = app();
  a.run("backup()");
  b.ctx.file = a.ctx.download;
  await b.run("restore(file)");
  assert.deepEqual(b.stored(), a.stored());
  const c = app(a.stored());
  c.connect([[], [{ updated_at: "1" }]]);
  await c.run("syncNow()");
  assert.deepEqual(JSON.parse(c.calls[1].body).data, a.stored());
});
test("0.9 rename and deleted item snapshot", () => {
  const a = forge();
  a.run("data.items[0].name='Renamed';data.cities[0].rates.Weapons=0");
  assert.equal(
    a.run("shopQuote(currentShop(),currentShop().stock[0]).name"),
    "Renamed",
  );
  assert.equal(
    a.run("shopQuote(currentShop(),currentShop().stock[0]).sell"),
    0,
  );
  a.run("data.items=[]");
  assert.equal(
    a.run("shopQuote(currentShop(),currentShop().stock[0]).snapshot"),
    true,
  );
});
test("0.9 homonyms, adjustment and removal", () => {
  const a = forge();
  a.run(
    "data.items.push({...data.items[0],_edilanId:newIdentity()});$('addItem').value='1';$('addQty').value='2';shopAction('add');$('qty1').value='4';$('target1').value='8';shopAction('adjust',1)",
  );
  assert.equal(a.run("currentShop().stock[1].qty"), 4);
  a.run("shopAction('remove',0);shopAction('restock')");
  assert.equal(a.run("currentShop().stock[0].qty"), 8);
});
test("0.9 purchase from player", () => {
  const a = forge();
  a.run(
    "$('addItem').value=String(catalog().findIndex(x=>x.name==='Battleaxe'));$('addQty').value='2';shopAction('purchase')",
  );
  assert.equal(a.run("currentShop().funds"), 8800);
  assert.equal(a.run("currentShop().stock[1].target"), 0);
});
test("0.9 shop rates match displayed bid, including copper rounding", () => {
  const a = forge();
  assert.equal(
    a.run("bidLabel(currentShop(),catalog()[0],data.cities[0])"),
    "9 PO",
  );
  assert.equal(
    a.run(
      "merchantPrices(currentShop(),{name:'Candle',type:'Equipment',price:.01},data.cities[0]).buy",
    ),
    1,
  );
});
test("0.9 account isolation and no guest shops in new account", () => {
  const a = forge();
  a.run(
    "changeAccount({user:{id:'new'},expires_at:9999999999,access_token:'fake'})",
  );
  assert.equal(a.run("currentShop()"), undefined);
  assert.equal(a.run("data._edilanShops"), undefined);
  a.run("changeAccount(null)");
  assert.equal(a.stored()._edilanShops[0].name, "Forge");
});
test("Foundry · public 2014 only, priced and plain text", () => {
  const a = app();
  assert.equal(a.run("foundryItems.length"), 755);
  assert.ok(
    a.run(
      "foundryItems.every(x=>x.referenceId.startsWith('dnd5e:')&&x.price>0&&x.desc&&!/<[^>]*>|@UUID/.test(x.desc))",
    ),
  );
  assert.equal(a.run("referencesByName.get('longsword').price"), 15);
  assert.equal(
    a.run("stocks('General Store',referencesByName.get('platinum (1 lb.)'))"),
    false,
  );
  assert.equal(
    a.run("stocks('General Store',referencesByName.get('spyglass'))"),
    false,
  );
  assert.equal(a.run("referencesByName.get('glaive +1').type"), "Weapon");
});
test("Private item pack · additive and idempotent", async () => {
  const a = app(fixture);
  const item = {
    name: "Example",
    type: "Weapon",
    rarity: "Rare",
    referenceId: "world:demo",
    price: null,
    source: "Foundry · test",
    desc: "Text",
  };
  a.ctx.file = {
    text: async () =>
      JSON.stringify({ format: "edilan-items-1", items: [item, item] }),
  };
  await a.run("mergeItemPack(file)");
  await a.run("mergeItemPack(file)");
  const d = a.stored();
  assert.equal(d.items.length, 2);
  assert.deepEqual(d.items[0], fixture.items[0]);
  assert.deepEqual(d.history, fixture.history);
  assert.deepEqual(d.tables, fixture.tables);
  assert.equal(d.items[1].price, null);
});
test("Private pack · cancel or reject invalid entries without touching workspace", async () => {
  for (const accept of [false, true]) {
    const a = app(fixture, accept);
    a.ctx.file = {
      text: async () =>
        JSON.stringify({
          format: "edilan-items-1",
          items: [
            {
              name: "Example",
              type: "Weapon",
              rarity: "Rare",
              referenceId: "world:demo",
              price: accept ? -1 : 20,
              source: "Foundry",
            },
          ],
        }),
    };
    await a.run("mergeItemPack(file)");
    assert.deepEqual(a.stored(), fixture);
  }
});

test("Minimum du butin et parchemins 2014", () => {
  const { run } = app();
  assert.equal(run("rewards('Spell Scroll','Common',1,100,2,100).reduce((s,x)=>s+x.price,0)"),100);
  assert.equal(run("rewards('Spell Scroll','Common',0,50,2,50.01).length"),0);
  assert.equal(run("rewards('Spell Scroll','Common',0,49.99,2,25.01).length"),0);
  assert.equal(run("spellList('Fireball').includes('8d6')"),true);
});
test("0.9.3 city dependency, deletion and cancellation", () => {
  const a = forge();
  const before = a.stored();
  a.run("deleteCity(0)");
  assert.deepEqual(a.stored(), before);
  const cancelled = app(before, false);
  cancelled.run("selectedShop=data._edilanShops[0].id;deleteMerchant()");
  assert.deepEqual(cancelled.stored(), before);
  a.run("deleteMerchant();deleteCity(0)");
  assert.equal(a.stored()._edilanShops.length, 0);
  assert.equal(a.stored().cities.length, 0);
  assert.deepEqual(a.stored().items, before.items);
});
test("0.9.3 date rollover, schedule isolation and reload", async () => {
  const a = app({...fixture,cities:[...fixture.cities,{name:"Other"}]});
  a.run("go('Sessions');$('campaignYear').value='1';$('campaignMonth').value='12';$('campaignDay').value='30';$('sessionNo').value='4';saveClock('day')");
  assert.deepEqual(a.stored()._edilanClock,{session:4,year:2,month:1,day:1});
  const file={text:async()=>JSON.stringify({city:"Ville test",events:[{days:[1],title:"Festival",notes:"<test>"}]})};
  a.ctx.file=file;
  await a.run("importSchedule(file)");
  const b=app(a.stored());
  assert.match(b.run("cityAgenda()"), /&lt;test&gt;/);
  assert.doesNotMatch(b.run("calendarCity=1;cityAgenda()"), /Festival/);
  b.ctx.file=file;
  await b.run("go('Sessions');importSchedule(file)");
  assert.equal(b.stored().cities[1]._edilanSchedule,undefined);
});
