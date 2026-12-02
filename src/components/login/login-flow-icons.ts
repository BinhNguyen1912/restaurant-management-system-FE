/**
 * Nguồn icon cho mạng lưới trang đăng nhập.
 *
 * Vì sao URL nằm ở MỘT chỗ: đổi sang CDN chỉ phải sửa đúng file này. Bộ icon mặc định là bản sao
 * SVG nằm cùng origin (`/login-icons/*.svg`) lấy từ gói thiết kế — cùng origin nên không có chuyện
 * CORS, và trình duyệt cache được theo tên tệp có phiên bản.
 *
 * Nếu chuyển sang CDN: chỉ cần đổi giá trị dưới đây. Hai điều phải kiểm trước khi đổi:
 *  1. CDN trả `Access-Control-Allow-Origin` nếu sau này có dùng ảnh làm texture WebGL (hiện cảnh 3D
 *     KHÔNG dùng texture: icon được vẽ bằng lớp DOM phía trên, xem `login-network-scene.tsx`).
 *  2. CSP của dự án (`next.config.mjs`) đang cho `img-src 'self' data: blob: https:` — domain https
 *     là đủ, nhưng CDN http sẽ bị chặn.
 */

export type FlowIconKey =
  | 'hub'
  | 'table'
  | 'order'
  | 'transaction'
  | 'reconcile'
  | 'ledger'
  | 'crm'
  | 'control';

/** 8 icon nghiệp vụ. `hub` là tâm, 7 còn lại nằm trên vòng ngoài. */
export const FLOW_ICON_SRC: Record<FlowIconKey, string> = {
  hub: '/login-icons/icon-hub.svg',
  table: '/login-icons/icon-table.svg',
  order: '/login-icons/icon-order.svg',
  transaction: '/login-icons/icon-transaction.svg',
  reconcile: '/login-icons/icon-reconcile.svg',
  ledger: '/login-icons/icon-ledger.svg',
  crm: '/login-icons/icon-crm.svg',
  control: '/login-icons/icon-control.svg',
};

/**
 * Nhãn nghiệp vụ — dùng cho tooltip khi rê chuột VÀ cho trình đọc màn hình.
 *
 * Trên hình không có chữ dưới icon (bố cục 3D sẽ rối), nên nhãn phải đi kèm phần tử bằng
 * `aria-label`; thiếu nó thì cả khối minh hoạ là một khoảng trắng với người dùng screen reader.
 */
export const FLOW_ICON_LABEL: Record<FlowIconKey, string> = {
  hub: 'Phần mềm quản lý nhà hàng là trung tâm',
  table: 'Mở bàn',
  order: 'Đặt món',
  transaction: 'Giao dịch',
  reconcile: 'Đối soát',
  ledger: 'Sổ cái',
  crm: 'CRM khách hàng',
  control: 'Kiểm soát',
};

/** Nhãn ngắn hiện trong tooltip (hub dài hơn nên tách riêng). */
export const FLOW_ICON_HINT: Record<FlowIconKey, string> = {
  hub: 'Trung tâm vận hành',
  table: 'Mở bàn',
  order: 'Đặt món',
  transaction: 'Giao dịch',
  reconcile: 'Đối soát',
  ledger: 'Sổ cái',
  crm: 'CRM',
  control: 'Kiểm soát',
};

/**
 * Bố cục CỐ ĐỊNH của 7 icon vòng ngoài, khai báo bằng **phần trăm khung** chứ không phải toạ độ 3D.
 *
 * Vì sao không khai báo thẳng toạ độ 3D: đó là cách đã thử và nó hỏng hai lần — lần đầu icon đáy
 * tràn ra ngoài khung (chiếu cho `top` = 98%), lần sau để vừa khung thì phải nắn từng trục và bố cục
 * mất đối xứng. Phần trăm là thứ mắt người thực sự thấy; toạ độ 3D được SUY NGƯỢC ra từ nó ở
 * `login-flow-geometry.ts`, nên không có chuyện hai lớp lệch nhau.
 *
 * Đối xứng qua trục dọc: trái/phải cùng `top`, cùng khoảng cách tới mép. Vị trí viết tay (không
 * random) để mỗi lần tải lại trang đều ra cùng một bố cục.
 */
export const FLOW_NODE_LAYOUT_PERCENT: {
  key: Exclude<FlowIconKey, 'hub'>;
  left: number;
  top: number;
  /** Chiều sâu: âm là xa hơn, dương là gần hơn. Dùng để icon nhỏ/to nhẹ và dây cong tự nhiên. */
  z: number;
}[] = [
  { key: 'table', left: 26, top: 18, z: 0.3 },
  { key: 'order', left: 15, top: 46, z: -0.26 },
  { key: 'transaction', left: 26, top: 77, z: 0.22 },
  { key: 'control', left: 50, top: 88, z: -0.16 },
  { key: 'crm', left: 74, top: 77, z: 0.28 },
  { key: 'reconcile', left: 85, top: 46, z: -0.24 },
  { key: 'ledger', left: 74, top: 18, z: 0.24 },
];

/**
 * Thời gian một mũi tên đi hết một đường (giây), khác nhau từng đường để nhịp không đập cùng lúc.
 * Trong khoảng 2,5–3,5 s theo thiết kế.
 */
export const FLOW_WIRE_DURATION: Record<Exclude<FlowIconKey, 'hub'>, number> = {
  table: 2.6,
  order: 3.1,
  transaction: 2.9,
  control: 2.7,
  crm: 3.2,
  reconcile: 3.4,
  ledger: 3.0,
};
