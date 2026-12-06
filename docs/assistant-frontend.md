# Trợ lý AI — phần frontend

## Đã thêm (chưa commit)

| File | Vai trò |
|---|---|
| `src/components/assistant-dialog.tsx` | Dialog chat trong header `/manage`; tự ẩn khi tài khoản không có `POST /assistant/messages` |
| `src/apiRequest/assistant.ts` | `http.post('/assistant/messages', body)` dùng access token sẵn có |
| `src/app/queries/useAssistant.ts` | `useMutation` với `retry: false` |
| `src/app/ValidationSchemas/assistant.schema.ts` | Type/payload khớp backend |
| `src/app/manage/manage-shell.tsx` | Chèn `<AssistantDialog />` cạnh chuông nhắc việc/hộp thư, **không thay** chat khách ↔ nhân viên |

## Hành vi cố ý

- Không gửi `userId`, role hay key; backend lấy từ token.
- Không gửi `branchId` từ UI bản đầu: server ép chi nhánh của tài khoản. ADMIN cần xem chi nhánh khác thì dùng màn hình báo cáo.
- Mỗi câu là một request rõ ràng; không auto-submit, không polling, **không retry** (tiêu budget).
- Không lưu transcript: đóng/mở lại là mất; backend cũng stateless. Nút X chỉ xoá phần đang hiện.
- Câu trả lời là text thuần bằng `whitespace-pre-line`, không `dangerouslySetInnerHTML`.
- Enter để gửi, Shift+Enter xuống dòng; nút gửi khoá khi đang chờ.
- Lỗi hiện `message` đã dịch từ backend; 403 = thiếu quyền, 429 = quota, 503 = chưa cấu hình/chưa có key.
- Hộp thoại có thể cuộn, giới hạn `85vh`, dùng lại `Dialog/Button/Textarea/Badge` của dự án.

## Kiểm tra đã chạy

```bash
npx tsc --noEmit -p tsconfig.json   # qua
npm run build                        # qua
npx prettier --check <5 files>       # qua
```

### Kiểm trên trình duyệt thật (Playwright + Chrome, backend + DB thật)

| Ca | Kết quả |
|---|---|
| Đăng nhập ADMIN → `/manage/dashboard` | nút **Trợ lý AI** hiện |
| Mở dialog | hiện, có badge “không lưu hội thoại”, 3 câu gợi ý |
| Hỏi “Trợ lý này làm được gì?” | trả lời đúng, hiện `Phạm vi`, `mistral-small-latest`, `vibe` |
| Hỏi doanh thu 30/11–04/12/2026 | **6.360.135 VND**, khớp báo cáo; có % so kỳ trước |
| Đăng nhập STAFF (không có quyền báo cáo) | nút vẫn hiện, hỏi doanh thu → “Tài khoản của bạn không có quyền xem báo cáo…”, **không lộ số** |
| Mobile 390×844 | dialog rộng 358px, **không tràn ngang** |
| Lỗi JS trên trang | không có |

Ảnh chụp: `.ux-probe/assistant-revenue.png`, `assistant-mobile.png`, `assistant-staff-denied.png`.

`npx eslint` trên các file mới **không chạy được do cấu hình plugin sẵn có** (`eslint-plugin-react-hooks` bị cài hai bản, lỗi “couldn't determine the plugin uniquely”). Đây là lỗi cấu hình repo, không phải lỗi file mới; chưa sửa vì ngoài phạm vi.

## Chưa làm / cần kiểm

- Đã kiểm desktop 1440×900 và mobile 390×844; **chưa** kiểm dark mode.
- Chưa có nút chọn chi nhánh cho ADMIN.
- Chưa có test tự động cho dialog.
- Backend phải chạy và có permission `POST /assistant/messages`; script riêng: `npm run assistant:permissions` (preview) và `npm run assistant:permissions -- --apply`.
