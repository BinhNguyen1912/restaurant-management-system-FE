'use client';

import { useState } from 'react';
import { systemTabs, type SystemTab } from './sections';
import { SystemPanelContent } from './mockups/system-screens';
import { MockWorkspace, type MockNavId } from './mockups/ui';

const tabNavigation: Record<SystemTab['id'], MockNavId> = {
  operations: 'orders',
  finance: 'finance',
  inventory: 'inventory',
  customer: 'customers',
  management: 'overview',
};

/**
 * Bản đồ sản phẩm với năm góc nhìn trên cùng một hệ thống Qrder.
 * Tab giữ nguyên điều khiển bàn phím; nội dung màn hình được ghép từ các UI
 * component nhỏ trong `mockups/` để thống nhất với ba mô phỏng sản phẩm phía trên.
 */
export function SystemSuite() {
  const [selected, setSelected] = useState(0);
  const tabs = systemTabs;

  const move = (index: number, focus: boolean) => {
    const last = tabs.length - 1;
    const next = index < 0 ? last : index > last ? 0 : index;
    setSelected(next);
    if (focus) document.getElementById(`sys-tab-${tabs[next].id}`)?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(index + 1, true);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(index - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      move(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      move(last, true);
    }
  };

  const current = tabs[selected];

  return (
    <section
      className="system-suite"
      id="capabilities"
      aria-labelledby="system-title"
    >
      <div className="wrap">
        <div className="system-head">
          <span className="eyebrow">Bản đồ sản phẩm</span>
          <h2 className="display" id="system-title">
            Cùng một Qrder.
            <br />
            <span>Mỗi bộ phận một góc nhìn.</span>
          </h2>
          <p>
            Chọn một nhóm công việc để thấy các màn hình và dữ liệu nối với nhau
            trong một ca vận hành.
          </p>
        </div>
        <div className="system-layout">
          <div
            className="system-rail"
            role="tablist"
            aria-label="Nhóm sản phẩm Qrder"
          >
            {tabs.map((tab, index) => (
              <button
                key={tab.id}
                className="system-tab"
                id={`sys-tab-${tab.id}`}
                role="tab"
                aria-controls={`sys-panel-${tab.id}`}
                aria-selected={index === selected}
                tabIndex={index === selected ? 0 : -1}
                type="button"
                data-system={index}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span className="sys-num">{tab.num}</span>
                <span className="sys-tab-copy">
                  <strong>{tab.title}</strong>
                  <small>{tab.sub}</small>
                </span>
                <span className="sys-arrow" aria-hidden="true">
                  ↗
                </span>
              </button>
            ))}
          </div>

          <div className="system-stage" data-system={selected}>
            <div className="system-device">
              <MockWorkspace
                section="Trung tâm vận hành"
                activeNav={tabNavigation[current.id]}
                className="mock-system-workspace"
              >
                {tabs.map((tab, index) => (
                  <div
                    key={tab.id}
                    className="system-panel"
                    id={`sys-panel-${tab.id}`}
                    role="tabpanel"
                    aria-labelledby={`sys-tab-${tab.id}`}
                    hidden={index !== selected}
                  >
                    <SystemPanelContent id={tab.id} />
                  </div>
                ))}
              </MockWorkspace>
            </div>
            <div className="system-stage-summary" aria-live="polite">
              <span className="mock-live-dot" />
              <span className="system-summary-copy">
                <strong>{current.floatTitle}</strong>
                <small>{current.floatSub}</small>
              </span>
              <span className="system-stage-count">
                {String(selected + 1).padStart(2, '0')} / 05
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
