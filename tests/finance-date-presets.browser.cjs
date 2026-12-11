// Bộ chọn khoảng ngày nhanh ở mục Tài chính: chọn mốc phải đổi cả ô ngày lẫn tham số gửi BE.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright-core',
);

const base = process.env.TEST_BASE_URL || 'http://localhost:3100';
const chrome =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({
  userId: 1,
  roleName: 'ADMIN',
  roleId: 1,
  exp: Math.floor(Date.now() / 1000) + 3600,
})}.test`;

const EMPTY_ARRAY_PATHS = [
  '/table-node',
  '/role',
  '/product',
  '/category',
  '/messages/received',
  '/messages/admin/unread',
];

async function openPage(page, path) {
  await page.context().addCookies([
    { name: 'accessToken', value: token, url: base },
    { name: 'refreshToken', value: token, url: base },
  ]);
  await page.addInitScript((t) => {
    localStorage.setItem('accessToken', t);
    localStorage.setItem('refreshToken', t);
  }, token);

  const calls = [];
  await page.route('http://localhost:4000/**', (route) => {
    const url = new URL(route.request().url());
    calls.push(url);

    /**
     * Mỗi endpoint có hình dạng riêng; trả một object chung cho tất cả làm trang Báo cáo nổ ngay
     * (`rows` là mảng bắt buộc). Trả đúng hình cho từng đường để test kiểm hành vi thật.
     */
    if (url.pathname.startsWith('/reports/revenue/by-item')) {
      return route.fulfill({
        json: {
          message: 'Success',
          fromDate: '2000-01-01',
          toDate: '2000-01-01',
          rows: [],
          totals: {},
        },
      });
    }
    if (url.pathname === '/reports/revenue') {
      return route.fulfill({
        json: {
          message: 'Success',
          fromDate: '2000-01-01',
          toDate: '2000-01-01',
          branchId: null,
          rows: [],
          totals: {
            gross: 0,
            discount: 0,
            serviceCharge: 0,
            tip: 0,
            tax: 0,
            net: 0,
            grandTotal: 0,
            cashIn: 0,
            vnpayIn: 0,
            refund: 0,
            cogs: 0,
            orderCount: 0,
          },
          byMethod: [],
        },
      });
    }
    if (EMPTY_ARRAY_PATHS.includes(url.pathname)) {
      return route.fulfill({ json: { message: 'Success', data: [] } });
    }
    return route.fulfill({
      json: {
        message: 'Success',
        data: {
          id: 1,
          name: 'Admin',
          avatar: null,
          branch: { id: 2 },
          role: { name: 'ADMIN', permissions: [] },
          accounts: [],
          total: { opening: 0, inflow: 0, outflow: 0, closing: 0 },
          fromDate: '2000-01-01',
          toDate: '2000-01-01',
          rows: [],
          lines: [],
          totals: {
            paymentAmount: 0,
            ledgerAmount: 0,
            difference: 0,
            vnpayPending: 0,
          },
        },
      },
    });
  });

  await page.goto(`${base}${path}`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  return calls;
}

test(
  'chọn "Hôm qua" trong Sổ quỹ đổi ô ngày và tham số gửi BE',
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

      const preset = page.getByLabel('Chọn khoảng thời gian nhanh');
      await preset.waitFor({ timeout: 30000 }).catch(() => {});

      const calls = await openPage(page, '/manage/cash-book');
      const trigger = page.getByLabel('Chọn khoảng thời gian nhanh');
      await trigger.waitFor();

      // Mở ô chọn và bấm "Hôm qua".
      await trigger.click();
      await page.getByRole('button', { name: 'Hôm qua', exact: true }).click();
      await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();

      // Phải có ít nhất một lời gọi mới với fromDate/toDate, và hai ngày đó bằng nhau = hôm qua.
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const iso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
        yesterday.getDate(),
      ).padStart(2, '0')}`;

      await page.waitForTimeout(1500);
      const dated = calls.filter(
        (url) => url.searchParams.get('fromDate') === iso,
      );
      assert.ok(
        dated.length > 0,
        `phải gọi API với fromDate=${iso}, đã gọi: ${calls
          .map((u) => u.search)
          .slice(-6)
          .join(' | ')}`,
      );
      assert.equal(
        dated[dated.length - 1].searchParams.get('toDate'),
        iso,
        'Hôm qua phải có from = to = ngày hôm qua',
      );
    } finally {
      await browser.close();
    }
  },
);

test(
  'Báo cáo doanh thu: chọn mốc đồng bộ cả ô ngày, rồi sửa tay thì bỏ mốc',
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
      await openPage(page, '/manage/reports');

      const trigger = page.getByLabel('Chọn khoảng thời gian nhanh');
      await trigger.waitFor();

      // Màn Báo cáo CÓ ô ngày tự chọn — chọn mốc phải ghi đúng vào hai ô đó.
      const from = page.locator('input[type="date"]').nth(0);
      const to = page.locator('input[type="date"]').nth(1);
      await page.locator('#report-from').waitFor();

      await trigger.click();
      await page
        .getByRole('button', { name: 'Tuần trước', exact: true })
        .click();
      await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 7);
      const inPast = (value) =>
        new Date(`${value}T12:00:00`).getTime() < Date.now();
      const fromValue = await from.inputValue();
      const toValue = await to.inputValue();
      assert.match(
        fromValue,
        /^\d{4}-\d{2}-\d{2}$/,
        'ô Từ ngày phải được điền',
      );
      assert.match(toValue, /^\d{4}-\d{2}-\d{2}$/, 'ô Đến ngày phải được điền');
      assert.ok(inPast(toValue), 'Tuần trước phải kết thúc trong quá khứ');
      assert.ok(fromValue <= toValue, 'khoảng phải hợp lệ');

      // Sửa tay ⇒ ô chọn không còn giữ mốc đó (không ghi đè lên người dùng).
      await page.locator('#report-from').click();
      await page.getByRole('button', { name: 'Hôm nay', exact: true }).click();
      await page.waitForTimeout(300);
      const placeholder = await page
        .getByLabel('Chọn khoảng thời gian nhanh')
        .innerText();
      assert.ok(
        !placeholder.includes('Tuần trước'),
        'sửa tay một ngày thì ô chọn phải bỏ mốc, không hiển thị sai khoảng',
      );
    } finally {
      await browser.close();
    }
  },
);
