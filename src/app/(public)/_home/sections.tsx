import type { ReactNode } from 'react';
import {
  MicroGraphicKitchen,
  MicroGraphicManage,
  MicroGraphicOrder,
  MicroGraphicPayment,
} from './micro-graphics';

/**
 * Nội dung trang chủ, tách khỏi markup.
 *
 * Bản giao gắn cứng mọi câu vào HTML. Ở đây giữ nguyên từng câu nhưng đặt trong
 * một chỗ, để sau này nối vào `messages/*.json` (từ điển i18n của app) thì chỉ phải
 * sửa một tệp thay vì rải chuỗi khắp component.
 *
 * Cảnh báo giữ từ README của bản giao: **số liệu và tên màn hình dưới đây là minh
 * hoạ**, phải đối chiếu sản phẩm thật trước khi dùng trên trang chính.
 */

/**
 * Một nhãn phụ trên hình isometric.
 *
 * `right` không phải hệ quả của vị trí `-b`: bản giao gắn `.right` cho cả bảy nhãn
 * trừ `.payment-b`. Class này quyết định đường nối vẽ sang trái (xem
 * `.annotation.right:after`), nên phải khai báo từng nhãn chứ không suy ra.
 */
export type Annotation = {
  position: 'a' | 'b';
  text: string;
  right: boolean;
};

export type WorkflowStep = {
  id: 'order' | 'kitchen' | 'payment' | 'manage';
  tabKicker: string;
  tablabel: string;
  /** Chữ trên điểm nóng (`.zone`) và phần mô tả đầy đủ cho trình đọc màn hình. */
  zoneLabel: string;
  zoneAriaLabel: string;
  annotations: Annotation[];
  panelKicker: string;
  panelTitle: string;
  graphic: ReactNode;
};

export type ProductRow = {
  id: 'kitchen' | 'finance' | 'crm';
  sceneNumber: string;
  flip: boolean;
  /** Class màu nền của khung, ví dụ `sand` cho khu khách hàng. */
  visualModifier?: string;
  eyebrow: string;
  title: ReactNode;
  lead: string;
  tags: string[];
  ariaLabel: string;
};

export type SystemTab = {
  id: 'operations' | 'finance' | 'inventory' | 'customer' | 'management';
  num: string;
  title: string;
  sub: string;
  floatTitle: string;
  floatSub: string;
};

export type HomeSection = {
  id: string;
  eyebrow: string;
  title: ReactNode;
  lead: string;
  steps: WorkflowStep[];
};

export const workflow: HomeSection = {
  id: 'workflow',
  eyebrow: 'Xem cách hoạt động',
  title: 'Qrder vận hành ra sao?',
  lead: 'Chọn một bước. Xem việc gì đang diễn ra trong nhà hàng.',
  steps: [
    {
      id: 'order',
      tabKicker: '01 · Take orders',
      tablabel: 'Khách gọi món',
      zoneLabel: 'Gọi món',
      zoneAriaLabel: 'Xem bước khách gọi món',
      annotations: [
        { position: 'a', text: 'Nhận đơn tại quầy', right: false },
        { position: 'b', text: 'Khách gọi món tại bàn', right: true },
      ],
      panelKicker: '01 / GỌI MÓN',
      panelTitle: 'Quét QR. Đơn vào hệ thống.',
      graphic: <MicroGraphicOrder />,
    },
    {
      id: 'kitchen',
      tabKicker: '02 · Prep & serve',
      tablabel: 'Bếp & phục vụ',
      zoneLabel: 'Bếp',
      zoneAriaLabel: 'Xem bước bếp và phục vụ',
      annotations: [
        { position: 'a', text: 'Đơn vào màn hình bếp', right: false },
        { position: 'b', text: 'Sẵn sàng lên món', right: true },
      ],
      panelKicker: '02 / BẾP & PHỤC VỤ',
      panelTitle: 'Đơn tới bếp. Món đổi trạng thái.',
      graphic: <MicroGraphicKitchen />,
    },
    {
      id: 'payment',
      tabKicker: '03 · Dine & pay',
      tablabel: 'Thanh toán',
      zoneLabel: 'Thu ngân',
      zoneAriaLabel: 'Xem bước thanh toán',
      annotations: [
        { position: 'a', text: 'Chốt hoá đơn', right: false },
        { position: 'b', text: 'Ghi nhận ca két', right: false },
      ],
      panelKicker: '03 / THANH TOÁN',
      panelTitle: 'Chốt bill. Ghi nhận ca két.',
      graphic: <MicroGraphicPayment />,
    },
    {
      id: 'manage',
      tabKicker: '04 · Manage & grow',
      tablabel: 'Quản lý & tăng trưởng',
      zoneLabel: 'Quản lý',
      zoneAriaLabel: 'Xem bước quản lý và tăng trưởng',
      annotations: [
        { position: 'a', text: 'Xem doanh thu', right: false },
        { position: 'b', text: 'Kho & nguyên liệu', right: true },
      ],
      panelKicker: '04 / QUẢN LÝ',
      panelTitle: 'Doanh thu hiện ngay trên báo cáo.',
      graphic: <MicroGraphicManage />,
    },
  ],
};

