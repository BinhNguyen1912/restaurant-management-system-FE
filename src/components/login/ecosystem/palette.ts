/**
 * Bảng màu + hướng sáng của bộ minh hoạ trang đăng nhập.
 *
 * Vì sao tách khỏi Tailwind theme: hệ sinh thái là **một minh hoạ**, không phải bộ component UI. Nó
 * cần bảng màu đóng (mọi hình khối cùng một nguồn sáng, cùng độ bão hoà) để trông như một bộ asset
 * được vẽ bởi cùng một người. Token của app phục vụ bề mặt điều khiển và đổi theo theme; minh hoạ thì
 * không, nếu không nó và form đăng nhập sẽ "nói" hai ngôn ngữ khác nhau.
 *
 * Giá trị dưới đây là bảng nhận diện Qrder: xanh rừng + kem + vàng champagne.
 */
export const ECOPALETTE = {
  /** nền sâu nhất — mặt khuất, bóng */
  deep: '#092B20',
  /** nền chính */
  base: '#103D2D',
  /** mặt phẳng nổi (sàn, mặt bàn) */
  surface: '#1B503C',
  /** mặt sáng của khối isometric */
  top: '#2A6A4E',
  /** mặt trái (khuất sáng) */
  left: '#164734',
  /** mặt phải (hứng sáng) */
  right: '#20583F',
  /** vàng champagne — điểm nhấn thương hiệu, dùng TIẾT CHẾ */
  accent: '#F4C98E',
  /** accent đậm hơn cho chi tiết nhỏ cần tương phản */
  accentDeep: '#D9A768',
  /** kem — giấy, hoá đơn, thẻ */
  cream: '#FBF1E2',
  /** chữ chính */
  text: '#F8F8F4',
  /** chữ phụ */
  muted: '#B7CBBE',
} as const

/**
 * Một hướng sáng duy nhất cho TOÀN BỘ minh hoạ: sáng từ trên-phải.
 *
 * Vì sao là hằng số chứ không tuỳ từng hình: spec yêu cầu "cùng hướng ánh sáng". Nếu mỗi hình tự chọn
 * mặt sáng thì mắt đọc ra ngay là các mảnh ghép rời — đúng thứ làm giao diện trông như dán từ nhiều
 * bộ icon khác nhau.
 */
export const LIGHT = {
  /** hệ số nhân màu cho mặt trên */
  top: 1.18,
  /** mặt phải hứng sáng */
  right: 1,
  /** mặt trái khuất sáng */
  left: 0.78,
  /** bóng đổ dưới vật thể */
  shadow: 'rgba(4,26,19,0.32)',
} as const
