import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock3,
  Send,
} from 'lucide-react';
import {
  MockAvatar,
  MockMetric,
  MockPageHeader,
  MockSectionTitle,
  MockStatus,
  MockWorkspace,
} from './ui';

export function KitchenScreen() {
  return (
    <MockWorkspace
      section="Đơn hàng & bếp"
      activeNav="orders"
      className="mock-product-kitchen"
    >
      <MockPageHeader
        title="Đơn bếp hôm nay"
        subtitle="Ca chiều · Cập nhật trực tiếp"
        status={<MockStatus tone="green">Đang hoạt động</MockStatus>}
      />
      <div className="mock-metric-row">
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
      <div className="mock-board-heading">
        <MockSectionTitle trailing="4 đơn trong ca">
          Hàng đợi bếp
        </MockSectionTitle>
        <span className="mock-board-clock">
          <Clock3 size={11} aria-hidden="true" /> 12:48
        </span>
      </div>
      <div className="mock-kitchen-columns">
        <KitchenColumn title="Chờ làm" count="02" tone="amber">
          <KitchenTicket
            table="Bàn 07"
            time="12:48"
            items="Phở bò đặc biệt"
            quantity="× 2"
            status="Mới"
            tone="amber"
          />
          <KitchenTicket
            table="Bàn 12"
            time="12:49"
            items="Bún chả Hà Nội"
            quantity="× 1"
            status="Mới"
            tone="amber"
          />
        </KitchenColumn>
        <KitchenColumn title="Đang làm" count="01" tone="blue">
          <KitchenTicket
            table="Bàn 04"
            time="12:42"
            items="Cơm tấm sườn"
            quantity="× 2"
            status="Đang nấu"
            tone="blue"
          />
        </KitchenColumn>
        <KitchenColumn title="Hoàn tất" count="01" tone="green">
          <KitchenTicket
            table="Bàn 02"
            time="12:36"
            items="Trà đào"
            quantity="× 2"
            status="Sẵn sàng"
            tone="green"
          />
        </KitchenColumn>
      </div>
      <div className="mock-screen-foot">
        <span className="mock-live-dot" /> Đơn từ QR và quầy được đồng bộ
        <span className="mock-foot-arrow">
          <Send size={11} aria-hidden="true" /> Bếp trung tâm
        </span>
      </div>
    </MockWorkspace>
  );
}

function KitchenColumn({
  title,
  count,
  tone,
  children,
}: {
  title: string;
  count: string;
  tone: 'amber' | 'blue' | 'green';
  children: React.ReactNode;
}) {
  return (
    <section className={`mock-kitchen-column is-${tone}`}>
      <div className="mock-kitchen-column-head">
        <span>
          <i /> {title}
        </span>
        <b>{count}</b>
      </div>
      <div className="mock-kitchen-ticket-list">{children}</div>
    </section>
  );
}

function KitchenTicket({
  table,
  time,
  items,
  quantity,
  status,
  tone,
}: {
  table: string;
  time: string;
  items: string;
  quantity: string;
  status: string;
  tone: 'amber' | 'blue' | 'green';
}) {
  return (
    <article className="mock-kitchen-ticket">
      <div className="mock-ticket-meta">
        <strong>{table}</strong>
        <span>
          <Clock3 size={10} aria-hidden="true" /> {time}
        </span>
      </div>
      <div className="mock-ticket-item">
        <span>{items}</span>
        <b>{quantity}</b>
      </div>
      <div className="mock-ticket-bottom">
        <MockStatus tone={tone}>{status}</MockStatus>
        {tone === 'green' ? (
          <Check size={12} aria-hidden="true" />
        ) : (
          <span className="mock-ticket-line" />
        )}
      </div>
    </article>
  );
}

export function FinanceScreen() {
  return (
    <MockWorkspace
      section="Ca két & dòng tiền"
      activeNav="finance"
      className="mock-product-finance"
    >
      <MockPageHeader
        title="Dòng tiền trong ca"
        subtitle="Mọi khoản thu chi, cùng một sổ đối soát"
        status={<MockStatus tone="green">Ca đang mở</MockStatus>}
      />
      <section
        className="mock-finance-balance"
        aria-label="Số dư dự kiến cuối ca"
      >
        <div>
          <span className="mock-overline">Số dư cuối ca dự kiến</span>
          <strong>
            18.420.000 <small>₫</small>
          </strong>
          <span className="mock-balance-note">
            <Check size={11} aria-hidden="true" /> Theo dõi từ giao dịch gốc
          </span>
        </div>
        <div className="mock-balance-side">
          <span>Đầu ca</span>
          <strong>2.000.000 ₫</strong>
          <span>Nhân viên xác nhận</span>
        </div>
      </section>
      <div className="mock-ledger-title">
        <MockSectionTitle trailing="Hôm nay · 3 giao dịch">
          Sổ giao dịch
        </MockSectionTitle>
      </div>
      <div className="mock-ledger-table">
        <div className="mock-ledger-head">
          <span>Giao dịch</span>
          <span>Thời gian</span>
          <span>Số tiền</span>
          <span>Trạng thái</span>
        </div>
        <LedgerRow
          title="Hóa đơn Bàn 07"
          detail="Đơn hàng · QR tại bàn"
          time="12:48"
          amount="+420.000 ₫"
          direction="in"
          status="Đã thu"
        />
        <LedgerRow
          title="Chi nguyên liệu"
          detail="Phiếu chi · Bếp"
          time="13:02"
          amount="−680.000 ₫"
          direction="out"
          status="Đã ghi sổ"
        />
        <LedgerRow
          title="Đối soát ca"
          detail="Sổ cái · Tự động"
          time="14:00"
          amount="Đã khớp"
          direction="check"
          status="Hoàn tất"
        />
      </div>
      <div className="mock-screen-foot">
        <span>Hóa đơn</span>
        <i />
        <span>Phiếu thu / chi</span>
        <i />
        <span>Sổ cái</span>
        <i />
        <strong>Đối soát</strong>
      </div>
    </MockWorkspace>
  );
}

