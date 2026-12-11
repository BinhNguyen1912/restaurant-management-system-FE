/**
 * Cổng chặn tái xuất hiện: mục "Bảo tàng ẩm thực" trong thanh điều hướng công khai đang
 * TẠM ẨN theo yêu cầu chủ quán. Test này đọc mã nguồn (không cần server) để một lần
 * sửa vô tình bỏ comment sẽ bị bắt ngay trong CI.
 *
 * Khi muốn bật lại bảo tàng: xoá khối comment trong `src/app/(public)/nav-items.tsx`
 * RỒI xoá test này — hai việc phải đi cùng nhau.
 */
const test = require('node:test');
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const source = readFileSync(
  resolve(__dirname, '../src/app/(public)/nav-items.tsx'),
  'utf8',
);

test('mục bảo tàng không còn là mục menu đang hoạt động', () => {
  // Dòng `href: '/museum'` chỉ được nằm trong khối comment.
  const activeLines = source
    .split('\n')
    .filter(
      (line) => !line.trim().startsWith('//') && !line.trim().startsWith('*'),
    )
    .filter((line) => line.includes("'/museum'"));
  assert.deepStrictEqual(
    activeLines,
    [],
    `mục bảo tàng đang hiện lại: ${activeLines.join(' | ')}`,
  );
});

test('route bảo tàng vẫn còn (chỉ ẩn menu, không xoá trang)', () => {
  assert.ok(
    source.includes("href: '/museum'"),
    'khối cấu hình bảo tàng phải được giữ lại dạng comment để bật lại',
  );
  const indexPage = resolve(__dirname, '../src/app/(public)/museum/page.tsx');
  assert.ok(
    readFileSync(indexPage, 'utf8').includes('MuseumIndexPage'),
    'trang /museum vẫn phải tồn tại',
  );
});
