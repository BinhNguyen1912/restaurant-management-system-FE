const isProd = process.env.NODE_ENV === 'production';

/**
 * Chỉ siết về https khi **biết** site chạy https: `NEXT_PUBLIC_URL` là biến build-time, trên VPS
 * là `https://app.<domain>`. Nếu mặc định siết mà deployment lại chạy http thì `connect-src
 * https:` chặn sạch mọi lời gọi API — app trắng trang ngay sau khi deploy, không log gì ở server.
 * Thiếu biến thì đi hướng dễ: vẫn có CSP, chỉ cho thêm `http:`.
 */
const siteUrl = process.env.NEXT_PUBLIC_URL ?? '';
const httpsOnly = isProd && siteUrl.startsWith('https://');

/**
 * CSP. Đặt ở `headers()` chứ không phải middleware: nó là hằng số theo môi trường, không cần
 * nonce từng request, và như vậy áp cho cả trang tĩnh lẫn route handler.
 *
 * `script-src` vẫn phải có `'unsafe-inline'`: Next 14 chèn script inline cho dữ liệu hydration.
 * Bỏ được chỉ khi chuyển sang nonce + middleware, mà nonce ép **mọi** trang thành dynamic render.
 * Nên nói đúng mức bảo vệ: CSP này chặn được script từ domain ngoài, `eval` ở production,
 * `<object>`, đổi `<base>`, form gửi ra ngoài, và site khác nhúng iframe trang này — nhưng
 * **không** chặn được inline script. Payload XSS phải bị chặn ở React + server; CSP là lớp cuối.
 */
const csp = [
  "default-src 'self'",
  // `'unsafe-eval'` chỉ ở dev (HMR dùng eval).
  isProd ? "script-src 'self' 'unsafe-inline'" : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  // Tailwind + style inline của Radix/recharts; bỏ 'unsafe-inline' là vỡ layout.
  // `fonts.googleapis.com` phục vụ stylesheet `@import` của SlideInText; thiếu nó thì trình duyệt
  // chặn và trang rơi về font dự phòng (đã thấy violation trên console thật).
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // Ảnh món lấy từ Cloudinary/picsum/domain ngoài (xem `images.remotePatterns` bên dưới), logo
  // chi nhánh trên phiếu tính tiền lấy từ API. Dev thêm http vì API là http://localhost:4000.
  `img-src 'self' data: blob: https:${httpsOnly ? '' : ' http:'}`,
  // File font thật (woff2) do `fonts.gstatic.com` trả về khi stylesheet ở trên được nạp.
  "font-src 'self' data: https://fonts.gstatic.com",
  // API (fetch) + socket.io (`wss`). Chưa xác định được https thì cho thêm `http:`/`ws:`.
  `connect-src 'self' https: wss:${httpsOnly ? '' : ' http: ws:'}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Chống clickjacking. `X-Frame-Options` bên dưới là bản dự phòng cho trình duyệt cũ.
  "frame-ancestors 'none'",
  httpsOnly ? 'upgrade-insecure-requests' : '',
]
  .filter(Boolean)
  .join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tách cache build khỏi cache dev để `npm run build` không làm chết `npm run dev`
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Đừng quảng cáo framework cho người đang dò lỗ hổng.
  poweredByHeader: false,
  // Image Docker: `next build` sinh thêm `.next/standalone` chứa server tối thiểu + node_modules
  // cần thiết, nên image chạy `node server.js` thay vì kéo theo toàn bộ node_modules.
  output: 'standalone',
  images: {
    /**
     * Chỉ webp, KHÔNG bật avif: 3 advisory RCE không cần đăng nhập của next 14.2.30 nằm ở
     * Image Optimization (GHSA-2xp9 cho avif, GHSA-2464 cho svg — svg vốn đã tắt vì không đặt
     * `dangerouslyAllowSVG`). Chỉ bản next >= 15.5.28 mới vá, nên giữ đúng 1 format cho tới khi
     * nâng next; đừng bật avif/svg trước mốc đó.
     */
    formats: ['image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.pinimg.com', // domain ảnh ngoài
        pathname: '/**', // đường dẫn cho phép
      },
      {
        protocol: 'https',
        hostname: 'ik.imagekit.io',
        pathname: '/**', // cho phép tất cả path
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3300',
        pathname: '/**', // cho phép tất cả path
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '4000',
        pathname: '/**', // cho phép tất cả path
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.dribbble.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'nhahang.ai',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'vietnamdasac.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'aban.com.vn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'backimthang.vn',
        pathname: '/**',
      },
      // ảnh seed/demo (demo-data.seed.ts, catalog.seed.ts)
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'fastly.picsum.photos',
        pathname: '/**',
      },
    ],
  },
  /**
   * Header bảo vệ cho mọi response. Trước đây FE không gửi một header nào: site khác nhúng
   * iframe được, và trình duyệt tự đoán MIME.
   */
  async headers() {
    /** @type {{ key: string; value: string }[]} */
    const securityHeaders = [
      { key: 'Content-Security-Policy', value: csp },
      // Không đoán MIME: một response JSON bị đọc thành HTML là đường XSS cổ điển.
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // Trang không dùng camera/mic/vị trí/Payment Request (thanh toán đi qua redirect).
      // Google OAuth cũng là redirect toàn trang nên `same-origin` không chặn luồng đăng nhập.
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      },
    ];
    if (isProd) {
      // Chỉ production: dev chạy http nên trình duyệt bỏ qua, nhưng gắn HSTS 2 năm cho một
      // domain chưa có TLS là tự khoá đường vào (không có cách gỡ từ xa).
      securityHeaders.push({
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains',
      });
    }
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};
export default nextConfig;
