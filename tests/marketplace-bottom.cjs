const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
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
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/app/') {
        const html = await readFile(resolve(root, 'app/index.html'), 'utf8');
        return route.fulfill({ contentType: 'text/html', body: html.replaceAll('@media (display-mode: standalone)', '@media all') });
      }
      if (url.pathname === '/tv/' || url.pathname === '/radio/') {
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Media pane</title>' });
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

    await page.goto(origin + '/app/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !window.__ckAppIntroActive);
    assert.deepEqual(await page.locator('.mode-btn').evaluateAll(buttons => buttons.map(button => button.id)),
      ['btn-tv', 'btn-shop', 'btn-radio', 'btn-archive', 'btn-wire', 'btn-now']);
    await selectTab('shop');
    assert.equal(await visiblePaneLeft('shop'), 0, 'The second tab displays Marketplace');
    const input = page.frameLocator('#frame-shop').locator('#sourcing-input');
    await input.waitFor();
    assert.deepEqual(await bottomPixel(), lime, 'Full-height Marketplace reaches the bottom pixel');
    await setGap(34);
    const gap = await page.locator('#frame-shop').evaluate(frame => innerHeight - frame.getBoundingClientRect().bottom);
    assert.equal(gap, 34, 'The test must expose the 34px below the Marketplace frame');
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
    await selectTab('shop');
    assert.deepEqual(await bottomPixel(), lime, 'Returning to Marketplace restores the lime bottom edge');
    await page.evaluate(() => Object.defineProperty(screen, 'height', {value: innerHeight + 47, configurable: true}));
    await setGap(0);
    const phoneEdge = await page.locator('#frame-shop').evaluate(frame => ({
      panelBottom: Math.round(frame.getBoundingClientRect().bottom),
      screenBottom: screen.height,
      bottomInset: frame.contentDocument.documentElement.style.getPropertyValue('--app-safe-bottom'),
    }));
    assert.equal(phoneEdge.panelBottom, phoneEdge.screenBottom, 'Marketplace uses the full phone height when iOS subtracts the top inset');
    assert.equal(phoneEdge.bottomInset, '34px', 'The Marketplace content clears the home indicator');
    await selectTab('radio');
    assert.equal(await page.locator('#frame-radio').evaluate(frame => Math.round(frame.getBoundingClientRect().bottom) - innerHeight), 0);
    console.log('Marketplace bottom edge passed at full height, with a 34px gap, after keyboard dismissal, and after returning from Radio. Tab order and the iPhone home indicator space passed.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
