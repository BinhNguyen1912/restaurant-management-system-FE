import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ClipboardList,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';
import type { SystemTab } from '../sections';
import {
  MockAvatar,
  MockEmptyBar,
  MockMetric,
  MockSectionTitle,
  MockStatus,
} from './ui';

type PanelId = SystemTab['id'];

export function SystemPanelContent({ id }: { id: PanelId }) {
  switch (id) {
    case 'operations':
      return <OperationsPanel />;
    case 'finance':
      return <FinancePanel />;
    case 'inventory':
      return <InventoryPanel />;
    case 'customer':
      return <CustomerPanel />;
    case 'management':
      return <ManagementPanel />;
  }
}

function PanelHeading({
  kicker,
  title,
  status,
}: {
  kicker: string;
  title: string;
  status: string;
}) {
  return (
    <div className="suite-panel-heading">
      <div>
        <span>{kicker}</span>
        <h4>{title}</h4>
      </div>
      <MockStatus tone="green">{status}</MockStatus>
    </div>
  );
}

function OperationsPanel() {
  return (
    <div className="suite-screen suite-operations">
      <PanelHeading
        kicker="ĐƠN HÀNG & PHỤC VỤ"
        title="Tổng quan ca chiều"
        status="Đang hoạt động"
      />
      <div className="suite-metrics">
        <MockMetric label="Chờ nhận" value="02" note="Đơn mới" tone="amber" />
        <MockMetric
          label="Đang chế biến"
          value="01"
          note="Bếp nóng"
          tone="blue"
        />
        <MockMetric
          label="Sẵn sàng"
          value="01"
          note="Chờ phục vụ"
          tone="green"
        />
      </div>
      <div className="suite-content-heading">
        <MockSectionTitle trailing="Cập nhật vừa xong">
          Luồng đơn hàng
        </MockSectionTitle>
      </div>
      <div className="suite-order-flow">
        <div className="suite-flow-step is-done">
          <span className="suite-flow-icon">
            <ClipboardList size={13} aria-hidden="true" />
          </span>
          <div>
            <strong>Khách gửi đơn</strong>
            <small>Bàn 07 · 12:48</small>
          </div>
          <MockStatus tone="green">Đã nhận</MockStatus>
        </div>
        <div className="suite-flow-connector" />
        <div className="suite-flow-step is-current">
          <span className="suite-flow-icon">
            <PackageCheck size={13} aria-hidden="true" />
          </span>
          <div>
            <strong>Bếp đang chế biến</strong>
            <small>Phở bò đặc biệt × 2</small>
          </div>
          <MockStatus tone="blue">Đang làm</MockStatus>
        </div>
        <div className="suite-flow-connector" />
        <div className="suite-flow-step">
          <span className="suite-flow-icon">
            <Check size={13} aria-hidden="true" />
          </span>
          <div>
            <strong>Phục vụ lên món</strong>
            <small>Đồng bộ trạng thái tại bàn</small>
          </div>
          <MockStatus>Tiếp theo</MockStatus>
        </div>
      </div>
      <div className="suite-order-detail">
        <MockSectionTitle trailing="Bàn 07 · Đơn #1048">
          Món trong đơn
        </MockSectionTitle>
        <div>
          <span>
            Phở bò đặc biệt <b>× 2</b>
          </span>
          <MockStatus tone="blue">Đang làm</MockStatus>
        </div>
        <div>
          <span>
            Trà đào <b>× 2</b>
          </span>
          <MockStatus tone="green">Sẵn sàng</MockStatus>
        </div>
      </div>
    </div>
  );
}

function FinancePanel() {
  return (
    <div className="suite-screen suite-finance">
      <PanelHeading
        kicker="CA KÉT & DÒNG TIỀN"
        title="Từ giao dịch đến sổ cái"
        status="Đang mở"
      />
      <div className="suite-finance-balance">
        <div>
          <span>Số dư cuối ca dự kiến</span>
          <strong>18.420.000 ₫</strong>
        </div>
        <div className="suite-balance-divider" />
        <div>
          <span>Tiền đầu ca</span>
          <strong>2.000.000 ₫</strong>
        </div>
      </div>
      <div className="suite-content-heading">
        <MockSectionTitle trailing="Xem toàn bộ">
          Giao dịch gần đây
        </MockSectionTitle>
      </div>
      <div className="suite-transaction-list">
        <Transaction
          icon="in"
          title="Hóa đơn Bàn 07"
          detail="Đơn hàng · 12:48"
          amount="+420.000 ₫"
          status="Đã thu"
        />
        <Transaction
          icon="out"
          title="Chi nguyên liệu"
          detail="Phiếu chi · 13:02"
          amount="−680.000 ₫"
          status="Phiếu chi"
        />
        <Transaction
          icon="check"
          title="Sổ cái & đối soát"
          detail="Tự động · 14:00"
          amount="Đã khớp"
          status="Hoàn tất"
        />
      </div>
    </div>
  );
}

function Transaction({
  icon,
  title,
  detail,
  amount,
  status,
}: {
  icon: 'in' | 'out' | 'check';
  title: string;
  detail: string;
  amount: string;
  status: string;
}) {
  const Icon =
    icon === 'in' ? ArrowDownRight : icon === 'out' ? ArrowUpRight : Check;
  return (
    <div className="suite-transaction">
      <span className={`suite-transaction-icon is-${icon}`}>
        <Icon size={13} aria-hidden="true" />
      </span>
      <span className="suite-transaction-copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <strong className={`suite-transaction-amount is-${icon}`}>
        {amount}
      </strong>
      <MockStatus tone={icon === 'check' ? 'green' : 'neutral'}>
        {status}
      </MockStatus>
    </div>
  );
}

