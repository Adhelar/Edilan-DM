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
