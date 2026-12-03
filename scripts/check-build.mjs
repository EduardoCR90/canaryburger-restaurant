import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import astro from "../astro.config.mjs";

const origin = new URL(astro.site).origin;
const base = astro.base.replace(/\/$/, "");
const routes = ["", "carta/", "restaurante/", "reservas/"];

for (const route of routes) {
  const page = await readFile(`dist/${route}index.html`, "utf8");
  const url = new URL(`${base}/${route}`, origin);
  assert.match(page, /<title>[^<]+<\/title>/);
  assert.match(page, /<h1(?:\s|>)/);
  assert.ok(page.includes(`rel="canonical" href="${url.href}"`), `Canonical for ${route}`);
  assert.ok(page.includes(`property="og:url" content="${url.href}"`), `Open Graph URL for ${route}`);
  for (const [, href] of page.matchAll(/\b(?:href|src)="(\/[^"]*)"/g)) {
    const asset = new URL(href.replaceAll("&amp;", "&"), url);
    if (asset.origin !== origin) continue;
    assert.ok(asset.pathname.startsWith(base + "/"), `Incorrect base for ${href}`);
    const publicPath = decodeURIComponent(asset.pathname.slice(base.length));
    const file = publicPath.endsWith("/") ? publicPath + "index.html" : publicPath;
    assert.ok((await stat("dist" + file)).isFile(), `Missing built resource ${href}`);
  }
}
