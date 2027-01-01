const URLBASE = "https://ivnlzjkzgekxozsjdjly.supabase.co",
  KEY = "sb_publishable_IDP1FxjkPyRl-WQh7YXagg_yuE54CMm";
function accountUI() {
  $("account").innerHTML = session
    ? '<button onclick="syncNow()">Sync now</button><button onclick="logout()">Sign out</button>'
    : '<form onsubmit="login(event)"><input id="email" type="email" autocomplete="username" required placeholder="Email"><input id="password" type="password" autocomplete="current-password" required placeholder="Password"><button>Sign in</button></form>';
  status(
    session ? "Signed in · local data available" : "Local mode · not signed in",
  );
}
function authStore(s) {
  if (s) store.write("edilan-auth", JSON.stringify(s));
  else store.remove("edilan-auth");
  session = s;
}
async function api(path, method = "GET", body, extra = {}) {
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const r = await fetch(URLBASE + path, {
      method,
      signal: controller.signal,
      headers: {
        apikey: KEY,
        "Content-Type": "application/json",
        ...(session?.access_token
          ? { Authorization: "Bearer " + session.access_token }
          : {}),
        ...extra,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    if (r.status === 204) return null;
    return r.text ? JSON.parse((await r.text()) || "null") : r.json();
  } finally {
    clearTimeout(timeout);
  }
}
function normalized(s) {
  if (!s?.user?.id || !s.access_token) throw Error("Invalid session");
  s.expires_at = s.expires_at || Date.now() / 1000 + s.expires_in;
  if (!Number.isFinite(s.expires_at)) throw Error("Invalid expiration");
  return s;
}
async function token() {
  if (session.expires_at * 1000 < Date.now() + 60000) {
    const s = normalized(
      await api("/auth/v1/token?grant_type=refresh_token", "POST", {
        refresh_token: session.refresh_token,
      }),
    );
    checkState();
    if (s.user.id !== session.user.id) throw Error("Session changed");
    authStore(s);
  }
}
function changeAccount(s) {
  clearTimeout(timer);
  epoch++;
  authStore(s);
  openCampaign();
  draft = null;
  variantParent = null;
  clearConflict();
  activeEvent = null;
  currentLoot = null;
  merchantStock = [];
  selectedShop = null;
  quickContext = null;
  details = [];
  eventLoot = [];
  locked = [];
  accountUI();
  go("Home");
  notice();
}
function notice() {
  if (blocked)
    status("Storage locked. Data → Export raw workspace. Sync paused.");
  else if (!session)
    try {
      if (store.read("edilan") !== null)
        status(
          "Original 0.5 data preserved. Data → Export original 0.5. Sign in for your cloud workspace.",
        );
    } catch {}
}
async function login(e) {
  e.preventDefault();
  if (busy || unsaved) return;
  busy = true;
  try {
    const s = normalized(
      await api("/auth/v1/token?grant_type=password", "POST", {
        email: $("email").value,
        password: $("password").value,
      }),
    );
    if (!session && !unsaved && !readSession()) changeAccount(s);
  } catch (err) {
    status("Sign-in failed: " + err.message);
  } finally {
    busy = false;
  }
  if (session) syncNow();
}
async function logout() {
  if (busy) {
    status("Sync in progress. Retry sign out shortly.");
    return;
  }
  if (
    unsaved &&
    !confirm("Unsaved edits will be lost. Cancel to export first.")
  )
    return;
  busy = true;
  clearTimeout(timer);
  try {
    const revoke = api("/auth/v1/logout", "POST").catch(() =>
      status("Signed out locally. Server logout unavailable."),
    );
    changeAccount(null);
    await revoke;
  } catch (e) {
    status("Sign-out failed. Check storage.");
  } finally {
    busy = false;
  }
}
