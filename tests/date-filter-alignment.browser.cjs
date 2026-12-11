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
const apiBase = process.env.API_BASE || 'http://127.0.0.1:4000';

/**
 * Thanh lọc ngày phải nằm trên MỘT đường thẳng.
 *
 * Lỗi đã gặp (đo được trên trình duyệt): "Khoảng nhanh" có nhãn phía trên nên khối cao 60px, các ô
 * ngày có nhãn ngang cũng 60px, còn nút Reset chỉ 40px — Reset trôi lên ngang hàng với NHÃN, tâm lệch
 * 20px so với các điều khiển khác. Mắt đọc ra "cái trên cái thấp".
 *
 * Bài học từ lần đo sai trước: chỉ so các ô <input> với nhau thì lỗi lọt, vì Reset không phải input
 * và bản thân nó mới là thứ lệch. Nên ở đây so TOÀN BỘ phần tử tương tác trong thanh lọc.
 */
const PAGES = [
  { path: '/manage/dashboard', name: 'Dashboard' },
  { path: '/manage/reports', name: 'Báo cáo doanh thu' },
  { path: '/manage/ledger', name: 'Sổ cái' },
  { path: '/manage/reconciliation', name: 'Đối soát' },
  { path: '/manage/cash-book', name: 'Sổ quỹ' },
];

async function token() {
  const res = await fetch(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.DEMO_EMAIL || 'admin@order.com',
      password: process.env.DEMO_PASSWORD || '123456',
    }),
  });
  const json = await res.json();
  const accessToken = json.accessToken ?? json.data?.accessToken;
  if (!accessToken) throw new Error('login failed');
  return {
    accessToken,
    refreshToken: json.refreshToken ?? json.data?.refreshToken ?? '',
  };
}

/**
 * Đo các KHỐI cùng cấp trong thanh lọc, không đo mọi nút lá.
 *
 * Một khối có thể là ô nhập đơn lẻ, hoặc một nhóm (ví dụ cụm tab Sổ quỹ: khung `p-1` bọc các nút
 * 32px, cả khối cao 40px). Đo nút lá trong nhóm sẽ so 32px với 40px của ô chọn bên cạnh và báo lệch
 * trong khi mắt thấy thẳng. Cái người dùng thấy là các KHỐI trong hàng.
 */
const MEASURE = () => {
  const preset = document.querySelector('[data-testid="date-preset-select"]');
  if (!preset)
    return { error: 'không tìm thấy khối "Khoảng nhanh" của thanh lọc' };
  const bar = preset.parentElement;

  const isControl = (el) =>
    ['INPUT', 'SELECT', 'BUTTON'].includes(el.tagName) ||
    el.getAttribute('role') === 'combobox';

  const boxes = [];
  for (const child of bar.children) {
    const rect = child.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const controls = isControl(child)
      ? [child]
      : [...child.querySelectorAll('input, select, button, [role="combobox"]')];

    // Khối có đúng một điều khiển: đo điều khiển (phần tử thật sự bấm được).
    // Khối là một nhóm (nhiều điều khiển): đo cả khối, vì khung/đệm của nhóm mới là thứ xếp hàng.
    // Khối KHÔNG có điều khiển nào (dòng chữ "lúc 13:46:24") thì bỏ qua — chữ canh theo dòng chữ,
    // không phải một điều khiển, và nó không phải thứ người dùng bấm.
    if (controls.length === 0) continue;
    const target = controls.length === 1 ? controls[0] : child;
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height) continue;

    const label = (
      target.textContent ||
      target.getAttribute('aria-label') ||
      target.getAttribute('placeholder') ||
      ''
    )
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 24);
    boxes.push({
      kind:
        target.tagName === 'INPUT'
          ? 'input'
          : target.getAttribute('role') === 'combobox'
            ? 'select'
            : target.tagName === 'BUTTON'
              ? 'button'
              : 'group',
      label,
      mid: Math.round((r.top + r.height / 2) * 10) / 10,
      h: Math.round(r.height),
    });
  }
  return { boxes, barClass: (bar.className || '').toString() };
};

for (const target of PAGES) {
  test(
    `date filter controls share one centre line on ${target.name}`,
    { timeout: 60000 },
    async () => {
      const { accessToken, refreshToken } = await token();
      const browser = await chromium.launch({
        executablePath: chrome,
        headless: true,
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        });
        await page.goto(base + '/auth/login', {
          waitUntil: 'domcontentloaded',
        });
        await page.evaluate(
          ([a, r]) => {
            localStorage.setItem('accessToken', a);
            localStorage.setItem('refreshToken', r);
            document.cookie = `accessToken=${a}; path=/`;
            document.cookie = `refreshToken=${r}; path=/`;
          },
          [accessToken, refreshToken],
        );
        await page.goto(base + target.path, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(2000);

        const m = await page.evaluate(MEASURE);
        assert.ok(!m.error, m.error);
        /*
         * Dashboard và Đơn hàng giờ chỉ còn MỘT nút "Khoảng nhanh" + Reset: hai ô "Từ/Đến" đã bỏ vì
         * trùng chức năng với lịch chọn khoảng tuỳ ý (xem dashboard-main.tsx). Các màn còn lại vẫn có
         * ba điều khiển trở lên. Ngưỡng vì vậy hạ xuống 2 — vẫn đủ để phát hiện thanh lọc rỗng.
         */
        assert.ok(
          m.boxes.length >= 2,
          `phải thấy đủ điều khiển của thanh lọc, thấy ${m.boxes.length}: ${JSON.stringify(m.boxes)}`,
        );

        /*
         * So theo TỪNG HÀNG, không so cả thanh.
         *
         * Thanh lọc `flex-wrap` nên khi hết chỗ (Sổ cái có 6 điều khiển) nút "Xoá lọc" xuống dòng dưới —
         * đó là xuống dòng hợp lệ, không phải "cái trên cái thấp". So cả thanh thì test báo lệch 48px ở
         * đúng chỗ không có lỗi. Gom theo khoảng dọc chồng nhau để mỗi hàng tự chịu trách nhiệm.
         */
        const rows = [];
        for (const box of [...m.boxes].sort((a, b) => a.mid - b.mid)) {
          const row = rows.find(
            (r) => Math.abs(r[0].mid - box.mid) <= Math.max(r[0].h, box.h),
          );
          if (row) row.push(box);
          else rows.push([box]);
        }

        for (const row of rows) {
          const mids = row.map((b) => b.mid);
          const spread = Math.max(...mids) - Math.min(...mids);
          const detail = row
            .map((b) => `${b.kind} "${b.label}" mid=${b.mid} h=${b.h}`)
            .join('\n  ');
          assert.ok(
            spread <= 1,
            `${target.name}: các điều khiển cùng hàng phải chung một đường tâm (lệch ${spread.toFixed(1)}px)\n  ${detail}`,
          );
          const heights = [...new Set(row.map((b) => b.h))];
          assert.equal(
            heights.length,
            1,
            `${target.name}: các điều khiển cùng hàng phải cùng chiều cao, đang có ${JSON.stringify(heights)}\n  ${detail}`,
          );
        }
      } finally {
        await browser.close();
      }
    },
  );
}
