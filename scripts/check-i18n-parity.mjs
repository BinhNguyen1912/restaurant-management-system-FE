/**
 * Cổng kiểm tra từ điển i18n.
 *
 * `messages.ts` rơi về tiếng Việt khi thiếu bản dịch hoặc bản dịch rỗng, nên
 * "không lỗi" không có nghĩa là tiếng Anh đã đủ. Cổng này kiểm tra đúng thứ
 * người dùng thấy:
 *   1. mọi key tiếng Việt đều có mặt trong en.json;
 *   2. giá trị tiếng Anh không rỗng;
 *   3. tiếng Anh không lặp lại y nguyên câu tiếng Việt ở các câu có dấu tiếng Việt
 *      (trừ danh từ riêng đã được phép giữ nguyên).
 *
 * Chạy: node scripts/check-museum-i18n.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const vi = JSON.parse(readFileSync(resolve(root, 'messages/vi.json'), 'utf8'));
const en = JSON.parse(readFileSync(resolve(root, 'messages/en.json'), 'utf8'));

/**
 * Từ được phép giữ nguyên trong tiếng Anh vì là tên món hoặc tên riêng.
 * Danh sách này cố ý hẹp: thêm vào đây là một quyết định biên tập.
 */
const ALLOWED_IDENTICAL = new Set([
  'Phở',
  'Bánh Xèo',
  'Già Tiềm',
  'Hào Khí Việt',
  'Nhà hàng Bắc Kim Thang',
  // Tên món riêng của nhà hàng (địa danh + tên gọi), không dịch từng chữ được
  // mà không bịa nghĩa. Giữ nguyên như thực đơn niêm yết.
  'Cơm Quê Dượng Bầu',
]);

const VN_DIACRITICS = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

/**
 * Nhãn song ngữ cố ý (ví dụ `aria-label="Ngôn ngữ / Language"`) giữ nguyên ở cả hai
 * ngôn ngữ là đúng thiết kế, không phải bản dịch thiếu.
 */
const isBilingualLabel = (value) => /\s\/\s/.test(value);

const missing = [];
const empty = [];
const untranslated = [];

for (const [key, viValue] of Object.entries(vi)) {
  const enValue = en[key];
  if (typeof enValue !== 'string') {
    missing.push(key);
    continue;
  }
  if (!enValue.trim()) {
    empty.push(key);
    continue;
  }
  if (
    enValue === viValue &&
    VN_DIACRITICS.test(viValue) &&
    !ALLOWED_IDENTICAL.has(key) &&
    !isBilingualLabel(viValue)
  ) {
    untranslated.push(key);
  }
}

const extra = Object.keys(en).filter((key) => !(key in vi));

const problems = [
  missing.length && `${missing.length} key thiếu bản EN: ${missing.slice(0, 8).join(' | ')}`,
  empty.length && `${empty.length} key EN rỗng: ${empty.slice(0, 8).join(' | ')}`,
  untranslated.length &&
    `${untranslated.length} key EN giống hệt VI và không nằm trong danh sách cho phép: ${untranslated
      .slice(0, 8)
      .join(' | ')}`,
].filter(Boolean);

if (problems.length) {
  console.error('i18n gate FAILED');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

if (extra.length) {
  console.warn(`Cảnh báo: ${extra.length} key chỉ có ở en.json (không chặn): ${extra.slice(0, 5).join(' | ')}`);
}

console.log(
  `i18n gate OK — vi=${Object.keys(vi).length} key, en=${Object.keys(en).length} key, không thiếu/rỗng.`,
);
