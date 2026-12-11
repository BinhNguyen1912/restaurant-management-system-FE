const { test } = require('node:test');
const assert = require('node:assert/strict');

/**
 * Kiểm hàm tính khoảng ngày bằng CHÍNH mã nguồn TypeScript đã build.
 *
 * FE chưa có test runner, nên test này đọc file `.ts` và biên dịch tại chỗ bằng `typescript` đã cài
 * (không thêm dependency). Mỗi ca chọn một `now` cố định để biên tháng/quý/năm là tất định.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require(path.join(process.cwd(), 'node_modules', 'typescript'));

const sourcePath = path.join(process.cwd(), 'src', 'lib', 'date-presets.ts');
const source = fs.readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;

const Module = require('node:module');
const mod = new Module(sourcePath);
mod.paths = Module._nodeModulePaths(path.dirname(sourcePath));
mod._compile(compiled, sourcePath);
const { presetRange, toIsoDay, DATE_PRESETS, DATE_PRESET_LABELS } = mod.exports;

const day = (iso) => new Date(`${iso}T10:00:00`);
const range = (preset, nowIso) => {
  const { from, to } = presetRange(preset, day(nowIso));
  return { from: toIsoDay(from), to: toIsoDay(to) };
};

test('mọi mốc đều có nhãn tiếng Việt', () => {
  for (const preset of DATE_PRESETS) {
    assert.equal(typeof DATE_PRESET_LABELS[preset], 'string', preset);
    assert.ok(DATE_PRESET_LABELS[preset].trim().length > 0, preset);
  }
  assert.equal(DATE_PRESETS.length, 14);
});

test('hôm nay và hôm qua là đúng một ngày', () => {
  assert.deepEqual(range('today', '2026-12-03'), {
    from: '2026-12-03',
    to: '2026-12-03',
  });
  assert.deepEqual(range('yesterday', '2026-12-03'), {
    from: '2026-12-02',
    to: '2026-12-02',
  });
  // qua mốc tháng vẫn đúng
  assert.deepEqual(range('yesterday', '2026-12-01'), {
    from: '2026-11-30',
    to: '2026-11-30',
  });
});

test('tuần bắt đầu Thứ Hai', () => {
  // 2026-12-03 là Thứ Năm ⇒ tuần này 30/11 (Thứ Hai) → 06/12 (Chủ Nhật)
  assert.deepEqual(range('thisWeek', '2026-12-03'), {
    from: '2026-11-30',
    to: '2026-12-06',
  });
  // Thứ Hai đầu tuần vẫn tính là đầu tuần
  assert.deepEqual(range('thisWeek', '2026-11-30'), {
    from: '2026-11-30',
    to: '2026-12-06',
  });
  // Chủ Nhật thuộc tuần bắt đầu từ Thứ Hai trước đó
  assert.deepEqual(range('thisWeek', '2026-12-06'), {
    from: '2026-11-30',
    to: '2026-12-06',
  });
  assert.deepEqual(range('lastWeek', '2026-12-03'), {
    from: '2026-11-23',
    to: '2026-11-29',
  });
});

test('tháng và biên tháng 2', () => {
  assert.deepEqual(range('thisMonth', '2026-12-03'), {
    from: '2026-12-01',
    to: '2026-12-31',
  });
  assert.deepEqual(range('lastMonth', '2026-12-03'), {
    from: '2026-11-01',
    to: '2026-11-30',
  });
  // 2028 là năm nhuận: tháng 2 có 29 ngày
  assert.deepEqual(range('thisMonth', '2028-02-10'), {
    from: '2028-02-01',
    to: '2028-02-29',
  });
  assert.deepEqual(range('thisMonth', '2026-02-10'), {
    from: '2026-02-01',
    to: '2026-02-28',
  });
});

test('quý theo lịch và quý trước qua năm', () => {
  assert.deepEqual(range('thisQuarter', '2026-12-03'), {
    from: '2026-10-01',
    to: '2026-12-31',
  });
  assert.deepEqual(range('lastQuarter', '2026-12-03'), {
    from: '2026-07-01',
    to: '2026-09-30',
  });
  // tháng 1 ⇒ quý trước là Q4 năm trước
  assert.deepEqual(range('lastQuarter', '2027-01-15'), {
    from: '2026-10-01',
    to: '2026-12-31',
  });
  assert.deepEqual(range('thisQuarter', '2026-05-20'), {
    from: '2026-04-01',
    to: '2026-06-30',
  });
});

test('năm và năm trước', () => {
  assert.deepEqual(range('thisYear', '2026-12-03'), {
    from: '2026-01-01',
    to: '2026-12-31',
  });
  assert.deepEqual(range('lastYear', '2026-12-03'), {
    from: '2025-01-01',
    to: '2025-12-31',
  });
});

test('30 ngày gần nhất tính CẢ hôm nay (đúng 30 ngày)', () => {
  assert.deepEqual(range('last30Days', '2026-12-03'), {
    from: '2026-11-04',
    to: '2026-12-03',
  });
});

test('các mốc "đến hiện tại" kết thúc ở hôm nay', () => {
  assert.deepEqual(range('monthToDate', '2026-12-03'), {
    from: '2026-12-01',
    to: '2026-12-03',
  });
  assert.deepEqual(range('yearToDate', '2026-12-03'), {
    from: '2026-01-01',
    to: '2026-12-03',
  });
  assert.deepEqual(range('weekToDate', '2026-12-03'), {
    from: '2026-11-30',
    to: '2026-12-03',
  });
});

test('toIsoDay không lệch múi giờ (dùng giờ máy, không phải UTC)', () => {
  // 00:30 giờ máy: `toISOString()` sẽ lùi thành hôm trước ở múi +07, còn hàm này phải giữ đúng ngày.
  assert.equal(toIsoDay(new Date('2026-12-03T00:30:00')), '2026-12-03');
  assert.equal(toIsoDay(new Date('2026-01-09T23:59:00')), '2026-01-09');
});
