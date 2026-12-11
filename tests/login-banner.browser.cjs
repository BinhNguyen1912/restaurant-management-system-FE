const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'D:/res-mana-system/.ux-probe/node_modules/playwright-core',
);
const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
const chrome =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

async function open(options) {
  const browser = await chromium.launch({
    executablePath: chrome,
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  if (options?.reducedMotion)
    await page.emulateMedia({ reducedMotion: 'reduce' });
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
  return { browser, page };
}

// Mỗi nghiệp vụ tới lượt phải có banner mô tả RIÊNG của nó: nhãn khớp icon đang sáng và phần mô tả
// không rỗng. Trước đây banner do `activeModule` + nhánh loại trừ reduced-motion quyết định, nên máy
// bật "giảm chuyển động" không thấy chú thích nào.
for (const mode of ['normal', 'reduced motion']) {
  test(
    `login shows a feature banner for every module in turn (${mode})`,
    { timeout: 120000 },
    async () => {
      const { browser, page } = await open({
        reducedMotion: mode === 'reduced motion',
      });
      try {
        const seen = new Map();
        for (let i = 0; i < 160 && seen.size < 8; i += 1) {
          const snapshot = await page.evaluate(() => {
            const inner = document.querySelector(
              '[data-testid="login-ring"] [data-active="true"]',
            );
            const active = inner?.closest('[data-module-key]');
            const banner = document.querySelector(
              '[data-testid="login-workflow-banner"]',
            );
            const frame = document
              .querySelector('[data-testid="login-ecosystem"]')
              ?.getBoundingClientRect();
            if (!active || !banner || !frame) return null;
            const key = active.getAttribute('data-module-key');
            // Nhãn của icon nằm trong `.eco-label`, không nằm trong `aria-label` (aria-label gộp cả mô tả).
            const label =
              active.querySelector('.eco-label')?.textContent?.trim() ?? '';
            const box = banner.getBoundingClientRect();
            return {
              key,
              label,
              text: (banner.textContent ?? '').trim(),
              inside:
                box.width > 40 &&
                box.x >= frame.x - 1 &&
                box.x + box.width <= frame.x + frame.width + 1 &&
                box.y >= frame.y - 1 &&
                box.y + box.height <= frame.y + frame.height + 1,
            };
          });
          if (snapshot) {
            assert.equal(
              snapshot.inside,
              true,
              `${snapshot.key}: banner phải hiện và nằm trong khung sơ đồ`,
            );
            seen.set(snapshot.key, snapshot);
          }
          await page.waitForTimeout(250);
        }
        assert.equal(
          seen.size,
          8,
          `phải thấy đủ 8 nghiệp vụ có banner, mới thấy ${[...seen.keys()].join(', ')}`,
        );
        for (const [key, snap] of seen) {
          assert.ok(
            snap.text.startsWith(snap.label),
            `${key}: banner phải mở đầu bằng nhãn nghiệp vụ, đang "${snap.text}"`,
          );
          const description = snap.text.slice(snap.label.length).trim();
          assert.ok(
            description.length >= 20,
            `${key}: banner phải có mô tả tính năng, đang "${description}"`,
          );
        }
      } finally {
        await browser.close();
      }
    },
  );
}
