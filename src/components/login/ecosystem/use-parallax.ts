'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Parallax rất nhẹ theo con trỏ (desktop).
 *
 * Ba quyết định cố ý:
 *  - **spring bằng lerp trong `requestAnimationFrame`, không React state mỗi frame**: cập nhật state
 *    theo chuột là re-render cả cây 60 lần/giây — đúng thứ làm trang đăng nhập giật và ăn pin. Ở đây
 *    ghi thẳng vào CSS variable của phần tử chứa, chỉ một style bị đổi mỗi frame.
 *  - **tắt trên thiết bị cảm ứng** (`pointer: fine` mới bật): điện thoại không có con trỏ, bật sẽ chỉ
 *    tốn pin và làm hình trôi vô cớ khi ngón tay chạm.
 *  - **tắt khi `prefers-reduced-motion`**: người dùng đã nói rõ họ không muốn chuyển động.
 *
 * Trả về `ref` để gắn vào khung minh hoạ; các layer bên trong đọc `--parallax-x/y`.
 */
export function useParallax<T extends HTMLElement>({
  strength = 1,
}: { strength?: number } = {}) {
  const ref = useRef<T | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(fine.matches && !reduced.matches);
    update();
    fine.addEventListener('change', update);
    reduced.addEventListener('change', update);
    return () => {
      fine.removeEventListener('change', update);
      reduced.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) {
      element?.style.setProperty('--parallax-x', '0');
      element?.style.setProperty('--parallax-y', '0');
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      // -1..1 quanh tâm khung
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onLeave = () => {
      // rời khung thì về 0 — không để hình đứng lệch vĩnh viễn
      targetX = 0;
      targetY = 0;
    };

    const tick = () => {
      // lerp: hệ số 0.08 cho chuyển động "có khối lượng", không giật theo từng pixel chuột
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      element.style.setProperty(
        '--parallax-x',
        (currentX * strength).toFixed(4),
      );
      element.style.setProperty(
        '--parallax-y',
        (currentY * strength).toFixed(4),
      );
      frame = requestAnimationFrame(tick);
    };

    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerleave', onLeave);
    frame = requestAnimationFrame(tick);

    return () => {
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
    };
  }, [enabled, strength]);

  return ref;
}
