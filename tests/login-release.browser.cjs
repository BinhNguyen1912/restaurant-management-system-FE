// No new test dependency: use the workspace's installed Playwright/Chrome and backend Socket.IO.
// FE dev server must already be running. Override paths/URL with the environment variables below.
// PLAYWRIGHT_MODULE=../../.ux-probe/node_modules/playwright-core node --test tests/login-release.browser.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright-core',
);
const { Server } = require(
  process.env.SOCKET_IO_MODULE ||
    '../../restaurant-management-system/node_modules/socket.io',
);
const base = process.env.TEST_BASE_URL || 'http://localhost:3100';
const chrome =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const token = () => {
  const b64 = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId: 7, roleName: 'GUEST', exp: Math.floor(Date.now() / 1000) + 3600 })}.test`;
};
async function browserPage(run) {
  const browser = await chromium.launch({
    executablePath: chrome,
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    try {
      await run(page);
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    }
  } finally {
    await browser.close();
  }
}
async function hydrated(page, url) {
  await page.goto(base + url, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForFunction(
    () => {
      const form = document.querySelector('form');
      return (
        form &&
        Object.keys(form).some(
          (key) =>
            key.startsWith('__reactProps$') &&
            typeof form[key]?.onSubmit === 'function',
        )
      );
    },
    null,
    { timeout: 60000 },
  );
}

test(
  'fresh guest login connects to realtime with the returned access token without reloading',
  { timeout: 180000 },
  async () => {
    const io = new Server({ cors: { origin: true } });
    io.listen(0);
    const port = io.httpServer.address().port;
    const accessToken = token();
    let handshake;
    io.on('connection', (socket) => {
      handshake = socket.handshake.auth;
    });
    try {
      await browserPage(async (page) => {
        await page.route('**/socket.io/**', async (route) => {
          const url = new URL(route.request().url());
          const response = await route.fetch({
            url: `http://localhost:${port}${url.pathname}${url.search}`,
            timeout: 20000,
          });
          await route.fulfill({ response });
        });
        await page.route('**/api/guest/auth/login', (route) =>
          route.fulfill({
            json: {
              guest: {
                id: 7,
                name: 'Regression Guest',
                role: 'GUEST',
                tableNodeId: 3,
              },
              accessToken,
              refreshToken: accessToken,
            },
          }),
        );
        // Keep this mounted provider alive while observing the socket; no backend data is changed.
        await page.route('**/guest/menu**', () => {});
        await hydrated(page, '/tables/3?token=table-test-token');
        const connected = page.waitForEvent('console', {
          predicate: (message) =>
            message.text().includes('Socket connected successfully with ID:'),
          timeout: 10000,
        });
        // Observe the promise immediately so a failed regression cannot cause an unhandled rejection.
        const connectionResult = connected.then(
          () => true,
          () => false,
        );
        await page.locator('input[name="name"]').fill('Regression Guest');
        await page.locator('button[type="submit"]').click();
        assert.equal(
          await connectionResult,
          true,
          'fresh socket must connect before any page reload',
        );
        assert.deepEqual(handshake, { authorization: `Bearer ${accessToken}` });
      });
    } finally {
      await new Promise((resolve) => io.close(resolve));
    }
  },
);

for (const roleName of ['ADMIN', 'STAFF']) {
  test(
    `fresh ${roleName} login connects with its authenticated token before navigation/reload`,
    { timeout: 30000 },
    async () => {
      const io = new Server({ cors: { origin: true } });
      io.listen(0);
      const port = io.httpServer.address().port;
      const b64 = (value) =>
        Buffer.from(JSON.stringify(value)).toString('base64url');
      const accessToken = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId: 11, roleName, exp: Math.floor(Date.now() / 1000) + 3600 })}.test`;
      let handshake;
      io.on('connection', (socket) => {
        handshake = socket.handshake.auth;
      });
      try {
        await browserPage(async (page) => {
          await page.route('**/socket.io/**', async (route) => {
            const url = new URL(route.request().url());
            const response = await route.fetch({
              url: `http://localhost:${port}${url.pathname}${url.search}`,
              timeout: 10000,
            });
            await route.fulfill({ response });
          });
          await page.route('**/api/auth/login', (route) =>
            route.fulfill({
              json: {
                user: { id: 11, name: 'Regression operator', roleName },
                accessToken,
                refreshToken: accessToken,
              },
            }),
          );
          // Keep the same mounted AppProvider alive; a navigation reload must not be what starts it.
          await page.route('**/manage/**', () => {});
          await hydrated(page, '/auth/login');
          const connected = page
            .waitForEvent('console', {
              predicate: (message) =>
                message
                  .text()
                  .includes('Socket connected successfully with ID:'),
              timeout: 4000,
            })
            .then(
              () => true,
              () => false,
            );
          await page
            .locator('input[name="email"]')
            .fill('operator@example.com');
          await page.locator('input[name="password"]').fill('sample-password');
          await page.locator('button[type="submit"]').click();
          assert.equal(
            await connected,
            true,
            'socket must start immediately on fresh login',
          );
          assert.deepEqual(handshake, {
            authorization: `Bearer ${accessToken}`,
          });
        });
      } finally {
        await new Promise((resolve) => io.close(resolve));
      }
    },
  );
}

