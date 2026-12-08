# Font tự host cho trang chủ Qrder

Hai font lấy từ Google Fonts, tải về dạng `woff2` (subset `vietnamese`, `latin-ext`,
`latin`) và khai báo bằng `@font-face` trong `src/app/(public)/_home/home.css`.

| Tệp | Font | Vai trò |
| --- | --- | --- |
| `onest-*.woff2` | Onest (variable 100–900) | Chữ nội dung, mô phỏng giao diện. |
| `bricolagegrotesque-*.woff2` | Bricolage Grotesque (variable 200–800, `opsz`, `wdth`) | Tiêu đề lớn (`.display`, `.hero h1`, `.brand`). |

Cả hai phát hành theo SIL Open Font License 1.1:

- Onest — https://fonts.google.com/specimen/Onest
- Bricolage Grotesque — https://fonts.google.com/specimen/Bricolage+Grotesque

Vì sao không dùng `next/font/google`: Next 14 chỉ tải subset font mà nó biết;
`Onest` không nằm trong danh sách có `vietnamese`, nên dấu tiếng Việt rơi về font
hệ thống. Tự host giữ đúng dấu và tránh phải mở CSP cho `fonts.gstatic.com`.
