const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

/**
 * Chặn lỗi `Cannot read properties of undefined (reading 'role')` đã sập trang Phân quyền.
 *
 * Cơ chế thật, kiểm lại cho chắc (xem test 4 bên dưới):
 *   `x?.payload?.data.role` KHÔNG ném khi `payload` là `null` — optional chain dừng sớm.
 *   Nó ném khi `payload` CÓ nhưng `payload.data` là `undefined`/không tồn tại, vì `.role` là truy
 *   cập thường, không optional.
 *
 * Đó đúng là shape mà `http.get` trả về khi request thất bại: nó dựng `{ status, payload }` với
 * payload là body lỗi (`{ message, statusCode, ... }`), không có `data`. `useGetRolePermissions`
 * vẫn đưa object đó vào `data`, nên chỉ cần API trả 4xx/5xx một lần là cả trang trắng.
 *
 * Bản sửa: `payload?.data?.role` — optional ở cả hai chặng, nên shape nào cũng ra `undefined`.
 *
 * Kiểm ở mức cú pháp vì FE chưa có test runner render component.
 */
const SRC_ROOT = path.join(process.cwd(), 'src');

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** `payload?.data.<field>` hoặc `payload.data.<field>`: thiếu optional ở chặng `data`. */
const UNSAFE = /payload\??\.data\.(?=[A-Za-z_$])/;

test('không file nào đọc payload[?].data.<field> mà thiếu ?. ở chặng data', () => {
  const offenders = [];
  for (const file of walk(SRC_ROOT)) {
    fs.readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        // Bỏ comment: ví dụ cũ còn trong chú thích và chú thích không chạy.
        const code = line.replace(/\/\/.*$/, '').replace(/^\s*\*.*$/, '');
        if (UNSAFE.test(code)) {
          offenders.push(`${path.relative(process.cwd(), file)}:${i + 1}: ${line.trim().slice(0, 110)}`);
        }
      });
  }
  assert.deepEqual(
    offenders,
    [],
    `Thiếu optional chain ở chặng data — payload có thể là body lỗi không có data:\n${offenders.join('\n')}`,
  );
});

test('permission-matrix đọc role/permissions qua đúng optional chain', () => {
  const text = fs.readFileSync(
    path.join(SRC_ROOT, 'app', 'manage', 'roles', 'permission-matrix.tsx'),
    'utf8',
  );
  assert.ok(/payload\?\.data\?\.role/.test(text), 'thiếu payload?.data?.role');
  assert.ok(/payload\?\.data\?\.permissions/.test(text), 'thiếu payload?.data?.permissions');
});

/** Ba shape mà `http.get` thực tế trả về, đọc bằng cách đã sửa. */
test('cách đọc đã sửa không ném lỗi với payload null / body lỗi / data bình thường', () => {
  const read = (res) => ({
    role: res?.payload?.data?.role,
    permissions: res?.payload?.data?.permissions ?? [],
  });

  const empty = { role: undefined, permissions: [] };
  assert.deepEqual(read(undefined), empty);
  assert.deepEqual(read({ payload: null }), empty); // body rỗng
  // body LỖI: có payload, không có data — đây là shape làm sập trang
  assert.deepEqual(read({ payload: { message: 'Error.PermissionDenied', statusCode: 403 } }), empty);

  const ok = read({ payload: { data: { role: { id: 1, name: 'ADMIN' }, permissions: [{ id: 1 }] } } });
  assert.equal(ok.role.name, 'ADMIN');
  assert.equal(ok.permissions.length, 1);
});

test('cách đọc CŨ ném lỗi đúng với body lỗi — nếu không, các test trên không khoá được gì', () => {
  const oldRead = (res) => res?.payload?.data.role;
  // payload null thì optional chain dừng sớm, không ném.
  assert.equal(oldRead({ payload: null }), undefined);
  // payload tồn tại nhưng thiếu `data` — đây mới là ca ném lỗi.
  assert.throws(() => oldRead({ payload: { message: 'Error.PermissionDenied' } }), TypeError);
});
