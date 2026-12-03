// Production browser seam. No new dependency; run alongside login-release.browser.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const base = process.env.TEST_BASE_URL || 'http://localhost:3217';
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
async function hydrate(page) {
  await page.waitForFunction(() => {
    const form = document.querySelector('form');
    return form && Object.keys(form).some((key) => key.startsWith('__reactProps$') && typeof form[key]?.onSubmit === 'function');
  });
}
async function withPage(run) {
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    try { await run(page); } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); }
  } finally { await browser.close(); }
}
/*
 * Hệ sinh thái mới là SVG thuần: không chunk WebGL, không canvas, không "vẽ dần bằng stroke-dashoffset
 * trên mọi đường". Ba test cũ kiểm đúng những thứ đó nên phải thay. Điều còn phải bảo vệ là:
 *  - minh hoạ hiện NGAY (không phụ thuộc tải chunk nặng, không phụ thuộc WebGL);
 *  - chuyển động có ý nghĩa và CHỈ chạy một luồng tại một thời điểm;
 *  - giảm chuyển động thì mọi animation tắt, nhưng hình vẫn còn.
 */
for (const mode of ['immediately', 'no WebGL', 'reduced motion']) {
  test(`login ecosystem renders with ${mode}`, { timeout: 30000 }, async () => withPage(async (page) => {
    if (mode === 'no WebGL') await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    if (mode === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });

    const artwork = page.locator('[data-testid="login-ecosystem"]');
    await artwork.waitFor({ state: 'visible', timeout: 3000 });
    const svgs = await artwork.locator('svg[role="img"]').count();
    assert.ok(svgs >= 9, `9 hình (1 nhà hàng + 8 nghiệp vụ), thấy ${svgs}`);

    // Không phụ thuộc canvas/WebGL ở bất kỳ chế độ nào.
    assert.equal(await page.locator('canvas').count(), 0, 'trang đăng nhập không dùng canvas');

    if (mode === 'reduced motion') {
      const anim = await page.locator('.eco-float').first().evaluate((el) => getComputedStyle(el).animationName);
      assert.equal(anim, 'none', 'giảm chuyển động phải tắt floating animation');
    } else {
      // Có ít nhất một module đang nổi (animation thật, không phải transform tĩnh).
      const anim = await page.locator('.eco-float').first().evaluate((el) => getComputedStyle(el).animationName);
      assert.equal(anim, 'eco-float', 'module phải có floating animation');
      // Workflow: sau khi entrance xong, có ĐÚNG MỘT module được nhấn tại một thời điểm.
      await page.waitForTimeout(2200);
      const active = await page.locator('.eco-module[data-active="true"]').count();
      assert.ok(active <= 1, `chỉ một luồng chạy tại một thời điểm, đang có ${active}`);
    }

    await page.screenshot({ path: path.join(os.tmpdir(), `login-eco-${mode.replaceAll(' ', '-')}.png`) });
  }));
}

for (const theme of ['light', 'dark']) {
  test(`login fields keep white paint and app typography in ${theme}, including browser autofill`, async () => withPage(async (page) => {
    await page.addInitScript((theme) => localStorage.setItem('theme', theme), theme);
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
    await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
    await hydrate(page);
    await page.evaluate(() => document.fonts.ready);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    for (const name of ['email', 'password']) {
      const input = page.locator(`input[name="${name}"]`);
      const paint = () => input.evaluate((el) => {
        const css = getComputedStyle(el);
        return { bg: css.backgroundColor, shadow: css.boxShadow, color: css.webkitTextFillColor, autofill: el.matches(':autofill') };
      });
      assert.equal((await paint()).bg, 'rgb(255, 255, 255)', `${name}: empty white`);
      await input.fill(name === 'email' ? 'visitor@example.com' : 'sample-password');
      assert.equal((await paint()).bg, 'rgb(255, 255, 255)', `${name}: typed and focused white`);
      // Focus ring transition is 200ms; await it rather than sampling an in-between frame.
      await input.evaluate((el) => new Promise((resolve) => {
        const shell = el.parentElement;
        const done = () => resolve();
        shell.addEventListener('transitionend', done, { once: true });
        setTimeout(done, 400);
      }));
      const shell = await input.evaluate((el) => getComputedStyle(el.parentElement).boxShadow);
      assert.match(shell, /4px/, 'retain the visible shell focus indicator');
      await input.blur();
      assert.equal((await paint()).bg, 'rgb(255, 255, 255)', `${name}: blurred white`);
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `input[name="${name}"]` });
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['autofill'] });
      for (const focused of [false, true]) {
        if (focused) await input.focus();
        const filled = await paint();
        assert.equal(filled.autofill, true, 'exercise Chromium native autofill pseudo-state');
        assert.match(filled.shadow, /rgb\(255, 255, 255\).*1000px.*inset/, `${name}: white inset must cover UA autofill paint`);
        assert.equal(filled.color, 'rgb(25, 59, 43)', 'autofill text remains readable');
      }
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
    }
    const fonts = await page.evaluate(() => {
      const family = (el) => getComputedStyle(el).fontFamily.replaceAll('"', '').replaceAll("'", '');
      return { body: family(document.body), login: [...document.querySelectorAll('h1,h2,label,input,button')].map(family) };
    });
    assert.match(fonts.body, /Be_Vietnam_Pro/);
    assert.ok(fonts.login.every((font) => font === fonts.body), JSON.stringify(fonts));
    await page.screenshot({ path: path.join(os.tmpdir(), `login-after-form-${theme}.png`) });
  }));
}

test('login removes personal branding, shows explicit public demo credentials, and preserves responsive columns/icons', async () => withPage(async (page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base + '/auth/login', { waitUntil: 'domcontentloaded' });
  await hydrate(page);
  const visibleText = await page.locator('body').innerText();
  for (const wording of ['Mr. Bình Nguyễn', 'RESTAURANT OS', 'VẬN HÀNH KẾT NỐI']) assert.ok(!visibleText.includes(wording), wording);
  assert.match(visibleText, /Tài khoản demo/);
  assert.match(visibleText, /admin@order.com/);
  assert.match(visibleText, /123456/);
  assert.equal(await page.locator('input[name="email"]').inputValue(), '', 'do not auto-fill/login demo');
  const sections = page.locator('form').locator('xpath=ancestor::section').locator('xpath=..').locator(':scope > section');
  const left = await sections.nth(0).boundingBox();
  const right = await sections.nth(1).boundingBox();
  assert.ok(left.x < right.x && Math.abs(left.y - right.y) < 1, 'desktop remains two columns');
  assert.ok((await page.locator('[role="img"]:visible').count()) >= 9, 'desktop: nhà hàng + 8 nghiệp vụ');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok((await page.locator('svg[role="img"]:visible').count()) >= 4, 'mobile: dải icon gọn thay cho cả hệ sinh thái');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal overflow');
  await page.screenshot({ path: path.join(os.tmpdir(), 'login-after-mobile.png'), fullPage: true });
}));
