const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("fs"),
  { pathToFileURL } = require("url");
const server = require("http").createServer((req, res) => {
  let f = req.url === "/" ? "index.html" : req.url.slice(1);
  if (
    !/^(index.html|sw.js|manifest.json|styles\/app.css|src\/(?:\w+\/)?\w+\.js)$/.test(
      f,
    ) ||
    !fs.existsSync(f)
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    {
      js: "text/javascript",
      css: "text/css",
      html: "text/html",
      json: "application/json",
    }[f.split(".").at(-1)] + ";charset=utf-8",
  );
  res.end(fs.readFileSync(f));
});
(async () => {
  const b = await chromium.launch({ channel: "msedge", headless: true });
  try {
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    const p = await b.newPage();
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4000);
    const capture = () =>
      p.evaluate(() =>
        JSON.stringify({
          defaults,
          spells,
          rarity,
          seedItems,
          baseCats,
          types,
          rarities,
        }),
      );

    await p.goto(pathToFileURL(require("path").resolve("index.html")).href);
    const reference = await capture();
    assert.equal(
      require("node:crypto")
        .createHash("sha256")
        .update(reference)
        .digest("hex"),
      "1fc5e89e4feb2fbe42ddadcd8c7eefd6b4bd273ef692d5cb35968abde514bce3",
    );
    console.log("Reference identical, file OK", errors);
    await p.evaluate(() => {
      localStorage.setItem("edilan", JSON.stringify(data));
    });
    await p.reload();

    for (const t of [
      "Data",
      "Items",
      "Tables",
      "Cities",
      "Prices",
      "Spells",
      "Loot",
      "Merchants",
      "History",
      "Home",
    ])
      await p.locator("nav").getByText(t, { exact: true }).click();
    await p.locator("nav").getByText("Items", { exact: true }).click();
    await p.locator(".itemline").nth(3).click();
    await p.getByText("Customize").click();
    await p.getByText("Cancel").click();
    assert.equal(await p.evaluate(() => data.items.length), 2);
    await p.getByText("+ Item").click();
    await p.fill("#n", "Blade");
    await p.selectOption("#itype", "Weapon");
    await p.getByText("Save", { exact: true }).click();
    assert.equal(
      await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("edilan-guest")).items.at(-1)
            .category,
      ),
      "Weapons",
    );
    await p.locator("nav").getByText("Cities", { exact: true }).click();
    await p.fill("#city-0", "150");
    await p.press("#city-0", "Tab");
    assert.equal(await p.inputValue("#rate-0-0"), "150");
    await p.fill("#rate-0-0", "0");
    await p.press("#rate-0-0", "Tab");
    assert.equal(await p.inputValue("#rate-0-0"), "0");
    await p.click("#inherit-0-0");
    assert.equal(await p.inputValue("#rate-0-0"), "150");
    await p.locator("nav").getByText("Prices", { exact: true }).click();
    await p.fill("#ps", "battleaxe");
    await p.selectOption("#currency", "PA");
    assert.match(await p.innerText("#pr"), /150 PA/);
    await p.locator("nav").getByText("Items", { exact: true }).click();
    await p.selectOption("#scopeFilter", "Foundry");
    await p.fill("#iq", "spyglass");
    assert.ok((await p.locator(".itemline").count()) > 0);
    await p.selectOption("#scopeFilter", "All");
    await p.fill("#iq", "battleaxe");
    await p.selectOption("#kindFilter", "Weapon");
    await p.locator(".itemline").first().click();
    await p.getByText("Create variant").click();
    await p.fill("#n", "Épreuve");
    await p.fill("#p", "3");
    await p.selectOption("#priceUnit", "PE");
    await p.getByText("Save", { exact: true }).click();
    await p.fill("#iq", "epreuve");
    await p.selectOption("#scopeFilter", "Personal");
    assert.match(await p.innerText("#ilist"), /1 PO 5 PA/);
    assert.equal(await p.evaluate(() => data.items.at(-1).price), 1.5);
    await p.setViewportSize({ width: 390, height: 844 });
    for (const t of ["Cities", "Prices", "Items"]) {
      await p.locator("nav").getByText(t, { exact: true }).click();
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        t,
      );
    }
    console.log("0.8 currency, rates, variant, filters, mobile width OK");
    await p.locator("nav").getByText("Tables").click();
    await p.fill("#roll", "2");
    await p.getByText("Resolve", { exact: true }).click();
    assert.match(await p.innerText("#result"), /Disastrous/);
    await p.fill("#roll", "99");
    await p.getByText("Resolve", { exact: true }).click();
    assert.match(await p.innerText("#result"), /Exceptional event/);
    await p.selectOption("#table", "0");
    await p.fill("#roll", "91");
    await p.getByText("Resolve").click();
    await p.getByText("Save encounter").click();
    await p.goto("http://127.0.0.1:" + server.address().port + "/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.reload();
    await p.evaluate(() => {
      data.history.push("offline");
      save();
    });
    await p.locator("nav").getByText("Merchants").click();
    await p.getByText("+ New merchant").click();
    await p.fill("#shopName", "Test Forge");
    await p.selectOption("#shopType", "Blacksmith");
    await p.fill("#initial", "0");
    await p.getByText("Save merchant").click();
    await p.selectOption("#addItem", {
      label: await p
        .locator("#addItem option")
        .filter({ hasText: "Battleaxe" })
        .first()
        .innerText(),
    });
    await p.fill("#addQty", "2");
    await p.getByText("Add stock", { exact: true }).click();
    await p.locator(".stock button").filter({ hasText: "Sell ·" }).click();
    assert.equal(await p.evaluate(() => currentShop().funds), 11000);
    await p.locator(".stock button").filter({ hasText: "Buy ·" }).click();
    assert.equal(await p.evaluate(() => currentShop().funds), 10500);
    await p.getByText("Edit merchant").click();
    await p.fill("#period", "3");
    await p.getByText("Save merchant").click();
    await p.locator(".stock button").filter({ hasText: "Sell ·" }).click();
    await p.fill("#days", "3");
    await p.getByText("Advance days").click();
    assert.equal(await p.evaluate(() => currentShop().stock[0].qty), 2);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await p.getByText("Generate inventory").click();
    await p.getByText("Save as merchant").click();
    await p.fill("#shopName", "Market");
    await p.getByText("Save merchant").click();
    assert.equal(
      await p.evaluate(() =>
        currentShop().stock.reduce((a, l) => a + l.qty, 0),
      ),
      8,
    );
    console.log("Merchant save, buy, sell, restock, quick inventory OK");

    await p.context().setOffline(true);
    await p.reload();
    assert.equal(await capture(), reference);
    assert.equal(
      await p.evaluate(() => data.history.includes("offline")),
      true,
    );
    await p.locator("nav").getByText("Merchants").click();
    await p.selectOption("#shops", "0");
    assert.equal(await p.evaluate(() => currentShop().funds), 11500);
    assert.equal(await p.evaluate(() => currentShop().name), "Test Forge");
    await p.evaluate(async () => {
      const before = store.read(key());
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("edilan-test", 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("campaigns");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const owner = await stageCampaign(db);
      let failed = false;
      try {
        await stageCampaign(db);
      } catch {
        failed = true;
      }
      if (owner !== key() || !failed || store.read(key()) !== before)
        throw Error("IndexedDB test failed");
      db.close();
    });
    console.log("IndexedDB copy verified");
    assert.deepEqual(errors, []);
    console.log("Offline OK");
  } finally {
    await b.close();
  }
})().finally(() => server.close());
