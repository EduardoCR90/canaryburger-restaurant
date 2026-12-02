import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir, lstat } from "node:fs/promises";
import { join } from "node:path";

const digest = (value) => createHash("sha256").update(value).digest("hex");

async function paths(directory, prefix = "") {
  const result = [];
  for (const entry of await readdir(join(directory, prefix), { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    assert.ok(!entry.isSymbolicLink(), "Template distribution cannot contain symlinks");
    if (entry.isDirectory()) result.push(...(await paths(directory, path)));
    else result.push(path);
  }
  return result.sort();
}

const lock = JSON.parse(await readFile("template.lock.json", "utf8"));
const manifest = JSON.parse(await readFile("instance.manifest.json", "utf8"));
assert.equal(lock.format, 1);
assert.equal(manifest.format, 1);
// The manifest records the original provisioning. The lock identifies the current distribution.
const release = JSON.parse(
  await readFile("vendor/restaurant-template/template.release.json", "utf8"),
);
for (const key of ["template_key", "configuration_contract", "content_contract", "visual_contract"])
  assert.equal(release[key], manifest.template[key], key);
if (manifest.template.version === lock.version)
  assert.equal(manifest.template.source_commit, lock.commit);
assert.equal(release.version, lock.version);
assert.match(lock.commit, /^[a-f0-9]{40}$/);
assert.ok((await lstat("vendor/restaurant-template")).isDirectory());
assert.deepEqual(await paths("vendor/restaurant-template"), Object.keys(lock.files).sort());
for (const [file, hash] of Object.entries(lock.files))
  assert.equal(digest(await readFile(join("vendor/restaurant-template", file))), hash, file);
console.log(`Instance ${manifest.request_id} · template ${lock.version} verified`);