export const productRows: ProductRow[] = [
  {
    id: 'kitchen',
    sceneNumber: '01',
    flip: false,
    eyebrow: 'Gọi món & bếp',
    title: (
      <>
        Đơn đi đúng nơi.
        <br />
        Đội ngũ làm đúng việc.
      </>
    ),
    lead: 'Khách quét QR, bếp nhận đơn, phục vụ biết món nào sẵn sàng. Cả ca chạy trên cùng một luồng.',
    tags: ['QR tại bàn', 'Hàng đợi bếp', 'Trạng thái món'],
    ariaLabel: 'Mô phỏng đơn gọi món đi từ điện thoại khách tới màn hình bếp',
  },
  {
    id: 'finance',
    sceneNumber: '02',
    flip: true,
    eyebrow: 'Ca két & dòng tiền',
    title: (
      <>
        Từ mở ca đến
        <br />
        đồng tiền cuối cùng.
      </>
    ),
    lead: 'Mỗi khoản thu, chi đều có điểm bắt đầu. Quản lý nhìn được số dư, đối soát ca và truy lại giao dịch gốc.',
    tags: ['Mở ca', 'Chi tiền', 'Sổ cái', 'Đối soát', 'Truy vết dòng tiền'],
    ariaLabel: 'Mô phỏng dòng tiền từ mở ca, chi tiền, sổ cái tới đối soát',
  },
  {
    id: 'crm',
    sceneNumber: '03',
    flip: false,
    visualModifier: 'sand',
    eyebrow: 'Khách hàng & tăng trưởng',
    title: (
      <>
        Biết ai đã đến.
        <br />
        Có lý do để họ quay lại.
      </>
    ),
    lead: 'Hồ sơ và lịch sử ghé thăm giúp nhà hàng gửi ưu đãi đúng người, đúng thời điểm.',
    tags: ['Hồ sơ khách', 'Lịch sử ghé', 'Voucher', 'Chiến dịch'],
    ariaLabel: 'Mô phỏng hồ sơ khách hàng, lịch sử ghé và ưu đãi quay lại',
  },
];

export const systemTabs: SystemTab[] = [
  {
    id: 'operations',
    num: '01',
    title: 'Đơn hàng & phục vụ',
    sub: 'Đặt bàn · QR · màn hình bếp',
    floatTitle: 'Một đơn. Nhiều người cùng thấy.',
    floatSub: 'Bàn → Bếp → Thu ngân',
  },
  {
    id: 'finance',
    num: '02',
    title: 'Ca két & dòng tiền',
    sub: 'Mở ca · chi tiền · sổ cái · đối soát',
    floatTitle: 'Truy lại từng khoản thu, chi.',
    floatSub: 'Hóa đơn → Sổ cái → Đối soát',
  },
  {
    id: 'inventory',
    num: '03',
    title: 'Kho & nhà cung cấp',
    sub: 'Định lượng · nhập hàng · kiểm kê',
    floatTitle: 'Kho theo sát từng món bán.',
    floatSub: 'Định lượng → Nhập hàng → Kiểm kê',
  },
  {
    id: 'customer',
    num: '04',
    title: 'Khách hàng & tăng trưởng',
    sub: 'Hồ sơ · voucher · chiến dịch',
    floatTitle: 'Nhớ khách để phục vụ tốt hơn.',
    floatSub: 'Lịch sử → Voucher → Quay lại',
  },
  {
    id: 'management',
    num: '05',
    title: 'Điều hành nhiều chi nhánh',
    sub: 'Phân quyền · nhật ký · báo cáo',
    floatTitle: 'Một nơi để nhìn toàn hệ thống.',
    floatSub: 'Chi nhánh → Phân quyền → Báo cáo',
  },
];