function InventoryPanel() {
  return (
    <div className="suite-screen suite-inventory">
      <PanelHeading
        kicker="KHO & NHÀ CUNG CẤP"
        title="Nguyên liệu trong ca"
        status="Hôm nay"
      />
      <div className="suite-inventory-list">
        <InventoryRow
          name="Thịt bò"
          amount="68%"
          value="68%"
          tone="blue"
          note="Còn đủ dùng"
        />
        <InventoryRow
          name="Rau thơm"
          amount="32%"
          value="32%"
          tone="amber"
          note="Cần theo dõi"
        />
        <InventoryRow
          name="Trà đào"
          amount="84%"
          value="84%"
          tone="green"
          note="Ổn định"
        />
      </div>
      <div className="suite-inventory-footer">
        <div>
          <span className="suite-footer-icon">
            <ReceiptText size={14} aria-hidden="true" />
          </span>
          <span>
            <strong>Phiếu nhập nguyên liệu</strong>
            <small>Đang chờ duyệt</small>
          </span>
          <MockStatus tone="amber">Chờ duyệt</MockStatus>
        </div>
        <div>
          <span className="suite-footer-icon is-green">
            <PackageCheck size={14} aria-hidden="true" />
          </span>
          <span>
            <strong>Định lượng theo món bán</strong>
            <small>Theo dõi theo ca</small>
          </span>
          <MockStatus tone="green">Đang theo dõi</MockStatus>
        </div>
      </div>
    </div>
  );
}

function InventoryRow({
  name,
  amount,
  value,
  tone,
  note,
}: {
  name: string;
  amount: string;
  value: string;
  tone: 'blue' | 'amber' | 'green';
  note: string;
}) {
  return (
    <div className="suite-inventory-row">
      <div className="suite-inventory-label">
        <strong>{name}</strong>
        <span>{note}</span>
      </div>
      <MockEmptyBar value={value} tone={tone} />
      <b className={`is-${tone}`}>{amount}</b>
    </div>
  );
}

function CustomerPanel() {
  return (
    <div className="suite-screen suite-customers">
      <PanelHeading
        kicker="KHÁCH HÀNG & TĂNG TRƯỞNG"
        title="Khách quay lại"
        status="Tuần này"
      />
      <div className="suite-loyalty-card">
        <MockAvatar initials="AN" tone="blue" />
        <div>
          <strong>Nguyễn An</strong>
          <small>8 lần ghé · lần cuối hôm nay</small>
        </div>
        <MockStatus tone="green">Thân thiết</MockStatus>
      </div>
      <div className="suite-loyalty-detail">
        <div>
          <span>Hồ sơ</span>
          <strong>Lịch sử ghé được lưu</strong>
        </div>
        <div>
          <span>Ưu đãi</span>
          <strong>Voucher theo nhóm khách</strong>
        </div>
      </div>
      <div className="suite-campaign-row">
        <span className="suite-campaign-mark">Q</span>
        <span>
          <strong>Chiến dịch mời quay lại</strong>
          <small>Gửi đúng nhóm khách hàng</small>
        </span>
        <MockStatus tone="blue">Đã tạo</MockStatus>
      </div>
    </div>
  );
}

function ManagementPanel() {
  return (
    <div className="suite-screen suite-management">
      <PanelHeading
        kicker="ĐIỀU HÀNH HỆ THỐNG"
        title="Toàn cảnh nhiều chi nhánh"
        status="Hôm nay"
      />
      <div className="suite-branch-heading">
        <MockSectionTitle trailing="3 chi nhánh">
          Doanh thu theo địa điểm
        </MockSectionTitle>
      </div>
      <div className="suite-branch-list">
        <BranchRow name="Quận 1" revenue="12,4 tr" width="92%" tone="blue" />
        <BranchRow name="Thảo Điền" revenue="9,8 tr" width="72%" tone="green" />
        <BranchRow name="Quận 7" revenue="7,2 tr" width="54%" tone="amber" />
      </div>
      <div className="suite-management-footer">
        <div>
          <ShieldCheck size={14} aria-hidden="true" />
          <span>
            <strong>Phân quyền theo vai trò</strong>
            <small>Đang áp dụng</small>
          </span>
          <MockStatus tone="green">Bảo vệ</MockStatus>
        </div>
        <div>
          <ClipboardList size={14} aria-hidden="true" />
          <span>
            <strong>Nhật ký thao tác</strong>
            <small>Truy xuất được</small>
          </span>
          <MockStatus>Đã ghi nhận</MockStatus>
        </div>
      </div>
    </div>
  );
}

function BranchRow({
  name,
  revenue,
  width,
  tone,
}: {
  name: string;
  revenue: string;
  width: string;
  tone: 'blue' | 'green' | 'amber';
}) {
  return (
    <div className="suite-branch-row">
      <strong>{name}</strong>
      <span className="suite-branch-track">
        <i className={`is-${tone}`} style={{ width }} />
      </span>
      <b>{revenue}</b>
    </div>
  );
}
