import { ClosingPreview } from './mockups/closing-preview';

/**
 * Khối CTA cuối trang. Bản xem trước sản phẩm dùng chung component và ngôn ngữ
 * giao diện với các màn hình minh họa phía trên.
 */
export function ClosingSection() {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <div className="wrap closing-panel">
        <div className="closing-copy">
          <span className="eyebrow">Sản phẩm đang chạy</span>
          <h2 className="display" id="closing-title">
            Tự mình đi qua
            <br />
            một ca vận hành.
          </h2>
          <p>
            Mở Qrder để xem các màn hình thật, từ đơn hàng đến ca két, kho và
            báo cáo.
          </p>
          <div className="closing-actions">
            <a
              className="closing-primary"
              href="/auth/login"
              target="_blank"
              rel="noopener"
            >
              Mở bản demo Qrder <span aria-hidden="true">↗</span>
            </a>
            <a className="closing-secondary" href="#workflow">
              Xem lại cách hoạt động
            </a>
          </div>
        </div>
        <div className="closing-visual" aria-hidden="true">
          <ClosingPreview />
        </div>
      </div>
    </section>
  );
}
