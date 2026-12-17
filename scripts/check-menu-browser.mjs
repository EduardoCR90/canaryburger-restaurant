import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dist = resolve('dist');
const production = process.env.MENU_TEST_URL;
const server = production ? null : createServer(async (req, res) => {
  try {
    const route = new URL(req.url, 'http://localhost').pathname;
    const filename = resolve(dist, '.' + route + (route.endsWith('/') ? 'index.html' : ''));
    if (!filename.startsWith(dist + sep)) throw new Error('Invalid path');
    const mime = { '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.html':'text/html' };
    const body = await readFile(filename);
    res.writeHead(200, { 'content-type': mime[extname(filename)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
if (server) await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = production || `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium', args: ['--no-sandbox'] });
const screenshotDir = process.env.MENU_TEST_SCREENSHOTS;
if (screenshotDir) await mkdir(screenshotDir, { recursive: true });

try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', ignoreHTTPSErrors: true });
    const errors = [];
    let apiRequests = 0;
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => { if (['xhr', 'fetch'].includes(request.resourceType()) && new URL(request.url()).origin !== new URL(base).origin) apiRequests++; });
    await page.goto(new URL('carta/', base).href);
    const menu = page.locator('[data-category-menu]');
    const index = menu.locator('[data-menu-index]');
    const category = menu.locator('[data-category-id]').first();
    const tile = index.locator('.category-tile').first();
    const count = await menu.locator('[data-category-id]').count();
    const dishes = await menu.locator('article').count();
    assert.ok(count > 0);
    const anchor = await tile.getAttribute('href');
    const legacy = '#categoria-' + await category.getAttribute('data-category-id');
    await index.waitFor({ state: 'visible' });
    assert.equal(await menu.getAttribute('data-view'), 'categories');
    assert.equal(await menu.locator('article:visible').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (width <= 720) {
      assert.equal(await index.locator('ul').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 2);
    }
    if (width === 390 && screenshotDir) {
      // Only a live CMS build has photographs. Wait for decoding before taking evidence.
      const covers = index.locator('img');
      if (await covers.count()) await covers.evaluateAll((images) =>
        Promise.all(images.map((image) => image.decode())),
      );
      await page.screenshot({path: screenshotDir + '/carta-390.png'});
    }
    await tile.focus();
    await page.keyboard.press('Enter');
    await category.waitFor({state:'visible'});
    assert.equal(new URL(page.url()).hash, anchor);
    assert.equal(await menu.locator('[data-category-id]:visible').count(), 1);
    assert.equal(await category.locator('h2').evaluate((node) => node === document.activeElement), true);
    const photo = category.locator('.dish-photo-frame').first();
    if (await photo.count()) {
      const bounds = await photo.boundingBox();
      assert.ok(bounds && bounds.height <= bounds.width + 1, 'Dish photo should retain a fixed thumbnail ratio');
    }
    assert.equal(await category.evaluate((node) => getComputedStyle(node).animationName), 'none');
    if (width === 390 && screenshotDir) {
      const firstPhoto = category.locator('img').first();
      if (await firstPhoto.count()) await firstPhoto.evaluate((image) => image.decode());
      await page.screenshot({path: screenshotDir + '/categoria-390.png'});
    }
    await menu.locator('.end-category:visible').click();
    await index.waitFor();
    assert.equal(await tile.evaluate((node) => node === document.activeElement), true);
    await index.getByRole('link', {name:'Ver toda la carta'}).click();
    assert.equal(await menu.locator('[data-category-id]:visible').count(), count);
    assert.equal(await menu.locator('article:visible').count(), dishes);
    await page.goBack();
    await index.waitFor();
    await page.goBack();
    await category.waitFor();
    await page.goForward();
    await index.waitFor();
    await page.goForward();
    await menu.locator('[data-full-menu-title]').waitFor();
    await page.goto(new URL('carta/' + legacy, base).href);
    await category.waitFor();
    assert.equal(await menu.locator('[data-category-id]:visible').count(), 1);

    if (width === 390 && await page.locator('.language-switch a[hreflang="en"]').count()) {
      await page.locator('.language-switch a[hreflang="en"]').click();
      await page.waitForURL(new URL('en/carta/' + anchor, base).href);
      await page.getByRole('link', { name: 'All categories' }).first().waitFor();
      assert.equal(await menu.locator('[data-category-id]:visible').count(), 1);
      const back = page.locator('.language-switch a[hreflang="es"]');
      await back.click();
      await page.waitForURL(new URL('carta/' + anchor, base).href);
      await category.waitFor();
    }
    assert.equal(apiRequests, 0);
    assert.deepEqual(errors, []);
    await page.close();
  }

  const basic = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce', viewport: {width: 390, height: 850}, ignoreHTTPSErrors: true });
  await basic.goto(new URL('carta/', base).href);
  assert.ok(await basic.locator('[data-category-id]:visible').count());
  const old = await basic.locator('.legacy-anchor').first().getAttribute('id');
  await basic.goto(new URL('carta/#' + old, base).href);
  assert.ok(await basic.locator('[data-category-id]:visible').count());
  const full = basic.getByRole('link', { name: 'Ver toda la carta' });
  await full.focus();
  await full.press('Enter');
  await basic.waitForURL(new URL('carta/#toda-la-carta', base).href);
  console.log('Carta verificada a 320, 390, 768 y 1440 px, teclado, atrás/adelante, referencias antiguas y acceso sin JavaScript.');
} finally {
  await browser.close();
  if (server) await new Promise((done) => server.close(done));
}
