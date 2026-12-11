// Màn khách sau khi đăng nhập bàn: card món gọn, không nhãn giả, thanh giỏ có safe-area.
//
// Cần server FE đang chạy (production build). Biến môi trường như tests/login-release.browser.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright-core',
);

const base = process.env.TEST_BASE_URL || 'http://localhost:3100';
const chrome =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

const DISH = {
  id: 1,
  name: 'Phở bò tái nạm',
  basePrice: 55000,
  virtualPrice: 65000,
  status: 'ACTIVE',
  images: [],
  categories: [{ id: 1, name: 'Món chính' }],
  skus: [
    { id: 11, value: 'Nhỏ', price: 55000, status: 'ACTIVE' },
    { id: 12, value: 'Lớn', price: 65000, status: 'ACTIVE' },
  ],
  variants: [
    { value: 'Cỡ', valueOption: [{ value: 'Nhỏ' }, { value: 'Lớn' }] },
  ],
};

/** BE thật từ chối token giả; test này kiểm giao diện nên chặn toàn bộ API nền. */
async function stubApi(page) {
  await page.route('http://localhost:4000/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/product')
      return route.fulfill({ json: { message: 'Success', data: [DISH] } });
    if (path === '/category')
      return route.fulfill({
        json: { message: 'Success', data: [{ id: 1, name: 'Món chính' }] },
      });
    if (path === '/guest/tax-settings' || path === '/guest/tax') {
      return route.fulfill({
        json: {
          message: 'Success',
          data: { taxRate: 8, serviceChargeRate: 0, pricesIncludeTax: true },
        },
      });
    }
    if (
      [
        '/table-node',
        '/role',
        '/orders/lists',
        '/messages/received',
        '/messages/admin/unread',
      ].includes(path)
    ) {
      return route.fulfill({ json: { message: 'Success', data: [] } });
    }
    return route.fulfill({
      json: {
        message: 'Success',
        data: {
          id: 1,
          name: 'Guest',
          avatar: null,
          branch: { id: 2 },
          role: { name: 'GUEST', permissions: [] },
        },
      },
    });
  });
}

async function openMenu(page, viewport) {
  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({
    userId: 7,
    roleName: 'GUEST',
    exp: Math.floor(Date.now() / 1000) + 3600,
  })}.test`;
  await page.context().addCookies([
    { name: 'accessToken', value: token, url: base },
    { name: 'refreshToken', value: token, url: base },
  ]);
  await page.setViewportSize(viewport);
  await page.addInitScript(() => {
    localStorage.setItem(
      'guestInfo',
      JSON.stringify({
        guestId: 7,
        guestName: 'Khách Test',
        tableNodeId: 3,
        tableName: 'Bàn 3',
      }),
    );
  });
  await stubApi(page);
  await page.goto(`${base}/guest/menu`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
}

test(
  'màn khách 390px: card gọn, không nhãn giả, không tràn ngang, thanh giỏ không che card cuối',
  { timeout: 240000 },
  async () => {
    const browser = await chromium.launch({
      executablePath: chrome,
      headless: true,
    });
    try {
      const page = await (
        await browser.newContext({ viewport: { width: 390, height: 844 } })
      ).newPage();
      page.setDefaultTimeout(20000);
      await openMenu(page, { width: 390, height: 844 });

      await page.getByText('Phở bò tái nạm').first().waitFor();

      // Không nhãn "Đặc biệt" vô điều kiện, không số "đã đặt/thích" bịa.
      const body = await page.locator('body').innerText();
      assert.ok(
        !body.includes('Đặc biệt'),
        'không được còn nhãn "Đặc biệt" cho mọi món',
      );
      assert.ok(
        !/đã đặt/.test(body),
        'không được hiện số "đã đặt" sinh bằng Math.random',
      );
      assert.ok(
        !/thích/.test(body),
        'không được hiện số "thích" sinh bằng Math.random',
      );

      // Ảnh 4/3 (cao/thấp ≈ 0.75), không phải vuông.
      const ratio = await page.evaluate(() => {
        const img = document.querySelector('img[alt="Phở bò tái nạm"]');
        const box = img?.closest('div');
        if (!box) return null;
        const r = box.getBoundingClientRect();
        return { w: r.width, h: r.height };
      });
      assert.ok(ratio, 'phải tìm thấy khung ảnh của card');
      const aspect = ratio.h / ratio.w;
      assert.ok(
        aspect > 0.6 && aspect < 0.85,
        `ảnh phải là 4/3, đo được ${aspect.toFixed(2)}`,
      );

      // Không tràn ngang.
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      assert.ok(overflow <= 1, `không được tràn ngang, lệch ${overflow}px`);

      // Thanh giỏ: cố định đáy, có safe-area, và phần cuối trang phải chừa chỗ cho nó.
      const cart = page.getByRole('button', { name: /Giỏ hàng/i });
      await cart.waitFor();
      const cartBox = await cart.boundingBox();
      assert.ok(
        cartBox && cartBox.y + cartBox.height <= 844 + 1,
        'thanh giỏ phải nằm trong màn hình',
      );
      const cartPadding = await page.evaluate(() => {
        const bar = document.querySelector('.lg\\:hidden.fixed.bottom-0');
        if (!bar) return null;
        const cs = getComputedStyle(bar);
        return { bottom: cs.paddingBottom, position: cs.position };
      });
      assert.equal(cartPadding?.position, 'fixed');
      assert.match(
        cartPadding.bottom,
        /px/,
        'padding đáy phải tính theo safe-area',
      );

      // Nút "Thêm/Chọn" của card cuối không bị thanh giỏ che.
      const addButton = page
        .getByRole('button', { name: /Chọn & thêm|Thêm vào giỏ/ })
        .first();
      const btnBox = await addButton.boundingBox();
      assert.ok(
        btnBox && btnBox.y + btnBox.height <= cartBox.y + 1,
        'nút thêm của card cuối không bị thanh giỏ đè',
      );
    } finally {
      await browser.close();
    }
  },
);

test(
  'màn khách 1440px: vẫn có aside giỏ hàng bên phải',
  { timeout: 240000 },
  async () => {
    const browser = await chromium.launch({
      executablePath: chrome,
      headless: true,
    });
    try {
      const page = await (
        await browser.newContext({ viewport: { width: 1440, height: 1000 } })
      ).newPage();
      page.setDefaultTimeout(20000);
      await openMenu(page, { width: 1440, height: 1000 });
      await page.getByText('Phở bò tái nạm').first().waitFor();

      const aside = page.locator('aside').first();
      await aside.waitFor();
      assert.ok(
        (await aside.boundingBox()).width >= 300,
        'desktop phải có aside giỏ hàng',
      );
      // Thanh giỏ mobile phải ẩn trên desktop.
      const mobileBar = await page.evaluate(() => {
        const bar = document.querySelector('.lg\\:hidden.fixed.bottom-0');
        return bar ? getComputedStyle(bar).display : null;
      });
      assert.equal(mobileBar, 'none', 'thanh giỏ mobile phải ẩn ở desktop');
    } finally {
      await browser.close();
    }
  },
);
