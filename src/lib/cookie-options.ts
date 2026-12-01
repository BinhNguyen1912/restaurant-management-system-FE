/**
 * Cookie `secure` phải theo giao thức THẬT của route handler đang chạy, không hardcode `true`.
 *
 * Trình duyệt VỨT (không lưu) cookie `Secure` khi trang chạy trên `http://` — chỉ `https://`
 * và `localhost` mới được coi là "potentially trustworthy". Nên khi deploy bằng `http://<ip>`
 * (chưa có domain để Caddy xin cert), cookie access/refresh biến mất ngay sau khi set:
 * `middleware.ts` không thấy `refreshToken` -> đá mọi đường `/guest/*` về
 * `/auth/login?clearTokens=true` -> xoá token trong localStorage -> các query còn mount gửi
 * lên BE không kèm header -> BE trả `Error.MissingAccessToken`.
 *
 * Đứng sau Caddy, request vào container FE là `http` (Caddy -> fe:3000), scheme thật nằm ở
 * `x-forwarded-proto`. Không có header đó thì đọc từ URL của request.
 */
export function isSecureRequest(request: Request): boolean {
  const forwarded = request.headers.get('x-forwarded-proto');
  if (forwarded) return forwarded.split(',')[0].trim() === 'https';

  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}
