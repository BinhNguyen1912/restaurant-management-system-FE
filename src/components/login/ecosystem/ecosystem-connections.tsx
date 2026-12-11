'use client';

import { useMemo } from 'react';

import { ECOSYSTEM_MODULES } from '@/components/login/ecosystem/ecosystem-config';

const SIZE = 600;
const CENTER = SIZE / 2;
const SCALE = SIZE / 100;

/**
 * Mạng lưới Graph & Grid chảy về trung tâm.
 *
 * Dùng hệ toạ độ vuông cố định `0 0 600 600` khớp 1:1 với khung `aspect-square`, nên mọi vòng tròn,
 * lưới nền và đường cong Bezier đều giữ đúng tỉ lệ, không bao giờ méo hay lệch khỏi node.
 */
export function EcosystemConnections({
  active,
  visited,
  rotation = 0,
  transitionMs = 0,
}: {
  active: string | null;
  visited: string[];
  rotation?: number;
  transitionMs?: number;
}) {
  const { spokes, ringChords } = useMemo(() => {
    const nodePoints = ECOSYSTEM_MODULES.map((module) => ({
      module,
      x: module.left * SCALE,
      y: module.top * SCALE,
    }));

    const computedSpokes = nodePoints.map(({ module, x, y }) => {
      const dx = CENTER - x;
      const dy = CENTER - y;
      const length = Math.hypot(dx, dy) || 1;
      const midX = (x + CENTER) / 2;
      const midY = (y + CENTER) / 2;
      const bend = 16;
      const controlX = midX + (-dy / length) * bend;
      const controlY = midY + (dx / length) * bend;

      return {
        key: module.key,
        d: `M ${x.toFixed(1)} ${y.toFixed(1)} Q ${controlX.toFixed(1)} ${controlY.toFixed(1)} ${CENTER} ${CENTER}`,
        flowDuration: module.flowDuration,
        flowDelay: module.flowDelay,
      };
    });

    const computedChords = nodePoints.map((current, index) => {
      const next = nodePoints[(index + 1) % nodePoints.length];
      const r = Math.hypot(current.x - CENTER, current.y - CENTER);
      return {
        key: `${current.module.key}-${next.module.key}`,
        d: `M ${current.x.toFixed(1)} ${current.y.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${next.x.toFixed(1)} ${next.y.toFixed(1)}`,
      };
    });

    return { spokes: computedSpokes, ringChords: computedChords };
  }, []);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      data-testid="login-connections"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="eco-grid-fade" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="58%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>

        <mask id="eco-grid-mask">
          <rect width={SIZE} height={SIZE} fill="url(#eco-grid-fade)" />
        </mask>

        <pattern
          id="eco-grid-pattern"
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 40 0 L 0 0 0 40"
            fill="none"
            stroke="#d4d4d4"
            strokeWidth="0.7"
            strokeOpacity="0.16"
          />
          <circle cx="0" cy="0" r="1.1" fill="#fafafa" fillOpacity="0.24" />
        </pattern>

        <linearGradient
          id="eco-stream-glow"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#d4d4d4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fafafa" stopOpacity="0.88" />
        </linearGradient>

        <filter
          id="eco-spark-glow"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Lớp 1: Lưới nền mờ dần từ tâm */}
      <g mask="url(#eco-grid-mask)">
        <rect width={SIZE} height={SIZE} fill="url(#eco-grid-pattern)" />

        <circle
          cx={CENTER}
          cy={CENTER}
          r="94"
          fill="none"
          stroke="#fafafa"
          strokeWidth="1"
          strokeOpacity="0.22"
          strokeDasharray="4 6"
          className="eco-orbit-cw"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r="152"
          fill="none"
          stroke="#d4d4d4"
          strokeWidth="0.9"
          strokeOpacity="0.15"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r="210"
          fill="none"
          stroke="#d4d4d4"
          strokeWidth="1"
          strokeOpacity="0.22"
          strokeDasharray="3 8"
          className="eco-orbit-ccw"
        />
      </g>

      {/*
        Lớp 2 và 3 quay CÙNG một góc với vành icon.

        Nhánh nối vẽ theo toạ độ tĩnh trong `ECOSYSTEM_MODULES`, còn icon quay theo `rotation`. Hai thứ
        chỉ khớp nhau khi cùng quay một góc — trước đây nhánh đứng yên nên lệch khỏi icon cả trăm pixel,
        mắt đọc ra "icon và nhánh không đồng bộ".
      */}
      <g
        data-testid="login-connections-rotor"
        style={{
          transform: `rotate(${rotation}deg)`,
          transformOrigin: `${CENTER}px ${CENTER}px`,
          transformBox: 'view-box',
          transition:
            transitionMs > 0
              ? `transform ${transitionMs}ms cubic-bezier(0.33, 0, 0.2, 1)`
              : 'none',
        }}
      >
        {/* Lớp 2: Cung nối vòng ngoài tạo cấu trúc Graph khép kín */}
        <g>
          {ringChords.map((chord) => (
            <path
              key={chord.key}
              d={chord.d}
              fill="none"
              stroke="#d4d4d4"
              strokeWidth="1"
              strokeOpacity="0.16"
            />
          ))}
        </g>

        {/* Lớp 3: 8 luồng dữ liệu từ các chức năng chảy về trung tâm */}
        <g>
          {spokes.map((spoke) => {
            const isActive = active === spoke.key;
            const isVisited = visited.includes(spoke.key);
            return (
              <g key={spoke.key}>
                <path
                  data-spoke-key={spoke.key}
                  d={spoke.d}
                  fill="none"
                  stroke={isActive ? '#fafafa' : '#d4d4d4'}
                  strokeWidth={isActive ? 2 : 1.35}
                  strokeOpacity={isActive ? 0.58 : isVisited ? 0.34 : 0.22}
                  style={{
                    transition:
                      'stroke 320ms ease, stroke-opacity 320ms ease, stroke-width 320ms ease',
                  }}
                />

                <path
                  d={spoke.d}
                  pathLength={1}
                  fill="none"
                  stroke="url(#eco-stream-glow)"
                  strokeWidth={isActive ? 5.2 : 3.8}
                  strokeLinecap="round"
                  strokeOpacity={isActive ? 0.72 : 0.4}
                  className="eco-flow-stream"
                  style={{
                    ['--flow-duration' as string]: `${isActive ? spoke.flowDuration * 0.78 : spoke.flowDuration}s`,
                    ['--flow-delay' as string]: `${spoke.flowDelay}s`,
                  }}
                />

                <path
                  d={spoke.d}
                  pathLength={1}
                  fill="none"
                  stroke={isActive ? '#ffffff' : '#fafafa'}
                  strokeWidth={isActive ? 2.8 : 2.1}
                  strokeLinecap="round"
                  filter="url(#eco-spark-glow)"
                  data-flow-spark=""
                  className="eco-flow-comet"
                  style={{
                    ['--flow-duration' as string]: `${isActive ? spoke.flowDuration * 0.78 : spoke.flowDuration}s`,
                    ['--flow-delay' as string]: `${spoke.flowDelay}s`,
                  }}
                />
              </g>
            );
          })}
        </g>
      </g>

      {/*
        Lớp 4: hạt sáng chảy dọc đường nối vào tâm.

        Vì sao dùng `offset-path` trên HTML thay vì tiếp tục dựa vào `stroke-dashoffset` của SVG: nét
        đứt chạy chỉ đổi TIẾT DIỆN của đường, mắt đọc ra "nét nhấp nháy". Một hạt tròn bám theo đúng
        đường cong thì đọc ra "có cái gì đó đang di chuyển từ nghiệp vụ vào trung tâm" — đúng ẩn dụ cần.

        `offset-path` + `offset-distance` chạy trên compositor (không re-layout), nên 8 hạt vẫn rẻ. Mỗi
        module có 2 hạt lệch pha để dòng chảy liền mạch thay vì nhấp nhô theo chu kỳ.

        Hạt nằm trong rotor cùng góc quay với vành: chúng phải chảy trên đúng đường đang quay, không
        phải đường cũ đứng yên.
      */}
      <g
        aria-hidden
        data-testid="login-connections-particles"
        style={{
          transform: `rotate(${rotation}deg)`,
          transformOrigin: `${CENTER}px ${CENTER}px`,
          transformBox: 'view-box',
          transition:
            transitionMs > 0
              ? `transform ${transitionMs}ms cubic-bezier(0.33, 0, 0.2, 1)`
              : 'none',
        }}
      >
        {spokes.map((spoke) => {
          const isActive = active === spoke.key;
          return [0, 0.5].map((phase) => (
            <circle
              key={`${spoke.key}-particle-${phase}`}
              data-testid="login-flow-particle"
              r={isActive ? 4.2 : 2.9}
              fill={isActive ? '#ffffff' : '#fafafa'}
              opacity={isActive ? 0.95 : 0.6}
              filter="url(#eco-spark-glow)"
              style={{
                ['--flow-path' as string]: `path('${spoke.d}')`,
                ['--flow-duration' as string]: `${isActive ? spoke.flowDuration * 0.55 : spoke.flowDuration * 0.8}s`,
                ['--flow-delay' as string]: `${spoke.flowDelay - phase * spoke.flowDuration}s`,
              }}
              className="eco-particle"
            />
          ));
        })}
      </g>
    </svg>
  );
}
