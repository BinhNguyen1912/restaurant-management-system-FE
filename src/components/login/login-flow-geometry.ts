import {
  FLOW_NODE_LAYOUT_PERCENT,
  type FlowIconKey,
} from '@/components/login/login-flow-icons';

/**
 * Hình học dùng CHUNG cho lớp 3D (dây, mũi tên) và lớp DOM (icon).
 *
 * Vì sao phải chia sẻ: icon là DOM còn dây là WebGL. Nếu mỗi lớp tự tính vị trí thì đầu dây và icon
 * lệch nhau vài pixel — mắt người đọc ngay ra là "rời rạc". Ở đây **phần trăm màn hình là nguồn
 * duy nhất**: bố cục khai báo bằng `%`, toạ độ 3D được nghịch đảo ra từ chính phép chiếu của camera.
 * Đổi một con số `%` là cả icon lẫn dây cùng dời theo.
 *
 * Khung minh hoạ cố định tỉ lệ 640×390 (theo thiết kế) để phép chiếu ổn định ở mọi bề rộng.
 */

/** Tỉ lệ khung minh hoạ (rộng/cao) — canvas và lớp DOM dùng đúng giá trị này. */
export const BOARD_ASPECT = 640 / 390;

/** Camera cố định: nhìn thẳng vào tâm, đặt xa 7,2 đơn vị, fov 42°. */
export const CAMERA = { distance: 7.2, fov: 42 } as const;

/**
 * Nghiêng CỐ ĐỊNH của cả khối (radian) — tạo phối cảnh nhưng không đổi theo thời gian.
 *
 * Cố ý không phải chuyển động: nghiêng động sẽ làm phép chiếu DOM lệch khỏi vị trí dây. Cảm giác
 * sống động đến từ icon nổi/nghiêng và mũi tên chạy, không cần cả khối rung.
 */
export const GROUP_TILT_X = -0.12;

/**
 * Kích thước DOM của icon/hub, tính bằng px trên khung tham chiếu 640×390.
 *
 * Đặt ở đây (không trong component) vì có HAI nơi phải đồng ý với nhau: `login-network.tsx` dùng để
 * đặt `width/height`, và các bán kính dưới đây dùng để cắt đầu dây. Lệch một chỗ là hở dây ngay.
 */
export const HUB_SIZE_PX = 168;
export const NODE_SIZE_PX = 72;

const TAN_HALF_FOV = Math.tan((CAMERA.fov * Math.PI) / 360);

/** Bề rộng thấy được của mặt phẳng z=0, tính theo đơn vị cảnh, với khung tỉ lệ `BOARD_ASPECT`. */
const VIEW_HEIGHT = 2 * CAMERA.distance * TAN_HALF_FOV;
const VIEW_WIDTH = VIEW_HEIGHT * BOARD_ASPECT;

/** Quy đổi kích thước px trên khung 640 sang đơn vị cảnh. */
function pxToScene(px: number): number {
  return (px / 640) * VIEW_WIDTH;
}

/**
 * Bán kính icon vòng ngoài trong đơn vị cảnh.
 *
 * Suy ra từ `NODE_SIZE_PX` chứ KHÔNG viết tay: viết tay một số nhỏ hơn bán kính thật thì dây dừng
 * sớm và hở đúng khoảng chênh — đã xảy ra với giá trị 0.33 (thật là ~0.51), hở ~13 px.
 */
export const NODE_RADIUS = pxToScene(NODE_SIZE_PX) / 2;

/** Bán kính hub trong đơn vị cảnh. Hub có bóng đổ nên dùng đúng nửa cạnh của nó. */
export const HUB_SCENE_RADIUS = pxToScene(HUB_SIZE_PX) / 2;

/** Hệ số phóng đại theo chiều sâu: gần camera thì to hơn. */
export function depthScale(z: number): number {
  const z1 = Math.sin(GROUP_TILT_X) * 0 + z * Math.cos(GROUP_TILT_X);
  return CAMERA.distance / (CAMERA.distance - z1);
}

/**
 * Nghịch đảo phép chiếu: từ (left%, top%, z) ra toạ độ cảnh.
 *
 * Công thức theo đúng camera của three ở mặt phẳng `z` cho trước:
 *   nx = (left/100 * 2 - 1),  ny = (1 - top/100 * 2)
 *   y1 = ny · halfHeight,      x  = nx · halfHeight · tỉ lệ khung
 * rồi bỏ nghiêng trục X để ra toạ độ gốc.
 *
 * Cần hàm này vì bố cục được khai báo bằng phần trăm (thứ mắt thấy, và là thứ dễ giữ đối xứng);
 * ba chỉ nhận toạ độ.
 */
export function percentToScene(
  left: number,
  top: number,
  z: number,
): [number, number, number] {
  const z1 = z * Math.cos(GROUP_TILT_X);
  const halfHeight = (CAMERA.distance - z1) * TAN_HALF_FOV;

  const nx = (left / 100) * 2 - 1;
  const ny = 1 - (top / 100) * 2;

  const x = nx * halfHeight * BOARD_ASPECT;
  const y1 = ny * halfHeight;
  // Bỏ nghiêng: (y1, z) quay ngược lại góc GROUP_TILT_X.
  const y = y1 * Math.cos(GROUP_TILT_X) + z * Math.sin(GROUP_TILT_X);

  return [x, y, z];
}

/** Vị trí 3D của 7 icon, suy từ bố cục phần trăm. Một nguồn duy nhất cho cả DOM lẫn WebGL. */
export const FLOW_NODE_LAYOUT: {
  key: Exclude<FlowIconKey, 'hub'>;
  position: [number, number, number];
}[] = FLOW_NODE_LAYOUT_PERCENT.map((node) => ({
  key: node.key,
  position: percentToScene(node.left, node.top, node.z),
}));

/** Điểm 3D sau khi nghiêng khối rồi chiếu xuống mặt phẳng màn hình. */
export type Projected = { x: number; y: number; depth: number };

/**
 * Chiếu một điểm cảnh sang toạ độ **phần trăm** khung (0–100).
 *
 * Dùng cho các chỗ cần kiểm tra lại bố cục (test/kiểm tra bằng mắt) — không dùng để đặt icon, vì
 * icon đặt thẳng bằng `%` đã khai báo.
 */
export function projectPoint([x, y, z]: [number, number, number]): Projected {
  const cos = Math.cos(GROUP_TILT_X);
  const sin = Math.sin(GROUP_TILT_X);
  const y1 = y * cos - z * sin;
  const z1 = y * sin + z * cos;

  const depth = CAMERA.distance - z1;
  const halfHeight = depth * TAN_HALF_FOV;

  const nx = x / (halfHeight * BOARD_ASPECT);
  const ny = y1 / halfHeight;

  return { x: (nx * 0.5 + 0.5) * 100, y: (0.5 - ny * 0.5) * 100, depth };
}
