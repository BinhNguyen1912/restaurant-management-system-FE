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

/*
 * Layout phải nhất quán ở MỌI bề ngang, không chỉ vài mốc đẹp.
 *
 * Lỗi đã gặp (chỉ thấy trên bản deploy ở cửa sổ hẹp): panel minh hoạ hiện từ `md` (768px) trong khi lưới
 * 2 cột chỉ bật từ `lg` (1024px). Trong khoảng 768–1023px sơ đồ 660px nằm chồng trong cột duy nhất,
 * đẩy form xuống y=684 và trang cao 1502px — phải cuộn, nhìn như "lệch tùm lum".
 *
 * Kiểm theo quy tắc, không theo ảnh chụp: một cột thì không được có 2 khối cạnh nhau; hai cột thì
 * form phải nằm bên phải sơ đồ; và trang đăng nhập không được cuộn dọc ở mọi kích thước.
 */
const VIEWPORTS = [
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 900, height: 800 },
  { width: 1023, height: 800 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1600, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];

for (const viewport of VIEWPORTS) {
  test(
    `login layout holds together at ${viewport.width}x${viewport.height}`,
    { timeout: 30000 },
    async () => {
      const browser = await chromium.launch({
        executablePath: chrome,
        headless: true,
      });
      try {
        const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(base + '/auth/login');
        await page.waitForFunction(
          () =>
            document.querySelector('[data-testid="login-form-shell"]') !== null,
        );
        await page.waitForTimeout(200);

        const m = await page.evaluate(() => {
          const box = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const rect = el.getBoundingClientRect();
            if (!rect.width && !rect.height) return null;
            return {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
              right: rect.right,
              bottom: rect.bottom,
            };
          };
          return {
            brand: box('[data-testid="login-brand-panel"]'),
            eco: box('[data-testid="login-ecosystem"]'),
            form: box('[data-testid="login-form-panel"]'),
            shell: box('[data-testid="login-form-shell"]'),
            email: box('input[name="email"]'),
            scrollH: document.documentElement.scrollHeight,
            scrollW: document.documentElement.scrollWidth,
            innerH: window.innerHeight,
            innerW: window.innerWidth,
          };
        });

        // Không bao giờ cuộn ngang, ở mọi bề ngang.
        assert.ok(
          m.scrollW <= m.innerW + 1,
          `tràn ngang: ${m.scrollW} > ${m.innerW}`,
        );

        const twoColumn = Boolean(
          m.brand && m.eco && m.form && m.form.x >= m.eco.right - 1,
        );
        if (twoColumn) {
          // Hai cột: sơ đồ bên trái, form bên phải, cùng hàng.
          assert.ok(m.form.x > m.eco.x, 'form phải nằm bên phải sơ đồ');
          assert.ok(
            Math.abs(m.form.y - m.eco.y) < m.eco.height,
            'form và sơ đồ phải cùng một hàng',
          );
          assert.ok(
            m.scrollH <= m.innerH + 2,
            `trang hai cột không được cuộn: ${m.scrollH} > ${m.innerH}`,
          );
          assert.ok(
            m.form.bottom <= m.innerH + 2,
            `form tràn đáy: ${Math.round(m.form.bottom)} > ${m.innerH}`,
          );
        } else {
          // Một cột / mobile: chỉ form, và trang phải vừa một màn hình.
          assert.ok(m.email, 'form đăng nhập phải hiện');
          assert.equal(
            m.brand,
            null,
            'một cột thì panel minh hoạ phải ẩn hẳn, không chiếm chỗ',
          );
          assert.ok(
            m.scrollH <= m.innerH + 2,
            `trang một cột không được cuộn: ${m.scrollH} > ${m.innerH}`,
          );
        }
      } finally {
        await browser.close();
      }
    },
  );
}
