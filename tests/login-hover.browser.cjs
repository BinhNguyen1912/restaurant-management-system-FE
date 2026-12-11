const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'D:/res-mana-system/.ux-probe/node_modules/playwright-core',
);
const base = process.env.TEST_BASE_URL || 'http://localhost:3000';

for (const phase of ['paused', 'spinning']) {
  test(
    `login hover holds the selected icon in place while ${phase}`,
    { timeout: 30000 },
    async () => {
      const browser = await chromium.launch({
        executablePath:
          process.env.CHROME_PATH ||
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
        headless: true,
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        });
        await page.goto(base + '/auth/login');
        await page.waitForFunction(() => {
          const form = document.querySelector('form');
          return (
            form &&
            Object.keys(form).some(
              (key) =>
                key.startsWith('__reactProps$') &&
                typeof form[key]?.onSubmit === 'function',
            )
          );
        });
        const ring = page.locator('[data-testid="login-ring"]');
        await page.waitForFunction(
          () =>
            document.querySelector('[data-testid="login-ring"]')?.dataset
              .spinning === 'false',
        );
        if (phase === 'spinning') {
          await page.waitForFunction(
            () =>
              document.querySelector('[data-testid="login-ring"]')?.dataset
                .spinning === 'true',
          );
          await page.waitForTimeout(150);
        }
        const node = page.locator('[data-module-key]').nth(2);
        const key = await node.getAttribute('data-module-key');
        const box = await node.locator('[data-module-box]').boundingBox();
        const pointer = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        await page.mouse.move(pointer.x, pointer.y);
        for (let i = 0; i < 12; i++) {
          await page.waitForTimeout(100);
          const state = await page.evaluate(({ x, y }) => {
            const active = document.querySelector(
              '[data-module-key]:has([data-active="true"])',
            );
            const hit = document
              .elementFromPoint(x, y)
              ?.closest('[data-module-key]');
            const note = document.querySelector(
              '[data-testid="login-workflow-banner"]',
            );
            return {
              active: active?.getAttribute('data-module-key'),
              hit: hit?.getAttribute('data-module-key'),
              label: active?.getAttribute('aria-label')?.split('.')[0],
              note: note?.textContent,
            };
          }, pointer);
          assert.equal(
            state.active,
            key,
            'stationary pointer must keep the same icon active',
          );
          assert.equal(
            state.hit,
            key,
            'selected icon must stay under the pointer',
          );
          assert.ok(
            state.note?.startsWith(state.label),
            'banner describes the selected icon',
          );
        }
        const held = await ring.evaluate(
          (el) => getComputedStyle(el).transform,
        );
        await page.mouse.move(1400, 850);
        await page.waitForTimeout(250);
        assert.equal(
          await ring.evaluate((el) => getComputedStyle(el).transform),
          held,
          'leaving must not snap the ring to its old target',
        );
        await page.waitForFunction(
          () =>
            document.querySelector('[data-testid="login-ring"]')?.dataset
              .spinning === 'true',
        );
        await page.waitForTimeout(300);
        assert.notEqual(
          await ring.evaluate((el) => getComputedStyle(el).transform),
          held,
          'rotation resumes after leaving',
        );
        await node.focus();
        await page.waitForTimeout(100);
        assert.equal(
          await node.locator('[data-active="true"]').count(),
          1,
          'keyboard focus also selects the icon',
        );
      } finally {
        await browser.close();
      }
    },
  );
}
