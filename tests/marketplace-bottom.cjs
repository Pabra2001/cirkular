const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { chromium, devices } = require('playwright');

const root = resolve(process.argv[2] ?? resolve(__dirname, '..'));
const origin = 'https://cirkular.test';
const lime = [172, 255, 7, 255];

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CIRKULAR_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ ...devices['iPhone 14'], deviceScaleFactor: 1 });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/cirkular-product/styles/marketplace.css') {
        return route.fulfill({ contentType: 'text/css', body: `
          .product-photo { position: relative; margin: 0; width: 100%; height: 180px; }
          .product-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
          .result-photo { display: block; width: 100%; height: 96px; object-fit: cover; }
          .photo-expand { position: absolute; right: 10px; bottom: 10px; display: grid; width: 44px; height: 44px; place-items: center; }
          .result-thumbs:not([hidden]) { display: flex; gap: 7px; }
          .result-thumbs button { flex: 0 0 44px; height: 44px; padding: 0; }
          .result-thumbs img { width: 100%; height: 100%; object-fit: cover; }
        ` });
      }
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/tv/' || url.pathname === '/radio/') {
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html><style>html { background: #050604 }</style><title>Media pane</title>' });
      }
      if (url.pathname === '/api/source') {
        const listings = ['Kapital Denim Jeans Indigo', 'Kapital Straight Denim Jeans'].map((title, index) => ({
          id: `ebay-v1|92018260442${index}|0`,
          title, price: 150 + index, brand: 'Kapital', marketplace: 'eBay', shipsFrom: 'JP', shipsTo: 'US',
          image: `${origin}/fixture-photo.svg?photo=${index}`,
          images: [`${origin}/fixture-photo.svg?photo=${index}-alternate`],
          url: `https://www.ebay.com/itm/92018260442${index}`,
        }));
        return route.fulfill({ json: { listings } });
      }
      if (url.pathname === '/fixture-photo.svg') {
        return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="gold"/></svg>' });
      }
      const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      try {
        await route.fulfill({ path: resolve(root, '.' + path) });
      } catch {
        await route.fulfill({ status: 404 });
      }
    });
    await page.addInitScript(() => {
      if (window.top !== window) return;
      Object.defineProperty(navigator, 'standalone', { value: true });
      window.setTestViewportGap = gap => {
        Object.defineProperty(visualViewport, 'height', { value: innerHeight - gap, configurable: true });
        visualViewport.dispatchEvent(new Event('resize'));
      };
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.setProperty('--sim-safe-top', '47px');
        document.documentElement.style.setProperty('--sim-safe-bottom', '34px');
        window.setTestViewportGap(0);
      });
    });

    const setGap = gap => page.evaluate(gap => window.setTestViewportGap(gap), gap);
    const backdrops = () => page.evaluate(() => [document.documentElement, document.body]
      .map(element => getComputedStyle(element).backgroundColor));
    const selectTab = async tab => {
      await page.locator('#btn-' + tab).click();
      await page.waitForFunction(() => !document.querySelector('.track').getAnimations().length);
    };
    const visiblePaneLeft = name => page.locator('#frame-' + name).evaluate(
      frame => Math.round(frame.getBoundingClientRect().left - frame.closest('.deck').getBoundingClientRect().left),
    );
    const bottomPixel = async () => {
      const screenshot = await page.screenshot();
      return page.evaluate(async png => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + png;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d');
        context.drawImage(image, Math.floor(image.width / 2), image.height - 1, 1, 1, 0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data);
      }, screenshot.toString('base64'));
    };

    // Exercise the saved homepage with only the iOS standalone flag, without rewriting CSS.
    await page.goto(origin + '/', { waitUntil: 'commit' });
    await page.waitForURL(origin + '/app/', { waitUntil: 'domcontentloaded' });
    const manifestURL = await page.locator('link[rel="manifest"]').evaluate(link => link.href);
    const install = await page.evaluate(async () => {
      const home = new DOMParser().parseFromString(await (await fetch('/')).text(), 'text/html');
      const link = home.querySelector('link[rel="manifest"]');
      const url = new URL(link.getAttribute('href'), location.origin);
      const manifest = await (await fetch(url)).json();
      return [url.href, manifest.display, manifest.start_url, getComputedStyle(document.querySelector('.caption')).display];
    });
    assert.deepEqual(install, [manifestURL, 'standalone', '/app/', 'none']);
    await page.waitForFunction(() => !window.__ckAppIntroActive);
    assert.deepEqual(await page.locator('.mode-btn').evaluateAll(buttons => buttons.map(button => button.id)),
      ['btn-tv', 'btn-archive', 'btn-radio', 'btn-shop', 'btn-wire', 'btn-now']);
    await selectTab('shop');
    assert.equal(await visiblePaneLeft('shop'), 0, 'The fourth tab displays Marketplace');
    const input = page.frameLocator('#frame-shop').locator('#sourcing-input');
    await input.waitFor();
    assert.deepEqual(await bottomPixel(), lime, 'Full-height Marketplace reaches the bottom pixel');
    await setGap(34);
    const gap = await page.locator('#frame-shop').evaluate(frame => innerHeight - frame.getBoundingClientRect().bottom);
    assert.equal(gap, 0, 'The moving Marketplace frame must reach the layout edge even when the visual viewport is shorter');
    assert.deepEqual(await bottomPixel(), lime, 'Marketplace must fill the 34px iOS viewport gap with lime');
    assert.deepEqual(await backdrops(), ['rgb(172, 255, 7)', 'rgb(172, 255, 7)'],
      'The root and body both supply Marketplace lime to the installed app');

    await input.focus();
    await setGap(34);
    await setGap(320);
    await input.blur();
    await setGap(34);
    assert.deepEqual(await bottomPixel(), lime, 'The bottom edge stays lime after dismissing the keyboard');
    await selectTab('radio');
    assert.equal(await visiblePaneLeft('radio'), 0, 'The third tab displays Radio');
    assert.deepEqual(await bottomPixel(), [5, 6, 4, 255], 'Radio keeps its own background');
    assert.deepEqual(await backdrops(), ['rgb(5, 6, 4)', 'rgb(5, 6, 4)']);
    await page.locator('#btn-shop').evaluate(button => button.click());
    await page.evaluate(async () => {
      const slide = document.querySelector('.track').getAnimations()[0];
      await slide.ready;
      slide.pause();
      slide.currentTime = 50;
    });
    const edgeOwners = await page.evaluate(() => {
      const shopLeft = document.querySelector('#frame-shop').getBoundingClientRect().left;
      return [shopLeft / 2, (shopLeft + innerWidth) / 2].map(x => document.elementFromPoint(x, innerHeight - 2)?.id);
    });
    assert.deepEqual(edgeOwners, ['frame-radio', 'frame-shop'], 'Both moving panes own their side of the bottom edge');
    await page.evaluate(() => document.querySelector('.track').getAnimations()[0].finish());
    assert.deepEqual(await bottomPixel(), lime, 'Returning to Marketplace restores the lime bottom edge');
    await page.evaluate(() => Object.defineProperty(screen, 'height', {value: innerHeight + 47, configurable: true}));
    await setGap(0);
    const measurePhone = () => page.evaluate(() => {
      const frame = document.querySelector('#frame-shop');
      const root = frame.contentDocument.documentElement;
      const deck = frame.closest('.deck').getBoundingClientRect();
      return {
        deck: Math.round(deck.height),
        viewport: innerHeight,
        frameBottom: Math.round(frame.getBoundingClientRect().bottom),
        outside: root.hasAttribute('data-app-bottom-outside'),
        bottomInset: root.style.getPropertyValue('--app-safe-bottom'),
        background: getComputedStyle(frame).backgroundColor,
      };
    });
    const phoneEdge = await measurePhone();
    assert.equal(phoneEdge.frameBottom, phoneEdge.viewport, 'Marketplace content stays inside the drawable phone viewport');
    assert.equal(phoneEdge.outside, true, 'The fixture models a native band beneath that viewport');
    assert.equal(phoneEdge.bottomInset, '0px', 'The native band does not add a second inset to the page');
    assert.equal(phoneEdge.background, 'rgb(172, 255, 7)', 'An unloaded Marketplace pane has the same lime backing as its page');
    for (const tab of ['wire', 'archive', 'now']) {
      await selectTab(tab);
      assert.equal(await visiblePaneLeft(tab), 0, `The ${tab} tab opens its matching pane`);
    }
    for (const from of ['tv', 'radio']) {
      await selectTab(from);
      assert.equal(await visiblePaneLeft(from), 0);
      const outgoing = await measurePhone();
      await page.locator('#btn-shop').evaluate(button => button.click());
      const incoming = await measurePhone();
      assert.equal(incoming.deck, outgoing.deck, `${from} to Marketplace keeps the deck height when the slide starts`);
      assert.equal(incoming.frameBottom, outgoing.frameBottom, `${from} to Marketplace keeps the same pane bottom`);
      await page.waitForFunction(() => !document.querySelector('.track').getAnimations().length);
      assert.equal(await visiblePaneLeft('shop'), 0);
    }
    assert.deepEqual(await bottomPixel(), lime);
    console.log('Marketplace bottom edge passed at full height, below the visual viewport, after keyboard dismissal, and during TV and Radio slides. The fourth tab opens Marketplace.');

    await selectTab('tv');
    const slidePanes = await page.evaluate(async () => {
      document.querySelector('#btn-shop').click();
      const slide = document.querySelector('.track').getAnimations()[0];
      await slide.ready;
      slide.pause();
      const panes = [];
      for (const progress of [.1, .2, .4]) {
        slide.currentTime = slide.effect.getTiming().duration * progress;
        panes.push(document.elementFromPoint(innerWidth / 2, innerHeight - 3).id);
      }
      slide.finish();
      return panes;
    });
    assert.ok(slidePanes.every(id => id === 'frame-tv' || id === 'frame-shop'), `Unexpected intermediate pane: ${slidePanes}`);
    console.log('TV to Marketplace renders only the outgoing and destination panes.');

    const shop = page.frameLocator('#frame-shop');
    await input.fill('Kapital denim');
    await input.press('Enter');
    await shop.getByRole('link', { name: /View listing/ }).first().click();
    const back = shop.getByRole('link', { name: 'Back to results', exact: true });
    await back.waitFor();
    assert.equal(await shop.getByRole('search').isVisible(), false, 'The listing header contains the back arrow');
    const expand = shop.getByRole('button', { name: 'Expand listing photo' });
    const hero = shop.locator('.product-photo img');
    for (const [fill, ink] of [['#ffd852', 'black'], ['#14283d', 'white']]) {
      await hero.evaluate(async (image, color) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${color}"/></svg>`;
        image.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
        await image.decode();
      }, fill);
      await shop.locator(`.photo-open[data-photo-ink="${ink}"]`).waitFor();
      const stroke = await expand.locator('path').evaluate(path => getComputedStyle(path).stroke);
      assert.equal(stroke, ink === 'black' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)');
    }
    console.log('All four photo arrows share the same black or white stroke.');
    const listingThumbnails = shop.locator('.product-detail .result-thumbs button');
    await listingThumbnails.nth(1).click();
    const originalPhoto = await hero.getAttribute('src');
    await hero.tap();
    const photo = shop.getByRole('dialog', { name: 'Full listing photo' });
    await photo.waitFor();
    const fullscreenImage = photo.locator(':scope > img');
    assert.equal(await fullscreenImage.getAttribute('src'), originalPhoto);
    await photo.getByRole('button', { name: 'Photo 1', exact: true }).tap();
    assert.notEqual(await fullscreenImage.getAttribute('src'), originalPhoto);
    assert.equal(await hero.getAttribute('src'), originalPhoto, 'Fullscreen leaves the listing photo unchanged');
    assert.equal(await listingThumbnails.nth(1).getAttribute('aria-pressed'), 'true');
    const edge = await photo.evaluate(dialog => {
      const child = getComputedStyle(dialog, '::backdrop');
      return {
        blur: getComputedStyle(dialog.closest('main')).filter,
        gradient: child.backgroundImage,
        shellColor: getComputedStyle(parent.document.body).backgroundColor,
      };
    });
    assert.equal(edge.blur, 'blur(20px)');
    assert.notEqual(edge.shellColor, 'rgb(5, 6, 4)');
    assert.notEqual(edge.shellColor, 'rgb(172, 255, 7)');
    assert.ok(edge.gradient.includes(edge.shellColor), 'Native area and drawable photo edge blend to the same color');
    await setGap(34);
    assert.equal((await measurePhone()).frameBottom, phoneEdge.viewport, 'Photo blur covers the drawable area below the visual viewport');
    await photo.getByRole('button', { name: 'Close full photo' }).click();
    await page.locator('.widget-shell.is-shop-photo-fs').waitFor({ state: 'hidden' });
    assert.deepEqual(await bottomPixel(), lime, 'Closing the photo restores the Marketplace edge');
    await expand.click();
    await photo.waitFor();
    assert.equal(await fullscreenImage.getAttribute('src'), originalPhoto);
    await photo.getByRole('button', { name: 'Close full photo' }).click();
    console.log('Tapping the listing photo opens fullscreen. Fullscreen thumbnails leave the listing photo and selection intact.');
    await back.click();
    await shop.getByRole('search').waitFor();
    await shop.getByRole('link', { name: /View listing/ }).first().waitFor();
    console.log('Listing back arrow, fullscreen blur at the viewport edge, native edge blend, and return to search passed.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
