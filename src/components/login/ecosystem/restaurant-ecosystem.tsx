'use client';

import { useMemo, useRef, useState } from 'react';
import { House } from 'lucide-react';

import { T } from '@/components/t';
import {
  ECOSYSTEM_MODULES,
  ECOSYSTEM_RING_RADIUS_PERCENT,
  WORKFLOW,
  WORKFLOW_SPIN_MS,
  type EcosystemModuleKey,
} from '@/components/login/ecosystem/ecosystem-config';
import { EcosystemConnections } from '@/components/login/ecosystem/ecosystem-connections';
import { useEcosystemWorkflow } from '@/components/login/ecosystem/use-ecosystem-workflow';
import { useParallax } from '@/components/login/ecosystem/use-parallax';
import '@/components/login/ecosystem/ecosystem-motion.css';

/**
 * Banner chú thích của nghiệp vụ đang sáng.
 *
 * Vị trí tính từ GÓC QUAY THỰC TẾ của icon tại thời điểm này, không phải từ toạ độ tĩnh trong config.
 * Đó là bài học từ bản trước: vành quay bằng CSS nên React không biết nó đã quay bao nhiêu, và banner
 * (đặt theo toạ độ tĩnh) trỏ vào một icon khác — nó nằm đè lên icon "Nhân viên" trong khi đang kể
 * "Đặt bàn & cọc". Giờ góc quay là state, nên mọi thứ suy ra từ cùng một con số.
 *
 * Đặt lệch ra phía NGOÀI vòng tròn và kẹp mép trong khung bằng `clamp`.
 */
function WorkflowBanner({
  module,
  rotation,
  transitionMs = 0,
}: {
  module: (typeof ECOSYSTEM_MODULES)[number];
  rotation: number;
  transitionMs?: number;
}) {
  const { Icon } = module;
  const rad = ((module.angleDeg + rotation) * Math.PI) / 180;
  const cx = 50 + ECOSYSTEM_RING_RADIUS_PERCENT * Math.cos(rad);
  const cy = 50 + ECOSYSTEM_RING_RADIUS_PERCENT * Math.sin(rad);

  // A wider ring leaves less vertical room: keep descriptions on fewer lines.
  const width = 'clamp(180px, 18vw, 260px)';
  const clampPx = width;
  const left = `clamp(calc(${clampPx} / 2), ${cx}%, calc(100% - ${clampPx} / 2))`;

  /**
   * Icon ở nửa trên đặt banner phía trên (ra ngoài vòng), nửa dưới đặt phía dưới.
   * `offset` = nửa icon + khe, để banner bắt đầu ngoài mép icon chứ không đè lên nó.
   */
  const above = Math.sin(rad) < 0;
  const offset = 46;
  const vertical = above
    ? { bottom: `calc(${100 - cy}% + ${offset}px)` }
    : { top: `calc(${cy}% + ${offset}px)` };

  /**
   * Banner phải ĐI CÙNG icon trong pha quay, không nhảy trước tới đích.
   *
   * `left`/`top` tính từ góc quay của NHỊP, còn icon đi sang bằng CSS transition 720ms. Nếu banner đổi
   * vị trí tức thì thì chú thích đứng ở đích trong khi icon còn đang trên đường — đúng kiểu "lệch nhau".
   * Vì vậy nó chuyển vị bằng đúng quãng thời gian và cùng đường cong với vành.
   */
  const motion =
    transitionMs > 0
      ? {
          transition: `left ${transitionMs}ms cubic-bezier(0.33, 0, 0.2, 1), top ${transitionMs}ms cubic-bezier(0.33, 0, 0.2, 1), bottom ${transitionMs}ms cubic-bezier(0.33, 0, 0.2, 1)`,
        }
      : undefined;

  return (
    <span
      data-testid="login-workflow-banner"
      data-module-key={module.key}
      className="eco-banner pointer-events-none absolute z-50 rounded-xl border border-[#e5e5e5]/35 bg-[#171717]/95 px-3 py-2 text-left leading-snug text-[#e5e5e5] shadow-[0_14px_32px_rgba(0,0,0,0.7)] backdrop-blur-md text-[clamp(10.5px,1.05vw,13px)]"
      style={{
        width,
        left,
        marginLeft: `calc(${width} / -2)`,
        ...vertical,
        ...motion,
      }}
      role="status"
      aria-live="polite"
    >
      <span className="mb-1 flex items-center gap-1.5">
        <Icon
          className="h-[clamp(12px,1.15vw,15px)] w-[clamp(12px,1.15vw,15px)] shrink-0 stroke-[2.1] text-[#fafafa]"
          aria-hidden
        />
        <span className="font-bold tracking-wide text-[#fafafa]">
          {module.label}
        </span>
      </span>
      <span className="block text-[#d4d4d4]">{module.description}</span>
    </span>
  );
}

/**
 * Khối trung tâm: cùng bộ icon lucide với các module, cỡ lớn hơn.
 */
