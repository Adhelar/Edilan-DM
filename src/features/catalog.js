function originOf(x) {
  return (
    referencesById.get(x.referenceId) ||
    referencesByName.get(x.name.toLowerCase())
  );
}
function catalog() {
  const hidden = new Set(
    data.items
      .filter((x) => !x._edilanVariantOf)
      .map((x) => x.name.toLowerCase()),
  );
  const personal = data.items.map((x) => {
    const original = originOf(x);
    const item = { ...original, ...x };
    if (!x.category && x.type && x.type !== original?.type)
      delete item.category;
    return item;
  });
  return [
    ...personal,
    ...referenceItems.filter((x) => !hidden.has(x.name.toLowerCase())),
  ];
}
function normalizedSearch(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
function provenance(x, i) {
  if (i >= data.items.length)
    return seedItems.some((y) => y.name === x.name)
      ? "EDILAN 0.5 · " + x.source
      : x.source;
  if (x._edilanVariantOf) {
    const parent =
      referencesById.get(x._edilanVariantOf) ||
      data.items.find((y) => y._edilanId === x._edilanVariantOf);
    return (
      "Variant · " +
      (parent?.name || x._edilanParentName || "Independent copy") +
      (x.source ? " · " + x.source : "")
    );
  }
  return originOf(x)
    ? "Customized · " + (x.source || "EDILAN")
    : "Personal · " + (x.source || "Homebrew");
}
function matchesItem(x, q) {
  const haystack = normalizedSearch(
    [
      x.name,
      x.desc,
      x.type,
      x.rarity,
      category(x),
      x.source,
      x._edilanVariantOf,
    ].join(" "),
  );
  return normalizedSearch(q)
    .trim()
    .split(/\s+/)
    .every((term) => haystack.includes(term));
}
function itemForm(i) {
  const x = draft || catalog()[i] || { name: "", desc: "", price: null };
  $("main").innerHTML =
    `<h2>Item</h2><label>Name<input id="n" value="${esc(x.name)}"></label><label>Description<textarea id="d">${esc(x.desc)}</textarea></label><label>Price<input id="p" type="number" min="0" step="1" value="${x.price == null ? "" : copperAtRate(x.price) / 100n}"></label><label>Currency<select id="priceUnit">${opts(Object.keys(coins), "PO")}</select></label><div class="filters">${coinInputs("p", x.price)}</div><label>Source<input id="itemSource" value="${esc(x.source)}"></label><button onclick="storeItem(${i})">Save</button><button onclick="render()">Cancel</button>`;
}
function editItem(i) {
  editing = true;
  draft = i === data.items.length ? draft : null;
  itemForm(i);
  const x = draft || catalog()[i] || {};
  const el = document.createElement("div");
  const choices = (values, selected) =>
    opts([...new Set([...values, selected])], selected);
  el.innerHTML = `<label>Type <select id="itype">${choices(
    types.filter((t) => t !== "Any"),
    x.type || "Equipment",
  )}</select></label><label>Rarity <select id="irarity">${choices(rarities, x.rarity || "Mundane")}</select></label><label>Economic category <select id="icat">${choices(categories(), category(x))}</select></label>`;
  $("priceUnit").parentElement?.after(el);
  let manuallySet = i >= 0;
  $("icat").onchange = () => (manuallySet = true);
  $("itype").onchange = () => {
    if (!manuallySet)
      $("icat").value = category({
        name: $("n").value,
        type: $("itype").value,
      });
  };
  if (i >= 0 && !draft) {
    const b = document.createElement("button");
    b.textContent = "Delete item";
    b.onclick = () => {
      if (confirm("Delete this item?")) {
        data.items.splice(i, 1);
        save();
        render();
      }
    };
    $("main").append(b);
  }
}
function storeItem(i) {
  const name = $("n").value.trim(),
    input = $("p");
  if (!name || input.validity?.badInput || Number(input.value) < 0) {
    alert("Check name and price.");
    return;
  }
  let price;
  try {
    price = coinTotal("p", $("priceUnit").value || "PO");
  } catch {
    alert("Invalid price");
    return;
  }
  const x = {
    ...(draft || data.items[i]),
    name,
    price,
    desc: $("d").value,
    type: $("itype").value,
    rarity: $("irarity").value,
    category: $("icat").value,
  };
  const source = $("itemSource").value.trim();
  if (source || typeof x.source === "string") x.source = source;
  if (draft && variantParent && data.items.includes(variantParent)) {
    variantParent._edilanId ??= newIdentity();
    x._edilanVariantOf = variantParent._edilanId;
  }
  variantParent = null;
  if (i < 0 || draft) data.items.push(x);
  else data.items[i] = x;
  draft = null;
  save();
  render();
}
function itemList() {
  const q = $("iq").value,
    k = $("ifilter").value || "All",
    kind = $("kindFilter").value || "Any",
    rare = $("rareFilter").value || "All",
    scope = $("scopeFilter").value || "All";
  const rows = catalog()
    .map((x, i) => ({ x, i }))
    .filter(
      ({ x, i }) =>
        matchesItem(x, q) &&
        (k === "All" || category(x) === k) &&
        (kind === "Any" || x.type === kind) &&
        (rare === "All" || x.rarity === rare) &&
        (scope === "All" ||
          (scope === "Foundry"
            ? String(x.source ?? "").startsWith("Foundry ·")
            : scope === "Reference"
              ? i >= data.items.length
              : i < data.items.length)),
    );
  $("ilist").innerHTML =
    "<small>" +
    rows.length +
    " results</small>" +
    rows
      .map(
        ({ x, i }) =>
          `<article><button class="itemline" onclick="catalogView(${i})"><span>${esc(x.name)}<br><small>${esc(category(x))} · ${esc(x.rarity)} · ${esc(provenance(x, i))}</small></span><span>${x.price == null ? "—" : cash(x.price)} ›</span></button></article>`,
      )
      .join("");
}
function catalogView(i) {
  const x = catalog()[i],
    j = i < data.items.length ? i : -1;
  $("main").innerHTML =
    `<button onclick="render()">← Back</button><article><h2>${esc(x.name)}</h2><small>${esc(category(x))} · ${esc(x.rarity)} · ${esc(provenance(x, i))}</small><pre>${esc(x.desc)}</pre><p>${x.price == null ? "—" : cash(x.price)}</p><button onclick="customize(${i},${j})">${j < 0 ? "Customize" : "Edit"}</button><button onclick="variant(${i})">Create variant</button></article>`;
}
let draft = null,
  variantParent = null;
function customize(i, j) {
  variantParent = null;
  draft = j < 0 ? { ...catalog()[i] } : null;
  editItem(j < 0 ? data.items.length : j);
}
function variant(i) {
  const x = catalog()[i];
  draft = {
    ...x,
    name: x.name + " (variant)",
    _edilanParentName: x.name,
    _edilanVariantOf: x._edilanId || x.referenceId || x.name,
  };
  variantParent = data.items[i] ?? null;
  delete draft._edilanId;
  editItem(data.items.length);
}
