export const $ = (id) => document.getElementById(id);
export const val = (id) => $(id).value.trim();
export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
export const utf = (s) => new TextEncoder().encode(s);
export async function hash(value) {
  return hex(
    await crypto.subtle.digest(
      "SHA-256",
      typeof value === "string" ? utf(value) : value,
    ),
  );
}
export function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
export function msg(id, text, kind = "") {
  const el = $(id);
  el.className = "msg " + kind;
  el.textContent = text;
}
let timer;
export function notify(text) {
  msg("notice", text);
  clearTimeout(timer);
  timer = setTimeout(() => msg("notice", ""), 4000);
}
export function bind(id, fn, where = "notice", event = "click") {
  $(id).addEventListener(event, async (e) => {
    e.preventDefault();
    const button = $(id);
    if (button.type === "button" || button.tagName === "BUTTON")
      button.disabled = true;
    try {
      await fn(e);
    } catch (err) {
      msg(where, err.message || "Unable to finish. Check your input.", "error");
    } finally {
      button.disabled = false;
    }
  });
}
export function download(name, data, type = "application/json") {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
export function save(name, data) {
  download(name + ".json", JSON.stringify(data, null, 2));
}
export async function read(file, max = 1000000) {
  requireThat(
    file && file.size <= max,
    "Choose a file of up to " + max / 1000000 + " MB.",
  );
  try {
    return JSON.parse(await file.text());
  } catch {
    throw Error("Choose a valid JSON export from this app.");
  }
}
export function tabs(keys, change) {
  keys.forEach(
    (key) =>
      ($(key).onclick = () => {
        keys.forEach((k) => {
          $(k).setAttribute("aria-pressed", k === key);
          $(k + "Pane").hidden = k !== key;
        });
        change?.(key);
      }),
  );
}
export function stats(obj) {
  return (
    '<div class="stats">' +
    Object.entries(obj)
      .map(
        ([k, v]) =>
          '<div class="stat">' + esc(v) + "<small>" + esc(k) + "</small></div>",
      )
      .join("") +
    "</div>"
  );
}
export function date() {
  return new Date().toISOString();
}
