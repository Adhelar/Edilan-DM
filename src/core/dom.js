const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
function status(s) {
  $("cloudstatus").textContent = s;
}
function opts(a, v) {
  return a
    .map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
}
function num(id, min, max) {
  return Math.min(max, Math.max(min, Math.floor(Number($(id).value) || 0)));
}
