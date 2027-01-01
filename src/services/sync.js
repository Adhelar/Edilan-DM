function metaKey() {
  return "edilan-meta-" + session.user.id;
}
function meta() {
  return JSON.parse(store.read(metaKey())) || {};
}
function putMeta(m) {
  store.write(metaKey(), JSON.stringify(m));
}
function showConflict(remote) {
  conflict = { version: remote.updated_at, raw: JSON.stringify(remote.data) };
  status("Conflict: both copies retained. Export before choosing.");
  $("resolution").innerHTML =
    '<button onclick="resolveCopy(0)">Export cloud</button><button onclick="resolveCopy(1)">Use cloud</button><button onclick="resolveCopy(2)">Keep local</button>';
}
function resolveCopy(choice) {
  if (!conflict || busy) return;
  if (!choice) return download(conflict.raw, "edilan-cloud.json");
  if (
    confirm(
      choice === 1
        ? "Replace local with cloud?"
        : "Replace cloud with this local copy?",
    )
  )
    syncNow(choice);
}
function clearConflict() {
  conflict = null;
  $("resolution").innerHTML = "";
}
function equivalent(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && equivalent(a[k], b[k]))
  );
}
async function syncNow(choice) {
  if (!session || busy || blocked || unsaved || editing) return;
  if (!navigator.onLine) {
    status("Offline — local data retained");
    return;
  }
  busy = true;
  const start = epoch;
  try {
    checkState();
    await token();
    checkState();
    const uid = session.user.id,
      path = "/rest/v1/edilan_data",
      filter = "?user_id=eq." + encodeURIComponent(uid);
    const rows = await api(path + filter + "&select=data,updated_at");
    if (epoch !== start || editing || unsaved) return;
    checkState();
    if (!Array.isArray(rows) || rows.length > 1)
      throw Error("Unexpected cloud response");
    const remote = rows[0],
      m = meta(),
      snapshot = JSON.stringify(data);
    if (rows.length && (!remote?.updated_at || !validate(remote.data)))
      throw Error("Invalid cloud record");
    const raw = remote && JSON.stringify(remote.data);
    const chosen =
      remote &&
      conflict &&
      conflict.version === remote.updated_at &&
      conflict.raw === raw;
    if (remote && equivalent(remote.data, data)) {
      if (base === null) localSave();
      putMeta({ version: remote.updated_at, snapshot });
      clearConflict();
      status("Synced");
      return;
    }
    if (
      remote &&
      (base === null ||
        m.version !== remote.updated_at ||
        conflict ||
        !m.snapshot ||
        !equivalent(remote.data, JSON.parse(m.snapshot)))
    ) {
      if (
        base === null ||
        (snapshot === m.snapshot && !conflict) ||
        (chosen && choice === 1)
      ) {
        replaceData(remote.data);
        render();
        putMeta({ version: remote.updated_at, snapshot: raw });
        clearConflict();
        status("Cloud data loaded");
        return;
      }
      if (!chosen || choice !== 2) {
        showConflict(remote);
        return;
      }
      checkpoint("cloud", raw);
    }
    if (!remote && (m.version || conflict)) {
      status("Cloud row missing. Sync paused. Export local data.");
      return;
    }
    if (!remote && base === null) {
      status(
        "No cloud copy. Import a backup or save to start. For 0.5 data sign out and open Data.",
      );
      return;
    }
    if (remote && m.snapshot === snapshot && !conflict) {
      status("Synced");
      return;
    }
    let stamp = new Date().toISOString();
    if (remote && Date.parse(remote.updated_at) === Date.parse(stamp))
      stamp = new Date(Date.now() + 1).toISOString();
    const payload = { data: JSON.parse(snapshot), updated_at: stamp },
      headers = { Prefer: "return=representation" };
    const result = remote
      ? await api(
          path +
            filter +
            "&updated_at=eq." +
            encodeURIComponent(remote.updated_at),
          "PATCH",
          payload,
          headers,
        )
      : await api(path, "POST", { user_id: uid, ...payload }, headers);
    checkState();
    if (result?.length !== 1 || !result[0].updated_at)
      throw Error("Concurrent update. Retry sync");
    putMeta({ version: result[0].updated_at, snapshot });
    clearConflict();
    status(epoch === start ? "Synced" : "Changes pending");
  } catch (e) {
    status(
      /HTTP (400|401|403)/.test(e.message)
        ? "Session or permission error. Sign out and reconnect."
        : "Sync paused: " + e.message,
    );
  } finally {
    busy = false;
    if (epoch !== start && !unsaved) {
      clearTimeout(timer);
      timer = setTimeout(syncNow, 1000);
    }
  }
}