/*
 * Không còn cảnh WebGL ở trang đăng nhập.
 *
 * Hệ sinh thái mới là SVG thuần (isometric), nên câu hỏi "máy không có WebGL2 thì sao" không còn tồn
 * tại — nhưng điều quan trọng mà test cũ bảo vệ thì vẫn phải giữ: minh hoạ không được làm hỏng form.
 * Test dưới kiểm đúng điều đó: chặn tạo canvas/WebGL, xác nhận trang vẫn dựng, minh hoạ vẫn có, và
 * form vẫn gửi được.
 */
test(
  'login is fully usable with WebGL blocked entirely',
  { timeout: 180000 },
  async () => {
    await browserPage(async (page) => {
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
      await hydrated(page, '/auth/login');

      assert.ok(
        (await page.locator('[role="img"]').count()) >= 8,
        'hệ sinh thái phải hiện dù WebGL bị chặn hoàn toàn',
      );
      assert.equal(
        await page.locator('canvas').count(),
        0,
        'trang đăng nhập không được phụ thuộc canvas',
      );

      await page
        .locator('input[name="email"]')
        .fill('still-usable@example.com');
      await page.locator('input[name="password"]').fill('usable-password');
      await page
        .getByRole('button', { name: 'Hiện mật khẩu', exact: true })
        .click();
      assert.equal(
        await page.locator('input[name="password"]').getAttribute('type'),
        'text',
      );

      let submitted = false;
      await page.route('**/api/auth/login', (route) => {
        submitted = true;
        return route.fulfill({
          status: 400,
          json: { message: 'Regression mock: login reached' },
        });
      });
      const response = page.waitForResponse('**/api/auth/login');
      await page.locator('button[type="submit"]').click();
      await response;
      assert.equal(
        submitted,
        true,
        'form vẫn phải gửi được khi không có WebGL',
      );
    });
  },
);

test(
  'login input labels focus their inputs and validation messages remain associated',
  { timeout: 180000 },
  async () => {
    await browserPage(async (page) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await hydrated(page, '/auth/login');
      for (const [name, label] of [
        ['email', 'Tên đăng nhập'],
        ['password', 'Mật khẩu'],
      ]) {
        const input = page.locator(`input[name="${name}"]`);
        const id = await input.getAttribute('id');
        assert.ok(id, `${name} must receive FormControl's id`);
        const formLabel = page.locator('label').filter({ hasText: label });
        assert.equal(await formLabel.getAttribute('for'), id);
        await formLabel.click();
        assert.equal(
          await input.evaluate((element) => element === document.activeElement),
          true,
        );
      }
      await page.locator('button[type="submit"]').click();
      await page.locator('[id$="-form-item-message"]').first().waitFor();
      for (const name of ['email', 'password']) {
        const input = page.locator(`input[name="${name}"]`);
        assert.equal(await input.getAttribute('aria-invalid'), 'true');
        const described = await input.getAttribute('aria-describedby');
        const message = await input.evaluate(
          (element) =>
            element
              .getAttribute('aria-describedby')
              ?.split(' ')
              .map((id) => document.getElementById(id))
              .find((node) => node?.id.endsWith('-form-item-message'))
              ?.textContent,
        );
        assert.ok(
          described && message?.trim(),
          `${name} must be associated with its displayed validation error`,
        );
      }
      await page
        .getByRole('button', { name: 'Hiện mật khẩu', exact: true })
        .click();
      assert.equal(
        await page
          .locator('input[name="password"]')
          .getAttribute('aria-invalid'),
        'true',
      );
      assert.equal(
        await page.locator('input[name="password"]').getAttribute('type'),
        'text',
      );
    });
  },
);
