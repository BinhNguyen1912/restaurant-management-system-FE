import type { ReactNode } from 'react';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  UsersRound,
  WalletCards,
} from 'lucide-react';

const navigation = [
  { id: 'overview', label: 'Tổng quan', Icon: LayoutDashboard },
  { id: 'orders', label: 'Đơn hàng', Icon: ClipboardList },
  { id: 'inventory', label: 'Kho', Icon: Boxes },
  { id: 'finance', label: 'Dòng tiền', Icon: WalletCards },
  { id: 'customers', label: 'Khách hàng', Icon: UsersRound },
  { id: 'reports', label: 'Báo cáo', Icon: BarChart3 },
] as const;

export type MockNavId = (typeof navigation)[number]['id'];

export function MockWorkspace({
  children,
  section,
  activeNav = 'overview',
  branch = 'Chi nhánh Quận 1',
  className = '',
}: {
  children: ReactNode;
  section: string;
  activeNav?: MockNavId;
  branch?: string;
  className?: string;
}) {
  return (
    <div className={`mock-workspace ${className}`}>
      <aside className="mock-sidebar" aria-label="Điều hướng minh họa">
        <div className="mock-brand" aria-label="Qrder">
          <span>Q</span>
        </div>
        <div className="mock-nav">
          {navigation.map(({ id, label, Icon }) => (
            <span
              key={id}
              className={`mock-nav-item${activeNav === id ? ' is-active' : ''}`}
              title={label}
              aria-hidden="true"
            >
              <Icon size={15} strokeWidth={1.8} />
            </span>
          ))}
        </div>
        <span className="mock-sidebar-avatar" aria-hidden="true">
          AN
        </span>
      </aside>

      <div className="mock-workspace-main">
        <header className="mock-topbar">
          <div className="mock-breadcrumb">
            <strong>Qrder</strong>
            <span aria-hidden="true">/</span>
            <span>{section}</span>
          </div>
          <div className="mock-topbar-meta">
            <span className="mock-branch">
              <span className="mock-branch-dot" />
              {branch}
            </span>
            <span className="mock-user-avatar" aria-hidden="true">
              AN
            </span>
          </div>
        </header>
        <div className="mock-workspace-content">{children}</div>
      </div>
    </div>
  );
}

export function MockPageHeader({
  title,
  subtitle,
  status,
}: {
  title: string;
  subtitle?: string;
  status?: ReactNode;
}) {
  return (
    <div className="mock-page-header">
      <div>
        <h4>{title}</h4>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {status && <div className="mock-page-header-status">{status}</div>}
    </div>
  );
}

export function MockStatus({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'blue' | 'green' | 'amber' | 'red';
}) {
  return <span className={`mock-status is-${tone}`}>{children}</span>;
}

export function MockMetric({
  label,
  value,
  note,
  tone = 'blue',
}: {
  label: string;
  value: string;
  note?: string;
  tone?: 'blue' | 'green' | 'amber' | 'neutral';
}) {
  return (
    <div className={`mock-metric is-${tone}`}>
      <span className="mock-metric-label">{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export function MockSectionTitle({
  children,
  trailing,
}: {
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className="mock-section-title">
      <strong>{children}</strong>
      {trailing && <span>{trailing}</span>}
    </div>
  );
}

export function MockAvatar({
  initials,
  tone = 'blue',
}: {
  initials: string;
  tone?: 'blue' | 'green' | 'amber' | 'rose';
}) {
  return (
    <span className={`mock-avatar is-${tone}`} aria-hidden="true">
      {initials}
    </span>
  );
}

export function MockEmptyBar({
  value,
  tone = 'blue',
}: {
  value: string;
  tone?: string;
}) {
  return (
    <span className="mock-progress-track" aria-label={`${value} mức tồn`}>
      <span
        className={`mock-progress-fill is-${tone}`}
        style={{ width: value }}
      />
    </span>
  );
}