function CenterHubGlyph() {
  return (
    <House
      className="h-[clamp(30px,4.4vw,48px)] w-[clamp(30px,4.4vw,48px)] stroke-[1.85] text-[#fafafa]"
      aria-hidden
    />
  );
}

/**
 * Vành icon quay quanh khối trung tâm.
 *
 * Vì sao là MỘT vành quay chứ không phải 8 icon tự chạy ngẫu nhiên: quay cả vành quanh một tâm đứng yên
 * tạo nhịp "hệ đang vận hành" mà mắt đọc được ngay, và nó chỉ tốn một animation CSS. Mỗi icon tự chạy
 * sẽ đọc ra là 8 thứ rời rạc đang nhấp nháy.
 *
 * `animation-play-state` do `useEcosystemWorkflow` bật/tắt: vành quay liên tục, cứ tới một icon thì
 * dừng lại một nhịp để icon đó được phóng to + rung + kể chuyện.
 *
 * Icon bên trong vành được xoay ngược (`eco-ring-counter`) để con số/icon luôn thẳng đứng — nếu không,
 * icon ở đỉnh sẽ nằm nghiêng đúng bằng góc quay của vành.
 */
export function RestaurantEcosystem({ className }: { className?: string }) {
  const [hovered, setHovered] = useState<EcosystemModuleKey | null>(null);
  const [pausedRotation, setPausedRotation] = useState<number | null>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const { active, target, rotation, visited, spinning } = useEcosystemWorkflow({
    enabled: !hovered,
    pausedRotation,
  });
  const frameRef = useParallax<HTMLDivElement>({ strength: 1 });

  const activeKey = hovered ?? active;
  const visitedKeys = hovered
    ? WORKFLOW.slice(0, WORKFLOW.indexOf(hovered) + 1)
    : visited;
  /**
   * Banner giữ module của NHỊP HIỆN TẠI (`target`), không phải module đang sáng.
   *
   * Trước đây banner gắn với `active`, mà `active` bị đặt về `null` trong pha quay để tránh hai icon
   * cùng nổi — nên chú thích tắt rồi bật lại ở mỗi cung, mắt đọc ra "nhấp nháy". Chú thích là nội dung:
   * nó đổi một lần khi chuyển nghiệp vụ, không phải mỗi lần vành nhích.
   */
  const bannerModule = useMemo(() => {
    const key = hovered ?? (spinning ? target : active);
    return ECOSYSTEM_MODULES.find((m) => m.key === key) ?? null;
  }, [hovered, spinning, target, active]);

  // Freeze the rendered angle, not the transition's destination: moving hit targets on
  // pointer enter causes an enter/leave loop under a stationary cursor.
  const holdModule = (key: EcosystemModuleKey) => {
    if (!ringRef.current) return;
    const matrix = new DOMMatrixReadOnly(
      getComputedStyle(ringRef.current).transform,
    );
    const angle = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
    // Preserve accumulated turns to avoid an extra revolution when resuming.
    setPausedRotation(angle + 360 * Math.round((rotation - angle) / 360));
    setHovered(key);
  };
  const ringRotation = hovered ? (pausedRotation ?? rotation) : rotation;
  const ringMoving = spinning && !hovered;

  /**
   * `prefers-reduced-motion`: CSS tắt quay + rung. Nhịp "icon nào đang được kể" VẪN giữ, và banner
   * chú thích vẫn hiện — chú thích là nội dung, không phải chuyển động. (JS không cần biết media này,
   * nên không đọc `matchMedia` ở đây.)
   */

  return (
    <div
      className={`flex w-full flex-col items-center justify-center ${className ?? ''}`}
    >
      <div
        ref={frameRef}
        data-testid="login-ecosystem"
        className="relative aspect-square w-[min(100%,86svh,660px)] lg:w-[min(100%,92svh,1320px)]"
      >
        {/* Đường nối vẽ theo toạ độ TĨNH của vành và QUAY cùng một góc với icon — xem chú thích trong
            `EcosystemConnections`. Nhánh đứng yên trong khi icon quay là lỗi "lệch nhau". */}
        <EcosystemConnections
          active={activeKey}
          visited={visitedKeys}
          rotation={ringRotation}
          transitionMs={ringMoving ? WORKFLOW_SPIN_MS : 0}
        />

        {/*
          Vành icon.

          Quay bằng `transform` với góc lấy từ state (không phải @keyframes): React cần biết vị trí thật
          của từng icon để đặt banner đúng chỗ. Lớp xoay ngược giữ icon/nhãn thẳng đứng.
        */}
        <div
          ref={ringRef}
          data-testid="login-ring"
          className="absolute inset-0 z-30"
          data-spinning={ringMoving ? 'true' : 'false'}
          style={{
            transform: `rotate(${ringRotation}deg)`,
            transition: `transform ${ringMoving ? WORKFLOW_SPIN_MS : 0}ms cubic-bezier(0.33, 0, 0.2, 1)`,
          }}
        >
          {ECOSYSTEM_MODULES.map((module) => {
            const { Icon } = module;
            const isActive = activeKey === module.key;
            const isDimmed = Boolean(activeKey) && !isActive;

            return (
              <div
                key={module.key}
                data-module-key={module.key}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${module.left}%`, top: `${module.top}%` }}
                onPointerEnter={() => holdModule(module.key)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => holdModule(module.key)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                /*
                 * `role="button"` chứ không `role="img"`: phần tử này nhận focus và phản ứng với
                 * pointer/focus để giữ module đang xem, nên nó là điều khiển chứ không phải ảnh
                 * trang trí. `img` khiến trình đọc màn hình đọc nó như một hình và ESLint chặn
                 * `tabIndex` trên phần tử không tương tác.
                 */
                role="button"
                aria-label={`${module.label}. ${module.description}`}
              >
                {/* Lớp xoay ngược: icon luôn thẳng đứng dù vành quay. */}
                <div
                  style={{
                    transform: `rotate(${-ringRotation}deg)`,
                    transition: `transform ${ringMoving ? WORKFLOW_SPIN_MS : 0}ms cubic-bezier(0.33, 0, 0.2, 1)`,
                  }}
                >
                  <div className="eco-parallax-near">
                    <div
                      className="eco-module group relative flex cursor-pointer flex-col items-center focus-visible:outline-none"
                      data-active={isActive}
                      data-dimmed={isDimmed}
                    >
                      <div
                        data-module-box=""
                        className={[
                          'grid place-items-center rounded-2xl border backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-300',
                          'h-[clamp(46px,6.4vw,68px)] w-[clamp(46px,6.4vw,68px)]',
                          'group-focus-visible:ring-2 group-focus-visible:ring-[#fafafa]',
                          isActive
                            ? 'border-[#fafafa]/90 bg-[#404040] text-[#fafafa] shadow-[0_16px_36px_rgba(0,0,0,0.55),0_0_26px_rgba(255,255,255,0.3)]'
                            : 'border-[#d4d4d4]/25 bg-[#262626]/90 text-[#f5f5f5] shadow-[0_10px_24px_rgba(0,0,0,0.42)] hover:border-[#fafafa]/55',
                        ].join(' ')}
                      >
                        <Icon
                          className="h-[clamp(19px,2.6vw,28px)] w-[clamp(19px,2.6vw,28px)] stroke-[1.85]"
                          aria-hidden
                        />
                      </div>

                      <span
                        className={[
                          'eco-label pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-medium tracking-[0.01em] backdrop-blur-sm text-[clamp(10.5px,1.15vw,14px)]',
                          isActive
                            ? 'border-[#fafafa]/40 bg-[#1c1c1c]/95 text-[#ffffff]'
                            : 'border-white/10 bg-[#171717]/85 text-[#d4d4d4]',
                        ].join(' ')}
                      >
                        {module.label}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Khối trung tâm — đứng yên, nằm trên vành để vành quay "phía sau" nó. */}
        <div
          data-testid="login-hub"
          className="absolute z-40 -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '50%' }}
          role="img"
          aria-label="Trung tâm vận hành nhà hàng Qrder"
        >
          <div className="eco-parallax-far">
            <div className="eco-enter relative flex items-center justify-center">
              <span
                aria-hidden
                className="eco-hub-ripple pointer-events-none absolute h-[clamp(120px,16vw,184px)] w-[clamp(120px,16vw,184px)] rounded-[clamp(26px,3.4vw,40px)] border border-[#fafafa]/35"
              />
              <span
                aria-hidden
                className="eco-hub-ripple-delayed pointer-events-none absolute h-[clamp(120px,16vw,184px)] w-[clamp(120px,16vw,184px)] rounded-[clamp(26px,3.4vw,40px)] border border-[#d4d4d4]/25"
              />

              <div className="eco-breathe relative flex flex-col items-center justify-center gap-1.5 border border-[#fafafa]/55 bg-gradient-to-br from-[#404040] via-[#262626] to-[#171717] shadow-[0_22px_52px_rgba(0,0,0,0.62),0_0_38px_rgba(255,255,255,0.16)] ring-1 ring-inset ring-white/15 h-[clamp(102px,14vw,160px)] w-[clamp(102px,14vw,160px)] rounded-[clamp(24px,3.2vw,36px)]">
                <CenterHubGlyph />
                <span className="inline-flex items-center rounded-full bg-[#141414]/80 px-2.5 py-0.5 font-semibold tracking-wide text-[#fafafa] ring-1 ring-[#fafafa]/30 text-[clamp(10px,1.05vw,13px)]">
                  <T>Trung tâm</T>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Banner: neo theo góc quay thực tế, nên luôn bám đúng icon đang được kể.
            Hiện cả khi giảm chuyển động: chú thích là nội dung, chỉ chuyển động mới bị tắt. */}
        {bannerModule && (
          <WorkflowBanner
            module={bannerModule}
            rotation={ringRotation}
            transitionMs={ringMoving ? WORKFLOW_SPIN_MS : 0}
          />
        )}
      </div>
    </div>
  );
}
