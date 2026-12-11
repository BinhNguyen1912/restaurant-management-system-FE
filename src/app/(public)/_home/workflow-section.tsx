'use client';

/**
 * Khu "Qrder vận hành ra sao?": bốn bước, hai cách chọn (tab và điểm nóng trên
 * hình), một bảng chi tiết trượt theo bước đang chọn.
 *
 * Chép đúng hành vi của bản bàn giao:
 *  - tab giữ vai trò `role="tablist"`, mũi tên/Home/End di chuyển được;
 *  - thanh trượt (`.tab-glider`) đo lại theo tab đang chọn mỗi khi đổi bước,
 *    đổi kích thước cửa sổ hoặc font vừa tải xong;
 *  - panel không dùng `hidden` mà chuyển `aria-hidden`/`inert`, để hiệu ứng
 *    chuyển cảnh còn chạy (đổi `hidden` là mất transition);
 *  - `motion-ready` do trang bật sau khi mount, tránh nháy ở lần vẽ đầu.
 *
 * Các cặp `data-step` / `data-stage` phải giữ: bản giao dùng chúng làm selector
 * CSS (`.workflow-shell[data-step="0"] .annotation[data-stage="0"]`) để chỉ hiện
 * nhãn của bước đang chọn. Thiếu chúng thì cả tám nhãn hiện cùng lúc.
 */
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { workflow } from './sections';

export function WorkflowSection() {
  const [step, setStep] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const gliderRef = useRef<HTMLSpanElement>(null);
  const [gliderReady, setGliderReady] = useState(false);

  // Bản gốc luôn đo lại thanh trượt sau khi vẽ, sau khi font tải xong và mỗi lần resize.
  useEffect(() => {
    const position = () => {
      const tab = tabRefs.current[step];
      const glider = gliderRef.current;
      if (!tab || !glider) return;
      glider.style.width = `${tab.offsetWidth}px`;
      glider.style.height = `${tab.offsetHeight}px`;
      glider.style.transform = `translate3d(${tab.offsetLeft}px,${tab.offsetTop - 4}px,0)`;
    };

    const frame = requestAnimationFrame(() => {
      position();
      setGliderReady(true);
    });
    const onResize = () => position();
    window.addEventListener('resize', onResize, { passive: true });
    void document.fonts?.ready.then(position);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, [step]);

  const select = (next: number, focus: boolean) => {
    if (next < 0 || next >= workflow.steps.length) return;
    setStep(next);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = workflow.steps.length - 1;
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % workflow.steps.length;
    else if (event.key === 'ArrowLeft')
      next = (index + last) % workflow.steps.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  };

  return (
    <section className="workflow" id="workflow">
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">{workflow.eyebrow}</span>
            <h2 className="display">{workflow.title}</h2>
          </div>
          <p>{workflow.lead}</p>
        </div>

        <div className="workflow-shell" data-step={step}>
          <div
            className={`workflow-tabs${gliderReady ? ' glider-ready' : ''}`}
            role="tablist"
            aria-label="Các bước vận hành"
          >
            <span ref={gliderRef} className="tab-glider" aria-hidden="true" />
            {workflow.steps.map((item, index) => {
              const selected = index === step;
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  className="workflow-tab"
                  type="button"
                  id={`tab-${item.id}`}
                  role="tab"
                  aria-controls={`panel-${item.id}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  data-step={index}
                  onClick={() => select(index, false)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                >
                  <small>{item.tabKicker}</small>
                  <b>{item.tablabel}</b>
                </button>
              );
            })}
          </div>

          <div className="workflow-content">
            <div className="diorama">
              <Image
                src="/qrder-assets/restaurant-workflow-toast-style.jpg"
                alt="Mô hình isometric màu nhạt của nhà hàng: quầy gọi món, khu bàn ăn, bếp, thu ngân và nơi quản lý"
                width={1672}
                height={941}
                sizes="(max-width: 700px) 100vw, 60vw"
                priority
              />
              <div className="scene-layers" aria-hidden="true">
                <div className="scene-piece piece-order" />
                <div className="scene-piece piece-kitchen" />
                <div className="scene-piece piece-payment" />
                <div className="scene-piece piece-manage" />
              </div>
              {workflow.steps.map((item, index) => (
                <button
                  key={`zone-${item.id}`}
                  className={`zone zone-${item.id}`}
                  type="button"
                  data-step={index}
                  aria-pressed={index === step}
                  aria-label={item.zoneAriaLabel}
                  onClick={() => select(index, false)}
                >
                  {item.zoneLabel}
                </button>
              ))}
              <div className="annotations" aria-hidden="true">
                {workflow.steps.map((item, index) =>
                  item.annotations.map((note) => (
                    <span
                      key={`annotation-${item.id}-${note.position}`}
                      className={`annotation ${item.id}-${note.position}${note.right ? ' right' : ''}`}
                      data-stage={index}
                    >
                      {note.text}
                    </span>
                  )),
                )}
              </div>
            </div>

            <div
              className="workflow-details"
              aria-label="Minh hoạ công việc ở bước đang chọn"
            >
              {workflow.steps.map((item, index) => {
                const visible = index === step;
                return (
                  <div
                    key={`panel-${item.id}`}
                    className="workflow-panel"
                    id={`panel-${item.id}`}
                    role="tabpanel"
                    aria-labelledby={`tab-${item.id}`}
                    aria-hidden={!visible}
                    // react-dom 18.3 chỉ render `inert` khi giá trị là `true`; với `false`
                    // nó bỏ hẳn thuộc tính. Bản giao có `inert` trên ba panel đang ẩn,
                    // và `inert` là thứ chặn tab/focus vào panel ẩn — thiếu nó thì bàn
                    // phím vẫn tab được vào nội dung không nhìn thấy.
                    {...({ inert: visible ? undefined : '' } as Record<
                      string,
                      unknown
                    >)}
                  >
                    {item.graphic}
                    <div className="micro-copy">
                      <small>{item.panelKicker}</small>
                      <strong>{item.panelTitle}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
