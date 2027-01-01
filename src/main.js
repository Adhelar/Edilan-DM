try {
  session = readSession();
} catch {}
openCampaign();
$("nav").innerHTML = tabs
  .map((t) => `<button onclick="go('${t}')">${t}</button>`)
  .join("");
render();
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("sw.js").catch(console.error);
window.addEventListener("storage", (e) => {
  if (e.key === "edilan-auth" || e.key === null) {
    try {
      if ((readSession()?.user.id ?? null) !== (session?.user.id ?? null)) {
        location.reload();
        return;
      }
      session = readSession();
    } catch {
      blocked = true;
    }
  }
  if (e.key === key() || e.key === null) {
    blocked = true;
    status("Workspace changed in another tab. Export edits and reload.");
  }
});
window.addEventListener("beforeunload", (e) => {
  if (unsaved || editing) {
    e.preventDefault();
    e.returnValue = true;
  }
});
accountUI();
notice();
if (session) syncNow();
window.addEventListener("online", () => syncNow());
setInterval(() => {
  if (session && document.visibilityState === "visible" && !conflict) syncNow();
}, 30000);
