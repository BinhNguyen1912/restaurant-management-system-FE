import { ArrowRight, Check, Clock3 } from 'lucide-react';
import {
  MockMetric,
  MockPageHeader,
  MockSectionTitle,
  MockStatus,
  MockWorkspace,
} from './ui';

export function ClosingPreview() {
  return (
    <MockWorkspace
      section="Báo cáo"
      activeNav="reports"
      branch="Chi nhánh Quận 1"
      className="mock-closing-workspace"
    >
      <div className="closing-preview-content">
        <MockPageHeader
          title="Tình hình hôm nay"
          subtitle="Ca chiều · Toàn bộ hoạt động trong một nơi"
          status={<MockStatus tone="green">Đang mở</MockStatus>}
        />
        <div className="closing-preview-metrics">
          <MockMetric
            label="Đơn hàng"
            value="34"
            note="Trong hôm nay"
            tone="blue"
          />
          <MockMetric
            label="Bàn phục vụ"
            value="18"
            note="Trong ca"
            tone="green"
          />
          <MockMetric
            label="Doanh thu"
            value="12,4 tr"
            note="Chi nhánh Quận 1"
            tone="amber"
          />
        </div>
        <MockSectionTitle trailing="Đồng bộ trực tiếp">
          Một luồng vận hành
        </MockSectionTitle>
        <div className="closing-preview-flow">
          <FlowStep label="Khách" detail="Đơn hàng" tone="blue" />
          <ArrowRight size={12} aria-hidden="true" />
          <FlowStep label="Bếp" detail="Chế biến" tone="amber" />
          <ArrowRight size={12} aria-hidden="true" />
          <FlowStep label="Thu ngân" detail="Thanh toán" tone="green" />
          <ArrowRight size={12} aria-hidden="true" />
          <FlowStep label="Quản lý" detail="Báo cáo" tone="blue" />
        </div>
        <div className="closing-preview-foot">
          <span>
            <Clock3 size={11} aria-hidden="true" /> Cập nhật trong ca
          </span>
          <span>
            <Check size={11} aria-hidden="true" /> Dữ liệu đã đồng bộ
          </span>
        </div>
      </div>
    </MockWorkspace>
  );
}

function FlowStep({
  label,
  detail,
  tone,
}: {
  label: string;
  detail: string;
  tone: 'blue' | 'amber' | 'green';
}) {
  return (
    <div className={`closing-flow-step is-${tone}`}>
      <span className="closing-flow-dot" />
      <strong>{label}</strong>
      <small>{detail}</small>
    </div>
  );
}