function LedgerRow({
  title,
  detail,
  time,
  amount,
  direction,
  status,
}: {
  title: string;
  detail: string;
  time: string;
  amount: string;
  direction: 'in' | 'out' | 'check';
  status: string;
}) {
  const Icon =
    direction === 'in'
      ? ArrowDownRight
      : direction === 'out'
        ? ArrowUpRight
        : Check;
  return (
    <div className="mock-ledger-row">
      <span className={`mock-ledger-icon is-${direction}`}>
        <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span className="mock-ledger-description">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <span className="mock-ledger-time">{time}</span>
      <strong className={`mock-ledger-amount is-${direction}`}>{amount}</strong>
      <MockStatus tone={direction === 'check' ? 'green' : 'neutral'}>
        {status}
      </MockStatus>
    </div>
  );
}

export function CustomerScreen() {
  return (
    <MockWorkspace
      section="Khách hàng"
      activeNav="customers"
      className="mock-product-customer"
    >
      <MockPageHeader
        title="Khách hàng thân thiết"
        subtitle="Hồ sơ và lịch sử ghé thăm"
        status={<MockStatus tone="blue">Hồ sơ gần đây</MockStatus>}
      />
      <div className="mock-customer-summary">
        <div className="mock-customer-feature">
          <div className="mock-customer-feature-head">
            <span className="mock-overline">Khách quay lại gần đây</span>
            <MockStatus tone="green">Thân thiết</MockStatus>
          </div>
          <div className="mock-customer-profile">
            <MockAvatar initials="AN" tone="blue" />
            <div>
              <strong>Nguyễn An</strong>
              <span>8 lần ghé · lần cuối hôm nay</span>
            </div>
            <span className="mock-customer-chevron">›</span>
          </div>
          <div className="mock-customer-visits" aria-label="Lịch sử ghé thăm">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <b />
            <span>8 lần ghé thăm</span>
          </div>
        </div>
        <aside className="mock-campaign-card">
          <span className="mock-campaign-icon">
            <Send size={14} aria-hidden="true" />
          </span>
          <span className="mock-overline">Chăm sóc khách hàng</span>
          <strong>Mời khách quay lại</strong>
          <p>Gửi ưu đãi đúng nhóm, đúng thời điểm.</p>
          <div className="mock-campaign-foot">
            <span className="mock-live-dot" /> Cá nhân hóa theo lịch sử ghé
          </div>
        </aside>
      </div>
      <MockSectionTitle trailing="3 hồ sơ">Hoạt động gần đây</MockSectionTitle>
      <div className="mock-customer-list">
        <CustomerRow
          initials="AN"
          name="Nguyễn An"
          detail="8 lần ghé · hôm nay"
          tag="Thân thiết"
          tone="blue"
        />
        <CustomerRow
          initials="HL"
          name="Hoàng Linh"
          detail="3 lần ghé · tuần này"
          tag="Đang hoạt động"
          tone="amber"
        />
        <CustomerRow
          initials="MT"
          name="Minh Thư"
          detail="6 lần ghé · tháng này"
          tag="Thân thiết"
          tone="green"
        />
      </div>
    </MockWorkspace>
  );
}

function CustomerRow({
  initials,
  name,
  detail,
  tag,
  tone,
}: {
  initials: string;
  name: string;
  detail: string;
  tag: string;
  tone: 'blue' | 'amber' | 'green';
}) {
  return (
    <div className="mock-customer-row">
      <MockAvatar
        initials={initials}
        tone={tone === 'amber' ? 'amber' : tone === 'green' ? 'green' : 'blue'}
      />
      <strong>{name}</strong>
      <span>{detail}</span>
      <MockStatus tone={tone === 'amber' ? 'amber' : 'green'}>{tag}</MockStatus>
    </div>
  );
}
