import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("the generated instance pins its template and public configuration", async () => {
  const manifest = JSON.parse(await readFile("instance.manifest.json", "utf8"));
  const lock = JSON.parse(await readFile("template.lock.json", "utf8"));
  assert.equal(manifest.format, 1);
  const release = JSON.parse(
    await readFile("vendor/restaurant-template/template.release.json", "utf8"),
  );
  assert.equal(release.version, lock.version);
  assert.match(manifest.template.version, /^\d+\.\d+\.\d+$/);
  assert.match(manifest.template.source_commit, /^[a-f0-9]{40}$/);
  assert.match(manifest.configuration_hash, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(manifest).toLowerCase().includes("token"));
});
