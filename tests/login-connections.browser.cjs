const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'D:/res-mana-system/.ux-probe/node_modules/playwright-core',
);
const base = process.env.TEST_BASE_URL || 'http://localhost:3000';

// Nhánh nối và hạt sáng phải xuất phát đúng chỗ icon đang đứng, kể cả khi vành đang quay
// hoặc đang bị hover giữ lại. Trước đây nhánh vẽ theo toạ độ tĩnh nên lệch khỏi icon cả trăm px.
for (const phase of ['dwelling', 'spinning']) {
  test(
    `login connection spokes stay anchored to their icon while ${phase}`,
    { timeout: 40000 },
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
        const read = (key) =>
          page.evaluate((key) => {
            const hub = document
              .querySelector('[data-testid="login-hub"]')
              .getBoundingClientRect();
            const cx = hub.left + hub.width / 2;
            const cy = hub.top + hub.height / 2;
            const iconEl = document.querySelector(
              `[data-module-key="${key}"] [data-module-box]`,
            );
            const icon = iconEl.getBoundingClientRect();
            const ix = icon.left + icon.width / 2;
            const iy = icon.top + icon.height / 2;
            const spoke = document.querySelector(`[data-spoke-key="${key}"]`);
            const point = spoke
              .getPointAtLength(0)
              .matrixTransform(spoke.getScreenCTM());
            return {
              angleGap: Math.abs(
                ((Math.atan2(iy - cy, ix - cx) -
                  Math.atan2(point.y - cy, point.x - cx)) *
                  180) /
                  Math.PI,
              ),
              distGap: Math.hypot(point.x - ix, point.y - iy),
              spinning: document.querySelector('[data-testid="login-ring"]')
                ?.dataset.spinning,
            };
          }, key);
        const wantSpinning = phase === 'spinning' ? 'true' : 'false';
        await page.waitForFunction(
          (want) =>
            document.querySelector('[data-testid="login-ring"]')?.dataset
              .spinning === want,
          wantSpinning,
        );
        let checked = 0;
        for (let i = 0; i < 8; i += 1) {
          const sample = await read('staff');
          if (sample.spinning !== wantSpinning) {
            await page.waitForTimeout(80);
            continue;
          }
          checked += 1;
          assert.ok(
            sample.angleGap < 1.5,
            `nhánh phải cùng góc với icon: lệch ${sample.angleGap.toFixed(2)}deg`,
          );
          assert.ok(
            sample.distGap < 6,
            `nhánh phải chạm đúng icon: lệch ${sample.distGap.toFixed(1)}px`,
          );
          await page.waitForTimeout(120);
        }
        assert.ok(
          checked >= 3,
          `phải đo được lúc vành ${phase === 'spinning' ? 'quay' : 'dừng'}, chỉ đo được ${checked} lần`,
        );
      } finally {
        await browser.close();
      }
    },
  );
}

test(
  'login connection spokes stay anchored under a hover freeze',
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
      const node = page.locator('[data-module-key]').nth(2);
      const key = await node.getAttribute('data-module-key');
      const box = await node.locator('[data-module-box]').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      for (let i = 0; i < 6; i += 1) {
        await page.waitForTimeout(100);
        const gap = await page.evaluate((key) => {
          const hub = document
            .querySelector('[data-testid="login-hub"]')
            .getBoundingClientRect();
          const icon = document
            .querySelector(`[data-module-key="${key}"] [data-module-box]`)
            .getBoundingClientRect();
          const spoke = document.querySelector(`[data-spoke-key="${key}"]`);
          const point = spoke
            .getPointAtLength(0)
            .matrixTransform(spoke.getScreenCTM());
          return Math.hypot(
            point.x - (icon.left + icon.width / 2),
            point.y - (icon.top + icon.height / 2),
          );
        }, key);
        assert.ok(
          gap < 6,
          `${key}: nhánh vẫn phải chạm icon khi hover, lệch ${gap.toFixed(1)}px`,
        );
      }
    } finally {
      await browser.close();
    }
  },
);
