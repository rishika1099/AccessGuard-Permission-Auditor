import test from "node:test";
import assert from "node:assert/strict";
import { audit } from "./src/main.js";
const run = (s) =>
  audit(
    "user,role,permissions,last_login\n" + s,
    "reader=read",
    "read|approve",
    "2026-03-01",
    30,
  );
test("flag excess, incompatible and inactive grants", () =>
  assert.equal(run("Pat,reader,read|approve,never").found.length, 3));
test("reject duplicates and invalid dates", () => {
  assert.throws(() => run("Al,reader,read,2026-02-30"));
  assert.throws(() => run("Jo,reader,read,never\njo,reader,read,never"));
  assert.equal(run("Sal,reader,read,2026-02-28").found.length, 0);
});
