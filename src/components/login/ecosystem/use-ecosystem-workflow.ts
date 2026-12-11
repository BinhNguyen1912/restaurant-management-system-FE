'use client';

import { useEffect, useRef, useState } from 'react';

import {
  ECOSYSTEM_MODULES,
  WORKFLOW,
  WORKFLOW_DWELL_MS,
  WORKFLOW_SPIN_MS,
  type EcosystemModuleKey,
} from '@/components/login/ecosystem/ecosystem-config';

/** Mỗi nhịp vành đi đúng một cung = một icon. */
export const RING_STEP_DEG = 360 / ECOSYSTEM_MODULES.length;

/**
 * Điều khiển nhịp của hệ sinh thái: vành icon quay từng cung rồi dừng ở mỗi nghiệp vụ.
 *
 * Vì sao KHÔNG dùng `framer-motion`: cần MỘT "con trỏ thời gian" dùng chung cho nhiều thành phần (icon
 * nào đang kể, vành đang quay hay đang dừng). Nếu mỗi module tự chạy animation với `delay` riêng thì
 * chúng trôi khỏi nhau sau vài vòng.
 *
 * Vì sao góc quay là STATE chứ không phải CSS animation: bản trước quay vành bằng `@keyframes` rồi
 * `animation-play-state: paused`. Trình duyệt biết vành đã quay bao nhiêu, còn React thì không — nên
 * banner (đặt theo toạ độ tĩnh của icon) trỏ vào sai icon. Giữ góc quay trong state thì mọi thứ suy ra
 * từ một con số: vị trí icon, vị trí banner, lớp xoay ngược giữ icon thẳng đứng.
 */
export function useEcosystemWorkflow({
  enabled = true,
  pausedRotation = null,
}: { enabled?: boolean; pausedRotation?: number | null } = {}) {
  /** module đang được kể; `null` khi vành đang quay giữa hai icon */
  const [active, setActive] = useState<EcosystemModuleKey | null>(null);
  /** module của nhịp hiện tại (kể cả lúc vành còn đang quay tới) */
  const [target, setTarget] = useState<EcosystemModuleKey>(WORKFLOW[0]);
  /** góc quay hiện tại của vành (âm dần = quay cùng chiều kim đồng hồ) */
  const [rotation, setRotation] = useState(0);
  /** số vòng đã chạy */
  const [cycle, setCycle] = useState(0);
  /** module đã đi qua trong vòng hiện tại (để đường nối sáng dần theo đúng thứ tự) */
  const [visited, setVisited] = useState<EcosystemModuleKey[]>([]);
  /** vành đang di chuyển (true) hay đã dừng ở một icon (false) */
  const [spinning, setSpinning] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (pausedRotation !== null) setRotation(pausedRotation);
      setActive(null);
      setVisited([]);
      setSpinning(false);
      return;
    }

    let cancelled = false;
    let index = 0;

    /**
     * Một nhịp gồm hai pha: QUAY (vành đi một cung) rồi DỪNG (icon phóng to + rung + banner).
     *
     * Góc quay đổi ngay ở pha quay, và CSS transition lo phần mượt — nhờ vậy React luôn biết vị trí
     * thật của từng icon trong suốt chuyển động.
     *
     * Pha quay đặt `active = null`: nếu giữ icon cũ sáng suốt lúc đang di chuyển thì mắt thấy hai icon
     * cùng nổi ở hai vị trí khác nhau.
     */
    const step = () => {
      if (cancelled) return;
      if (index >= WORKFLOW.length) {
        setVisited([]);
        setCycle((value) => value + 1);
        index = 0;
      }

      const key = WORKFLOW[index];
      index += 1;

      setTarget(key);
      setSpinning(true);
      setActive(null);
      // Quay một cung; dấu âm để vành đi cùng chiều kim đồng hồ như chiều đọc.
      setRotation((value) => value - RING_STEP_DEG);

      timer.current = setTimeout(() => {
        if (cancelled) return;
        setSpinning(false);
        setActive(key);
        setVisited((current) =>
          current.includes(key) ? current : [...current, key],
        );
        timer.current = setTimeout(step, WORKFLOW_DWELL_MS);
      }, WORKFLOW_SPIN_MS);
    };

    // trễ một nhịp trước khi bắt đầu để entrance animation kịp xong
    timer.current = setTimeout(step, 1400);

    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [enabled, pausedRotation]);

  return { active, target, rotation, visited, cycle, spinning };
}
