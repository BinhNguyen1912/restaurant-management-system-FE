import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  CalendarCheck2,
  ChefHat,
  CreditCard,
  Gift,
  Package,
  QrCode,
  Users,
} from 'lucide-react'

export type EcosystemModuleKey =
  | 'ordering'
  | 'reservation'
  | 'kitchen'
  | 'inventory'
  | 'payment'
  | 'loyalty'
  | 'staff'
  | 'analytics'

export type EcosystemModule = {
  key: EcosystemModuleKey
  /** Nhãn ngắn hiển thị bên dưới icon */
  label: string
  /** Mô tả ngắn hiện khi hover/focus */
  description: string
  Icon: LucideIcon
  /** Góc trên vòng tròn (độ), -90 là 12 giờ, tăng theo chiều kim đồng hồ */
  angleDeg: number
  /** Toạ độ tâm node tính theo % khung vuông (50, 50 là trung tâm) */
  left: number
  top: number
  /**
   * Hướng đặt banner chú thích so với icon.
   *
   * Luôn ra phía NGOÀI vòng tròn (icon nửa trên → banner phía trên, nửa dưới → phía dưới): phía trong là
   * khối trung tâm, đặt vào đó thì banner đè lên tâm và che mất chính thứ nó đang nói tới.
   *
   * `left`/`right` giữ lại trong kiểu dữ liệu cho trường hợp khung hẹp, nhưng với bán kính 32% thì
   * trên/dưới luôn đủ chỗ nên cấu hình hiện tại chỉ dùng hai hướng đó.
   */
  banner: { placement: 'left' | 'right' | 'top' | 'bottom' }
  /** Độ trễ floating (giây) để nhịp chuyển động tự nhiên, không đồng loạt */
  floatDelay: number
  /** Chu kỳ dòng chảy dữ liệu hướng vào trung tâm (giây) */
  flowDuration: number
  /** Độ trễ âm để dòng chảy bắt đầu ở pha khác nhau ngay khi mở trang */
  flowDelay: number
}

/** Bán kính vòng tròn đặt 8 node chức năng (% trên khung vuông 1:1).
 *
 * 30% chứ không phải 35% (bản cũ): banner chú thích đặt phía ngoài icon cần khoảng trống theo chiều
 * dọc. Ở bán kính 35%, icon 6 giờ chỉ còn 71px tới mép khung — thiếu cho banner hai dòng. 30% cho
 * ~130px, đủ cho banner kể cả ở khung 619px (màn 1280×720), mà vòng tròn vẫn rộng hơn bản cũ vì khung
 * đã tăng từ 460/560px lên 660px.
 */
export const ECOSYSTEM_RING_RADIUS_PERCENT = 30

type ModuleSeed = Omit<EcosystemModule, 'left' | 'top' | 'angleDeg' | 'banner'>

const MODULE_SEEDS: ModuleSeed[] = [
  {
    key: 'kitchen',
    label: 'Nhà bếp',
    description: 'Đơn xuống bếp tức thì, điều phối món theo tiến độ chế biến.',
    Icon: ChefHat,
    floatDelay: 0,
    flowDuration: 2.7,
    flowDelay: -0.4,
  },
  {
    key: 'payment',
    label: 'Thanh toán & sổ',
    description: 'Thu tiền mặt, VNPay, ghi sổ kép và đối soát cuối ngày.',
    Icon: CreditCard,
    floatDelay: 0.6,
    flowDuration: 3.1,
    flowDelay: -1.5,
  },
  {
    key: 'staff',
    label: 'Nhân viên & ca két',
    description: 'Phân quyền theo chi nhánh, mở và chốt ca két minh bạch.',
    Icon: Users,
    floatDelay: 1.2,
    flowDuration: 2.8,
    flowDelay: -0.9,
  },
  {
    key: 'loyalty',
    label: 'Khách hàng & ưu đãi',
    description: 'Hồ sơ khách hàng, tích điểm, voucher và chiến dịch CSKH.',
    Icon: Gift,
    floatDelay: 1.8,
    flowDuration: 3.3,
    flowDelay: -2.1,
  },
  {
    key: 'analytics',
    label: 'Báo cáo',
    description: 'Doanh thu, giá vốn, hao hụt và hiệu suất bán hàng theo kỳ.',
    Icon: BarChart3,
    floatDelay: 2.4,
    flowDuration: 2.6,
    flowDelay: -1.1,
  },
  {
    key: 'inventory',
    label: 'Kho & nguyên liệu',
    description: 'Định lượng theo món, tồn kho, kiểm kê và nhập nhà cung cấp.',
    Icon: Package,
    floatDelay: 3.0,
    flowDuration: 3.0,
    flowDelay: -2.4,
  },
  {
    key: 'reservation',
    label: 'Đặt bàn & cọc',
    description: 'Sơ đồ bàn trực quan, giữ chỗ trước và quản lý tiền cọc.',
    Icon: CalendarCheck2,
    floatDelay: 3.6,
    flowDuration: 2.9,
    flowDelay: -0.7,
  },
  {
    key: 'ordering',
    label: 'Gọi món QR',
    description: 'Khách quét mã tại bàn, gọi món và theo dõi trạng thái trực tiếp.',
    Icon: QrCode,
    floatDelay: 4.2,
    flowDuration: 2.5,
    flowDelay: -1.8,
  },
]

export const ECOSYSTEM_MODULES: EcosystemModule[] = MODULE_SEEDS.map((seed, index) => {
  const angleDeg = -90 + index * (360 / MODULE_SEEDS.length)
  const rad = (angleDeg * Math.PI) / 180
  const left = 50 + ECOSYSTEM_RING_RADIUS_PERCENT * Math.cos(rad)
  const top = 50 + ECOSYSTEM_RING_RADIUS_PERCENT * Math.sin(rad)
  /**
   * Banner đặt ngược hướng tâm: icon ở nửa trên → banner phía trên, nửa dưới → phía dưới.
   *
   * Nhờ vậy banner không bao giờ đè khối trung tâm; khoảng trống phía ngoài (91px ở bán kính 32%) đủ
   * cho một banner hai dòng.
   */
  const placement: EcosystemModule['banner']['placement'] = Math.sin(rad) < 0 ? 'top' : 'bottom'

  return {
    ...seed,
    angleDeg,
    left: Number(left.toFixed(2)),
    top: Number(top.toFixed(2)),
    banner: { placement },
  }
})

/** Chuỗi spotlight luân phiên theo chiều vận hành thực tế của nhà hàng. */
export const WORKFLOW: EcosystemModuleKey[] = [
  'reservation',
  'ordering',
  'kitchen',
  'inventory',
  'payment',
  'loyalty',
  'staff',
  'analytics',
]

export const WORKFLOW_DURATION = 11.2
export const WORKFLOW_GAP = 2.4

/**
 * Nhịp quay của vành icon.
 *
 * `WORKFLOW_SPIN_MS` là thời gian vành đi hết MỘT cung (một icon). Cả vòng vành = SPIN × 8. Con số 720ms
 * cộng với 2200ms dừng cho nhịp ~2,9s mỗi icon: đủ lâu để đọc banner, đủ nhanh để vẫn thấy hệ đang chạy.
 */
export const WORKFLOW_SPIN_MS = 720

/** Thời gian vành DỪNG ở mỗi icon (2–3s theo yêu cầu). */
export const WORKFLOW_DWELL_MS = 2200
