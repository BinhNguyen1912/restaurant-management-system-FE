/**
 * Bảng màu + hướng sáng của bộ minh hoạ trang đăng nhập.
 *
 * Vì sao tách khỏi Tailwind theme: hệ sinh thái là **một minh hoạ**, không phải bộ component UI. Nó
 * cần bảng màu đóng (mọi hình khối cùng một nguồn sáng, cùng độ bão hoà) để trông như một bộ asset
 * được vẽ bởi cùng một người. Token của app phục vụ bề mặt điều khiển và đổi theo theme; minh hoạ thì
 * không, nếu không nó và form đăng nhập sẽ "nói" hai ngôn ngữ khác nhau.
 *
 * Bảng màu là **thang xám trung tính**, khớp với giao diện đen/trắng của trang đăng nhập. Bản trước
 * dùng xanh rừng + kem + vàng champagne; trên nền đen, khối minh hoạ xanh đọc ra là "còn sót palette
 * cũ" chứ không phải điểm nhấn. Độ chênh sáng giữa các bậc vẫn như cũ, nên hình khối vẫn tách được
 * mặt trên / trái / phải mà không cần đổi hình học.
 */
export const ECOPALETTE = {
  /** nền sâu nhất — mặt khuất, bóng */
  deep: '#0f0f0f',
  /** nền chính */
  base: '#1a1a1a',
  /** mặt phẳng nổi (sàn, mặt bàn) */
  surface: '#262626',
  /** mặt sáng của khối isometric */
  top: '#404040',
  /** mặt trái (khuất sáng) */
  left: '#1f1f1f',
  /** mặt phải (hứng sáng) */
  right: '#2e2e2e',
  /** điểm nhấn sáng — dùng TIẾT CHẾ, thay cho vàng champagne */
  accent: '#d4d4d4',
  /** accent đậm hơn cho chi tiết nhỏ cần tương phản */
  accentDeep: '#a3a3a3',
  /** giấy, hoá đơn, thẻ */
  cream: '#fafafa',
  /** chữ chính */
  text: '#fafafa',
  /** chữ phụ */
  muted: '#a3a3a3',
} as const;

/**
 * Một hướng sáng duy nhất cho TOÀN BỘ minh hoạ: sáng từ trên-phải.
 *
 * Vì sao là hằng số chứ không tuỳ từng hình: spec yêu cầu "cùng hướng ánh sáng". Nếu mỗi hình tự chọn
 * mặt sáng thì mắt đọc ra ngay là các mảnh ghép rời — đúng thứ làm giao diện trông như dán từ nhiều
 * bộ icon khác nhau.
 *
 * Hệ số nhân giữ nguyên như bản palette màu: trên thang xám, nhân kênh vẫn làm mặt sáng sáng hơn và
 * mặt khuất tối đi, nên cùng một khối vẫn đọc ra là khối ba mặt.
 */
export const LIGHT = {
  /** hệ số nhân màu cho mặt trên */
  top: 1.18,
  /** mặt phải hứng sáng */
  right: 1,
  /** mặt trái khuất sáng */
  left: 0.78,
  /** bóng đổ dưới vật thể — trung tính, không còn ánh xanh */
  shadow: 'rgba(0,0,0,0.42)',
} as const;
