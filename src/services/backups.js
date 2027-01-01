function download(raw, name) {
  if (raw == null) {
    alert("No backup available");
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function backup() {
  download(JSON.stringify(data, null, 2), "edilan-backup.json");
}
function recover(label) {
  try {
    download(
      store.read(
        label === "legacy"
          ? "edilan"
          : key() + (label ? "-backup-" + label : ""),
      ),
      "edilan-" + (label || "raw") + ".json",
    );
  } catch (e) {
    alert(e.message);
  }
}
async function restore(f) {
  if (!f) return;
  if (unsaved) {
    alert("Export unsaved edits and reload before importing.");
    return;
  }
  const start = epoch,
    owner = key();
  try {
    const next = validate(JSON.parse(await f.text()));
    if (owner !== key() || start !== epoch)
      throw Error("Workspace changed. Retry.");
    if (
      !confirm(
        "Replace this workspace? A signed-in import can sync to the cloud.",
      )
    )
      return;
    if (corrupt) {
      if (!confirm("Archive damaged data and restore this validated file?"))
        return;
      blocked = false;
      try {
        replaceData(next);
        corrupt = false;
      } catch (err) {
        blocked = true;
        throw err;
      }
    } else replaceData(next);
    render();
    save(false);
  } catch (e) {
    alert("Import stopped: " + e.message);
  }
}
function recoveryUI() {
  let legacy = "";
  try {
    if (!session && store.read("edilan") !== null)
      legacy =
        '<p>Unassigned 0.5 campaign on this device. Export it, verify ownership and import into the intended workspace.</p><button onclick="recover(&quot;legacy&quot;)">Export original 0.5</button>';
  } catch {}
  return (
    legacy +
    '<button onclick="recover(&quot;migration&quot;)">Export pre-upgrade copy</button>' +
    '<button onclick="recover(&quot;&quot;)">Export raw workspace</button><button onclick="recover(&quot;local&quot;)">Export previous local</button><button onclick="recover(&quot;cloud&quot;)">Export previous cloud</button>'
  );
}

async function mergeItemPack(file) {
  if (!file) return;
  const start = epoch,
    owner = key();
  try {
    const pack = JSON.parse(await file.text());
    if (start !== epoch || owner !== key() || blocked || unsaved)
      throw Error("Workspace unavailable or changed.");
    if (pack?.format !== "edilan-items-1" || !Array.isArray(pack.items))
      throw Error("Choose an EDILAN item pack.");
    const ids = new Set(data.items.map((x) => x.referenceId));
    const names = new Set(data.items.map((x) => x.name.trim().toLowerCase()));
    const next = structuredClone(data);
    const added = [];
    for (const x of pack.items) {
      if (
        !named(x) ||
        !x.name.trim() ||
        !/^world:[a-zA-Z0-9_-]+$/.test(x.referenceId) ||
        typeof x.source !== "string" ||
        !types.includes(x.type) ||
        !rarities.includes(x.rarity)
      )
        throw Error("Invalid item.");
      const name = x.name.trim().toLowerCase();
      if (ids.has(x.referenceId) || names.has(name)) continue;
      ids.add(x.referenceId);
      names.add(name);
      const { referenceId, type, rarity, price, desc, source, category } = x;
      next.items.push({
        name: x.name,
        referenceId,
        type,
        rarity,
        price,
        desc,
        source,
        category,
        _edilanId: newIdentity(),
      });
      added.push(x.name);
    }
    validate(next);
    if (!added.length) return alert("No new items.");
    if (
      !confirm(
        "Add " +
          added.length +
          " items? " +
          (pack.items.length - added.length) +
          " duplicates skipped. This can sync to your account.\n" +
          added.slice(0, 20).join("\n"),
      )
    )
      return;
    replaceData(next);
    save(false);
    go("Items");
  } catch (e) {
    alert("Import stopped: " + e.message);
  }
}
