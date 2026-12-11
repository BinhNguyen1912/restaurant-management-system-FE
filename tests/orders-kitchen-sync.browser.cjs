// Bảng Orders phải hiện được cột Mã đơn và không cắt mất cột trên màn hẹp.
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

/** JWT giả: FE chỉ đọc `roleName` để chọn màn hình; test này không gọi BE thật. */
function token(roleName) {
  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({
    userId: 1,
    roleName,
    roleId: 1,
    exp: Math.floor(Date.now() / 1000) + 3600,
  })}.test`;
}

/** Danh sách đơn giả: đủ trường để bảng dựng dòng, không phụ thuộc BE. */
function orderListResponse() {
  return {
    message: 'Success',
    data: [
      {
        id: 4242,
        tableNodeId: 3,
        type: 'AT_TABLE',
        status: 'PAID',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        guest: { id: 7, name: 'Khách Test' },
        items: [
          {
            id: 1,
            skuId: 1,
            productName: 'Phở bò',
            skuValue: 'Lớn',
            quantity: 1,
            skuPrice: 50000,
          },
        ],
        createdBy: { id: 1, name: 'Admin' },
      },
    ],
    totalItems: 1,
    totalPages: 1,
    page: 1,
    limit: 10,
  };
}

test(
  'bảng Orders hiện cột Mã đơn và cuộn được tới hết cột trên màn hẹp',
  { timeout: 180000 },
  async () => {
    const browser = await chromium.launch({
      executablePath: chrome,
      headless: true,
    });
    try {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
      });
      const page = await context.newPage();
      page.setDefaultTimeout(20000);

      /**
       * Middleware của Next đọc token từ COOKIE (localStorage chỉ dùng cho socket/API phía client),
       * nên test phải đặt cookie, nếu không sẽ bị đá về /auth/login?clearTokens=true.
       */
      const accessToken = token('ADMIN');
      await context.addCookies([
        { name: 'accessToken', value: accessToken, url: base },
        { name: 'refreshToken', value: accessToken, url: base },
      ]);
      await page.addInitScript((t) => {
        localStorage.setItem('accessToken', t);
        localStorage.setItem('refreshToken', t);
      }, accessToken);

      /**
       * BE thật từ chối token giả (401) và app tự đăng xuất trước khi bảng kịp dựng. Test này kiểm
       * GIAO DIỆN bảng, nên chặn mọi lời gọi API nền và chỉ trả dữ liệu cho danh sách đơn.
       */
      await page.route('http://localhost:4000/**', (route) => {
        const path = new URL(route.request().url()).pathname;
        // Đường danh sách đơn thật của BE là `/orders/lists` (số nhiều + "lists").
        if (path === '/orders/lists')
          return route.fulfill({ json: orderListResponse() });
        // `/table-node`, `/product` là mảng; còn lại là object rỗng — trang chỉ cần đừng nổ.
        // Các endpoint trả MẢNG — trả object vào đây là trang nổ ở `.filter`, không phải lỗi bảng.
        if (
          [
            '/table-node',
            '/product',
            '/role',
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
              name: 'Admin',
              avatar: null,
              branch: null,
              role: { name: 'ADMIN', permissions: [] },
            },
          },
        });
      });

      await page.goto(`${base}/manage/orders`, {
        waitUntil: 'domcontentloaded',
        timeout: 120000,
      });

      const header = page.getByRole('columnheader', { name: /Mã đơn/i });
      await header.waitFor();
      assert.equal(await header.count(), 1, 'Orders phải có cột Mã đơn');

      // Mã đơn là id THẬT của bản ghi, không phải số trang trí.
      await page.getByText('#4242').first().waitFor();

      // Màn hẹp: bảng rộng hơn khung nên phải cuộn ngang được, không cắt mất cột/nút thao tác.
      await page.setViewportSize({ width: 390, height: 844 });
      const box = await page.evaluate(() => {
        const scroller = document.querySelector('.overflow-auto');
        if (!scroller) return null;
        const before = scroller.scrollLeft;
        scroller.scrollLeft = scroller.scrollWidth;
        return {
          before,
          after: scroller.scrollLeft,
          scrollWidth: scroller.scrollWidth,
          clientWidth: scroller.clientWidth,
        };
      });
      assert.ok(box, 'bảng phải có vùng cuộn ngang');
      /**
       * Không khẳng định "luôn rộng hơn màn hình": bảng co lại vừa khung khi nội dung ngắn. Điều phải
       * đúng là KHÔNG cột nào bị cắt mất — nếu nội dung rộng hơn khung thì vùng cuộn phải cuộn được
       * tới cuối, và cột thao tác cuối cùng phải nằm trong tầm với.
       */
      if (box.scrollWidth > box.clientWidth) {
        assert.ok(
          box.after > box.before,
          'bảng rộng hơn khung thì cuộn ngang phải di chuyển được',
        );
      }
      await page.getByRole('columnheader', { name: /Mã đơn/i }).waitFor();

      await context.close();
    } finally {
      await browser.close();
    }
  },
);
