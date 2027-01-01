import Papa from "papaparse";
import {
  $,
  val,
  esc,
  msg,
  bind,
  requireThat,
  download,
  stats,
} from "./common.js";
const columns = ["user", "role", "permissions", "last_login"];
const sample =
  "user,role,permissions,last_login\nalex,Viewer,read|admin,2026-06-19\njo,Editor,read|write,2026-06-24\nmia,Admin,read|write|approve,2026-06-08\nsam,Approver,read|approve,never\nasha,Viewer,read,2026-01-01\nkai,Viewer,read,2026-06-21";
function lines(s) {
  return s
    .toLowerCase()
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}
function split(s) {
  return s
    .toLowerCase()
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);
}
function day(s) {
  const time = Date.parse(s + "T00:00:00Z");
  requireThat(
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === s,
    "Check calendar date " + s.slice(0, 25),
  );
  return time;
}
export function audit(text, policy, pairs, date, threshold) {
  requireThat(text.length <= 1000000, "Use a CSV under 1 MB.");
  const now = day(date);
  requireThat(
    Number.isInteger(threshold) && threshold > 0 && threshold <= 3650,
    "Choose 1 to 3650 days.",
  );
  const roles = new Map();
  for (const line of lines(policy)) {
    const [role, list, ...rest] = line.split("=");
    requireThat(
      role.trim() &&
        list !== undefined &&
        !rest.length &&
        !roles.has(role.trim()),
      "Use one unique role per line with = before the permission list.",
    );
    roles.set(role.trim(), new Set(split(list)));
  }
  const conflicts = lines(pairs).map(split);
  requireThat(
    conflicts.every((x) => x.length === 2 && x[0] !== x[1]),
    "Use two different permissions per conflict, separated by |.",
  );
  const { data, errors, meta } = Papa.parse(text, {
    header: true,
    delimiter: ",",
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  requireThat(
    !errors.length &&
      !meta.renamedHeaders &&
      columns.every((k) => meta.fields.includes(k)),
    "Expected a valid CSV with user, role, permissions, last_login.",
  );
  requireThat(data.length > 0 && data.length <= 5000, "Use 1 to 5,000 rows.");
  const found = [],
    users = new Set();
  for (const r of data) {
    const user = r.user.trim(),
      role = r.role.trim(),
      login = r.last_login.trim(),
      perms = split(r.permissions);
    requireThat(
      user && role && !users.has(user.toLowerCase()),
      "Each user needs a role and a unique identifier.",
    );
    users.add(user.toLowerCase());
    const flag = (type, reason) => found.push({ user, role, type, reason });
    const allowed = roles.get(role.toLowerCase());
    if (!allowed) flag("Unknown role", "No rule defined for " + role);
    else {
      const excess = perms.filter((p) => !allowed.has(p));
      if (excess.length)
        flag("Excess access", "Outside role: " + excess.join(", "));
    }
    for (const [a, b] of conflicts)
      if (perms.includes(a) && perms.includes(b))
        flag("Conflict", a + " and " + b + " assigned together");
    if (login.toLowerCase() === "never") flag("Inactive", "No login recorded");
    else {
      const age = (now - day(login)) / 86400000;
      requireThat(age >= 0, "Review date precedes a login for " + user);
      if (age >= threshold) flag("Inactive", age + " days since login");
    }
  }
  return { total: data.length, found };
}
if (typeof document !== "undefined") {
  let result;
  function invalidate() {
    result = null;
    $("export").hidden = true;
    $("summary").textContent = "Run the audit to refresh the report.";
    $("findings").textContent = "";
    msg("error", "");
  }
  function filtered() {
    return (
      result?.found.filter(
        (f) =>
          $("filter").value === "All findings" || f.type === $("filter").value,
      ) || []
    );
  }
  function render() {
    const rows = filtered();
    $("findings").innerHTML =
      rows
        .slice(0, 100)
        .map(
          (f) =>
            '<div class="item"><b>' +
            esc(f.user) +
            " · " +
            esc(f.role) +
            "</b><p>" +
            esc(f.type) +
            " · " +
            esc(f.reason) +
            "</p></div>",
        )
        .join("") || "No matching findings.";
    if (rows.length > 100)
      $("findings").append(
        "Showing 100 of " + rows.length + ". Export includes the full filter.",
      );
    $("export").hidden = !rows.length;
  }
  function run() {
    invalidate();
    result = audit(
      val("csv"),
      val("policy"),
      val("pairs"),
      val("day"),
      Number(val("days")),
    );
    $("summary").innerHTML = stats({
      Users: result.total,
      Flagged: new Set(result.found.map((x) => x.user)).size,
      Findings: result.found.length,
    });
    $("filter").selectedIndex = 0;
    render();
  }
  function reset() {
    $("csv").value = sample;
    $("file").value = "";
    $("day").value = "2026-07-01";
    $("days").value = 90;
    for (const id of ["pairs", "policy"]) $(id).value = $(id).defaultValue;
    run();
  }
  for (const id of ["csv", "day", "days", "policy", "pairs"])
    $(id).oninput = invalidate;
  bind(
    "file",
    async () => {
      invalidate();
      const f = $("file").files[0];
      requireThat(f && f.size <= 1000000, "Choose a CSV of up to 1 MB.");
      $("csv").value = await f.text();
      $("day").value = new Date().toISOString().slice(0, 10);
    },
    "error",
    "change",
  );
  bind("run", run, "error");
  bind("reset", reset);
  bind("template", () => download("access.csv", sample, "text/csv"));
  bind("export", () =>
    download(
      "findings.csv",
      Papa.unparse(filtered(), { escapeFormulae: true }),
      "text/csv",
    ),
  );
  $("filter").onchange = () => {
    if (result) render();
  };
  reset();
}
