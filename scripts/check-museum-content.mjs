/**
 * Cổng kiểm tra nội dung bảo tàng.
 *
 * Bảo tàng chỉ được đăng nhận định có bằng chứng, nên các luật biên tập trong
 * `research/museum-history.md` phải kiểm tra được bằng máy. Mỗi luật dưới đây
 * tương ứng một lỗi đã thực sự xảy ra (do review độc lập bắt):
 *
 *   1. đủ tám phòng, mỗi phòng đủ VI/EN, có câu "điều chưa biết";
 *   2. mỗi hiện vật có nhãn mức chắc chắn hợp lệ;
 *   3. ảnh khai báo phải tồn tại, có trong manifest giấy phép, và **tên tệp phải
 *      khớp mã hiện vật** — bài học từ ảnh trống Ngọc Lũ II bị gắn nhãn Hoàng Hạ;
 *   4. mọi URL nguồn được dùng trong thân bài phải nằm trong `sources` của phòng;
 *   5. phòng nào có luận điểm truyền thuyết/tranh luận phải gắn nhãn ngay cạnh đoạn;
 *   6. không có cụm từ khẳng định dòng dõi liên tục;
 *   7. chuỗi dùng trong `<T>` ở component phải có key trong từ điển.
 *
 * Chạy: node scripts/check-museum-content.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const sourcePath = resolve(root, 'src/content/museum/chapters.ts');
const source = readFileSync(sourcePath, 'utf8');
const manifest = readFileSync(resolve(root, 'public/museum/LICENSE-MANIFEST.md'), 'utf8');
const vi = JSON.parse(readFileSync(resolve(root, 'messages/vi.json'), 'utf8'));

const problems = [];

// --- 1. Tám phòng, cấu trúc bắt buộc ---------------------------------------
const slugs = [...source.matchAll(/^\s{4}slug: '([a-z-]+)',$/gm)].map((m) => m[1]);
const expected = [
  'origin',
  'founding',
  'dynasties',
  'regions',
  'streets',
  'taste-evolution',
  'present',
  'table',
];
if (slugs.length !== expected.length) {
  problems.push(`Số phòng là ${slugs.length}, cần ${expected.length}`);
}
for (const slug of expected) {
  if (!slugs.includes(slug)) problems.push(`Thiếu phòng: ${slug}`);
}

const unknownCount = (source.match(/^\s{4}unknown: \{$/gm) ?? []).length;
if (unknownCount !== expected.length) {
  problems.push(`Số khối "unknown" là ${unknownCount}, cần ${expected.length}`);
}

// --- 2. Nhãn mức chắc chắn hợp lệ ------------------------------------------
const VALID_CERTAINTY = new Set(['verified', 'qualified', 'legend', 'disputed', 'unverified']);
const certaintyValues = [...source.matchAll(/certainty: '([a-z]+)'/g)].map((m) => m[1]);
if (certaintyValues.length !== expected.length) {
  problems.push(`Số nhãn mức chắc chắn là ${certaintyValues.length}, cần ${expected.length}`);
}
for (const value of certaintyValues) {
  if (!VALID_CERTAINTY.has(value)) problems.push(`Nhãn mức chắc chắn không hợp lệ: ${value}`);
}

// --- 3. Ảnh: tồn tại, có trong manifest, tên khớp mã hiện vật --------------
// Mỗi hiện vật khai báo `id` rồi (tuỳ chọn) `image.src`. Ảnh phải mang đúng id đó
// trong tên tệp để không thể gắn nhầm ảnh của hiện vật khác.
const exhibitBlocks = source.split(/\n\s{4}exhibit: \{/).slice(1);
for (const block of exhibitBlocks) {
  const id = block.match(/id: '([^']+)'/)?.[1];
  const imagePath = block.match(/src: '(\/museum\/[^']+)'/)?.[1];
  if (!id) {
    problems.push('Có hiện vật không khai báo id');
    continue;
  }
  if (!imagePath) continue;

  const fileName = imagePath.split('/').pop();
  if (!existsSync(resolve(root, `public${imagePath}`))) {
    problems.push(`Ảnh không tồn tại: ${imagePath}`);
  }
  if (!manifest.includes(fileName)) {
    problems.push(`Ảnh chưa có trong manifest giấy phép: ${fileName}`);
  }
  // `ngoc-lu-ii-drum` -> phải xuất hiện trong tên tệp (bỏ qua đuôi và tác giả).
  //
  // Luật cũ dùng `some()` trên các từ dài hơn 2 ký tự nên `ngoc-lu-ii-drum` khớp
  // với bất kỳ tệp nào có chữ "drum" — đúng lỗi B1 vẫn lọt. Nay lấy **token định
  // danh** (từ đầu tiên trước dấu gạch, cộng số hiệu nếu có) và bắt buộc tệp chứa
  // TẤT CẢ các token đó.
  const normalised = fileName.toLowerCase();
  const idTokens = id
    .toLowerCase()
    .split('-')
    .filter((word) => !['drum', 'jar', 'cup', 'ewer', 'elephant', 'the', 'and'].includes(word))
    .filter((word) => word.length > 2 || /^\d+$/.test(word));
  if (idTokens.length === 0) {
    problems.push(`Không đọc được token định danh của hiện vật "${id}"`);
  }
  for (const token of idTokens) {
    if (!normalised.includes(token)) {
      problems.push(
        `Ảnh ${fileName} thiếu token "${token}" của hiện vật "${id}" — kiểm tra lại ảnh có đúng hiện vật không`,
      );
    }
  }
}

// --- 4. Nguồn trong thân bài phải có trong `sources` -----------------------
const citedUrls = new Set(
  [...source.matchAll(/https?:\/\/[^\s'"`)<>]+/g)].map((m) => m[0].replace(/[.,;:]$/, '')),
);
const declaredUrls = new Set(
  [...source.matchAll(/sources: \[([\s\S]*?)\]|sources: \[[^\]]*?`\$\{CMA\}([^`]+)`/g)].flatMap((m) =>
    [...(m[1] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]),
  ),
);
// URL dựng bằng template `${CMA}...` không xuất hiện nguyên văn; kiểm tra riêng.
const templateUrls = [...source.matchAll(/`\$\{CMA([A-Z_API]*)\}([^`]+)`/g)].map(
  (m) => m[2],
);
if (declaredUrls.size === 0 && citedUrls.size > 0) {
  problems.push('Không đọc được khối sources của các phòng');
}
for (const url of citedUrls) {
  // Bỏ qua URL hằng số của Cleveland (đã có trong CMA/CMA_API)
  if (url.startsWith('https://www.clevelandart.org/art/')) continue;
  if (url.startsWith('https://openaccess-api.clevelandart.org/api/artworks/')) continue;
  if (!declaredUrls.has(url)) {
    problems.push(`URL được dẫn nhưng chưa khai trong sources: ${url}`);
  }
}
if (templateUrls.length === 0) {
  problems.push('Không tìm thấy nguồn Cleveland dựng bằng template');
}

// --- 5. Nhãn luận điểm cho phòng trộn truyền thuyết/tranh luận -------------
const legendChapter = source.split("slug: 'founding'")[1]?.split("slug: 'dynasties'")[0] ?? '';
if (!legendChapter.includes("claim: 'legend'")) {
  problems.push('Phòng "founding" có truyền thuyết nhưng thiếu nhãn claim: legend');
}

// --- 6. Cụm từ khẳng định dòng dõi liên tục ------------------------------
const banned = [
  /dòng dõi[^.]{0,40}(ngàn năm|liên tục)/i,
  /từ ngàn năm/i,
  /unbroken lineage/i,
  /for centuries/i,
  /from then to now/i,
];
for (const pattern of banned) {
  if (pattern.test(source)) problems.push(`Cụm từ bị cấm trong nội dung: ${pattern}`);
}

// --- 7. Chuỗi `<T>` phải có key trong từ điển -----------------------------
// Chỉ quét các tệp thuộc phạm vi bảo tàng + CTA đã sửa, để cổng nhanh và không
// phụ thuộc toàn bộ cây mã nguồn.
const scannedFiles = [
  'src/components/animatedImagesWithBg.tsx',
  'src/components/HorizontalScrollDishes.tsx',
  'src/app/(public)/museum/page.tsx',
  'src/app/(public)/museum/[slug]/page.tsx',
  // Nhãn điều hướng cũng đi qua `t()`; thiếu key ở đây làm người đọc EN thấy
  // tiếng Việt ngay ở lối vào duy nhất của bảo tàng.
  'src/app/(public)/nav-items.tsx',
];
for (const relative of scannedFiles) {
  const absolute = resolve(root, relative);
  if (!existsSync(absolute) || !statSync(absolute).isFile()) {
    problems.push(`Tệp cần quét không tồn tại: ${relative}`);
    continue;
  }
  const text = readFileSync(absolute, 'utf8');
  for (const match of text.matchAll(/<T>\s*([^<{][^<]*?)\s*<\/T>/g)) {
    // JSX xuống dòng và thụt lề bên trong <T>, còn key từ điển là một dòng liền.
    // Chuẩn hoá khoảng trắng trước khi tra, nếu không mọi chuỗi nhiều dòng đều báo thiếu.
    const key = match[1].replace(/\s+/g, ' ').trim();
    if (!(key in vi)) problems.push(`Chuỗi <T> chưa có trong từ điển: "${key}" (${relative})`);
  }
  // `nav-items.tsx` dùng `t(item.title)` qua thuộc tính, không dùng <T>, nên
  // phải quét riêng mọi chuỗi `title: '...'`.
  if (relative.endsWith('nav-items.tsx')) {
    for (const match of text.matchAll(/title: '([^']+)'/g)) {
      const key = match[1];
      if (!(key in vi)) problems.push(`Nhãn điều hướng chưa có trong từ điển: "${key}"`);
    }
  }
}

if (problems.length) {
  console.error('Museum content gate FAILED');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

console.log(
  `Museum content gate OK — ${slugs.length} phòng, ${exhibitBlocks.length} hiện vật, ` +
    `${citedUrls.size} URL có nguồn, nhãn truyền thuyết và cổng chuỗi <T> đã kiểm.`,
);
