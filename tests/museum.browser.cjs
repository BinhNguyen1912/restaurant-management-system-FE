/**
 * Kiểm chứng runtime cho bảo tàng bằng Playwright thật.
 *
 * Không gọi backend thật: mọi request tới API/socket đều bị chặn; trang bảo tàng
 * render từ nguồn tĩnh nên không cần API. Chạy:
 *   node tests/museum.browser.cjs
 * với các biến: TEST_BASE_URL, PLAYWRIGHT_MODULE, CHROME_PATH.
 */
const test = require('node:test');
const assert = require('node:assert');

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
const PLAYWRIGHT_MODULE = process.env.PLAYWRIGHT_MODULE;
const CHROME_PATH = process.env.CHROME_PATH;

const CHAPTERS = [
  'origin',
  'founding',
  'dynasties',
  'regions',
  'streets',
  'taste-evolution',
  'present',
  'table',
];

let browser;

test.before(async () => {
  if (!PLAYWRIGHT_MODULE) throw new Error('PLAYWRIGHT_MODULE chưa được đặt');
  const { chromium } = require(PLAYWRIGHT_MODULE);
  browser = await chromium.launch({
    executablePath: CHROME_PATH || undefined,
    args: ['--no-sandbox'],
  });
});

test.after(async () => {
  await browser?.close();
});

async function newPage(locale) {
  const context = await browser.newContext({ locale: 'vi-VN' });
  if (locale) {
    // Dùng dạng `url` thay vì `domain`: cookie theo domain không áp cho 127.0.0.1
    // trong một số bản Chromium, khiến trang vẫn render tiếng Việt.
    await context.addCookies([
      { name: 'locale', value: locale, url: BASE_URL },
    ]);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  // Chặn mọi traffic ngoài localhost để không bao giờ chạm backend thật.
  await page.route('**/*', (route) => {
    const url = route.request().url();
    const allowed =
      url.startsWith(BASE_URL) ||
      url.startsWith('data:') ||
      url.startsWith('blob:');
    return allowed ? route.continue() : route.abort();
  });
  return { page, context, errors };
}

test('index liệt kê đủ tám phòng và có liên kết tới từng phòng', async () => {
  const { page, context, errors } = await newPage('vi');
  const response = await page.goto(`${BASE_URL}/museum`, {
    waitUntil: 'networkidle',
  });
  assert.strictEqual(response.status(), 200);

  for (const slug of CHAPTERS) {
    const link = page.locator(`a[href="/museum/${slug}"]`);
    assert.ok((await link.count()) > 0, `thiếu liên kết tới /museum/${slug}`);
  }

  const headings = await page.locator('h1').innerText();
  assert.match(headings, /Ẩm thực Việt Nam/);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('mỗi phòng render nội dung, nhãn mức chắc chắn và câu chưa biết', async () => {
  const { page, context, errors } = await newPage('vi');
  for (const slug of CHAPTERS) {
    const response = await page.goto(`${BASE_URL}/museum/${slug}`, {
      waitUntil: 'networkidle',
    });
    assert.strictEqual(
      response.status(),
      200,
      `${slug} trả ${response.status()}`,
    );

    const text = await page.locator('article').innerText();
    // `innerText` trả chữ đã qua CSS `uppercase`, nên so sánh không phân biệt hoa thường.
    assert.match(text, /Phòng \d \/ 8/i, `${slug} thiếu số phòng`);
    assert.match(
      text,
      /Điều chúng ta chưa biết/i,
      `${slug} thiếu câu chưa biết`,
    );
    assert.match(
      text,
      /Đã xác minh|Có nguồn, cần lưu ý|Truyền thuyết|Đang tranh luận|Chưa xác minh/i,
      `${slug} thiếu nhãn mức chắc chắn`,
    );
  }
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('tiếng Anh phủ đủ nội dung, không rơi về tiếng Việt', async () => {
  const { page, context, errors } = await newPage('en');
  await page.goto(`${BASE_URL}/museum`, { waitUntil: 'networkidle' });
  // Root layout và public layout đều có <main>; lấy thẻ trong cùng.
  const index = await page.locator('main').last().innerText();
  assert.match(index, /Vietnamese food, told through objects/);

  await page.goto(`${BASE_URL}/museum/origin`, { waitUntil: 'networkidle' });
  const chapter = await page.locator('article').innerText();
  assert.match(chapter, /What we don/i);
  assert.match(chapter, /Room 1 \/ 8/i);
  assert.doesNotMatch(chapter, /Phòng \d \/ 8/i);
  assert.match(chapter, /Unverified|Verified|Qualified/i);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('ảnh hiện vật tải được và không có lỗi console', async () => {
  const { page, context, errors } = await newPage('vi');
  await page.goto(`${BASE_URL}/museum/origin`, { waitUntil: 'networkidle' });
  const image = page.locator('figure img');
  assert.strictEqual(await image.count(), 1);
  const loaded = await image.evaluate(
    (element) => element.complete && element.naturalWidth > 0,
  );
  assert.ok(loaded, 'ảnh trống đồng không tải được');
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('phòng không tồn tại trả 404', async () => {
  const { page, context } = await newPage('vi');
  const response = await page.goto(`${BASE_URL}/museum/khong-co-phong-nay`);
  assert.strictEqual(response.status(), 404);
  await context.close();
});

test('trang chủ dẫn CTA tới thực đơn thật thay vì nút trơ', async () => {
  const { page, context } = await newPage('vi');
  await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
  // CTA nằm trong `ClientOnly`, chỉ có sau khi hydrate.
  const menuLinks = page.locator('a[href="/guest/menu"]');
  await menuLinks.first().waitFor({ state: 'attached', timeout: 30_000 });
  assert.ok(
    (await menuLinks.count()) > 0,
    'không có CTA nào dẫn tới /guest/menu',
  );
  // Nút cũ không có handler; kiểm tra không còn nút trơ mang nhãn đó.
  const inertButton = page.locator('button', { hasText: 'Thêm vào giỏ' });
  assert.strictEqual(
    await inertButton.count(),
    0,
    'vẫn còn nút "Thêm vào giỏ" trơ',
  );
  await context.close();
});

test('ba điểm ngắt hiển thị không tràn ngang', async () => {
  const { page, context, errors } = await newPage('vi');
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${BASE_URL}/museum/dynasties`, {
      waitUntil: 'networkidle',
    });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    assert.ok(overflow <= 1, `tràn ngang ${overflow}px ở ${width}px`);
  }
  assert.deepStrictEqual(errors, []);
  await context.close();
});
