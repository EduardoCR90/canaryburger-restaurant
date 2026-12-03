import assert from "node:assert/strict";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
const canonicalOrigin = "https://canaryburger.codecanario.com";
const secure = process.env.CANARY_PROBE_HTTP !== "1";
const origin = secure ? canonicalOrigin : canonicalOrigin.replace("https:", "http:");
const routes = ["/", "/carta/", "/restaurante/", "/reservas/", "/validacion-canaryburger-31/"];
const browser = await chromium.launch();
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    const resources = new Set();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("requestfailed", (request) => {
      if (request.failure()?.errorText !== "net::ERR_ABORTED")
        errors.push(request.resourceType() + " " + request.failure()?.errorText);
    });
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.status() + " " + response.url());
      if (response.ok() && new URL(response.url()).origin === origin)
        resources.add(response.request().resourceType());
    });
    for (const route of routes) {
      const expected = origin + route;
      const response = await page.goto(expected, { waitUntil: "networkidle" });
      assert.equal(response.status(), 200, route);
      assert.equal(page.url(), expected);
      assert.ok(await page.title(), route + " title");
      assert.ok(await page.locator('meta[name="description"]').getAttribute("content"));
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), canonicalOrigin + route);
      assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"), canonicalOrigin + route);
      assert.equal(await page.locator('[href^="/canaryburger-restaurant/"]').count(), 0);
    }
    await page.goto(origin + "/restaurante/");
    const images = await page.locator(".gallery img").all();
    assert.ok(images.length > 0, "gallery images");
    for (const img of images) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((node) => node.decode());
      assert.ok(await img.evaluate((node) => node.naturalWidth > 0));
    }
    await page.goto(origin + "/");
    const link = page.locator('a[href="/carta/"]:visible').first();
    await link.click();
    await page.waitForURL(origin + "/carta/");
    await page.goBack();
    await page.waitForURL(origin + "/");
    assert.ok(resources.has("stylesheet"), "local stylesheet");
    assert.ok(resources.has("script"), "local JavaScript");
    assert.deepEqual(errors, []);
    console.log(`width=${width} routes=${routes.length} gallery_images=${images.length} https=${secure} navigation=true stylesheet=true script=true`);
    await page.close();
  }
} finally {
  await browser.close();
}
