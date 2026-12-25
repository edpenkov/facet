import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";

test("everything in the repository is in English", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).trim().split("\n").filter((f) => fs.existsSync(f));
  assert.deepEqual(files.filter((f) => /\p{Script=Cyrillic}/u.test(fs.readFileSync(f, "utf8"))), []);
});
