'use client';

import { productRows } from './sections';
import {
  CustomerScreen,
  FinanceScreen,
  KitchenScreen,
} from './mockups/product-screens';

/**
 * Ba màn hình sản phẩm minh họa cho khu "Một ca phục vụ".
 *
 * Giao diện bên trong được ghép từ các component ở `mockups/`; CSS của từng màn
 * hình vẫn giữ chuyển động tinh tế và độ nghiêng theo con trỏ trên desktop.
 */
export function ProductShowcase() {
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty(
      '--tilt-x',
      `${(x * 3).toFixed(2)}deg`,
    );
    event.currentTarget.style.setProperty(
      '--tilt-y',
      `${(-y * 2).toFixed(2)}deg`,
    );
  };

  const onPointerLeave = (event: React.PointerEvent<HTMLElement>) => {
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  };

  return (
    <section className="showcase" id="product">
      <div className="wrap">
        <div className="showcase-intro">
          <span className="eyebrow">Sản phẩm trong từng thao tác</span>
          <h2 className="display">
            Một ca phục vụ.
            <br />
            <span>Toàn bộ hệ thống chuyển động.</span>
          </h2>
          <p>
            Xem từng lớp để thấy đơn hàng, dòng tiền và khách hàng được kết nối
            trong Qrder.
          </p>
        </div>

        {productRows.map((row) => (
          <article
            key={row.id}
            className={`show-row ${row.flip ? 'flip' : ''} show-row-${row.id}`}
          >
            <div
              className={`show-visual${row.visualModifier ? ` ${row.visualModifier}` : ''} ${row.id} product-scene`}
              aria-label={row.ariaLabel}
              onPointerMove={onPointerMove}
              onPointerLeave={onPointerLeave}
            >
              {row.id === 'kitchen' && <KitchenScreen />}
              {row.id === 'finance' && <FinanceScreen />}
              {row.id === 'crm' && <CustomerScreen />}
            </div>
            <div className="show-copy">
              <div className="show-copy-kicker">
                <span className="show-scene-number">{row.sceneNumber}</span>
                <span className="eyebrow">{row.eyebrow}</span>
              </div>
              <h3>{row.title}</h3>
              <p className="lead">{row.lead}</p>
              <ul
                className={`feature-tags ${row.id === 'finance' ? 'finance-tags' : ''}`}
              >
                {row.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              {row.id === 'finance' && (
                <div className="flow-note">
                  <span className="flow-note-line" />
                  Hóa đơn → Phiếu thu/chi → Sổ cái → Đối soát
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
