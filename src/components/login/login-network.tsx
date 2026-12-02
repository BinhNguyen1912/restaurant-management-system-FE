'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import styles from './login-visual.module.css';

import {
  FLOW_ICON_HINT,
  FLOW_ICON_LABEL,
  FLOW_ICON_SRC,
  FLOW_NODE_LAYOUT_PERCENT,
  FLOW_WIRE_DURATION,
  type FlowIconKey,
} from '@/components/login/login-flow-icons';
import {
  HUB_SIZE_PX,
  NODE_SIZE_PX,
  depthScale,
} from '@/components/login/login-flow-geometry';
import { useI18n } from '@/i18n/locale-provider';

/**
 * Cảnh 3D nạp **chỉ trên client** và tách khỏi bundle đầu.
 *
 * Vì sao: form đăng nhập phải hiện ngay. three + fiber nặng hơn cả trang, nên nếu import tĩnh thì
 * người dùng mạng chậm nhìn màn hình trắng chờ WebGL — đúng thứ thiết kế yêu cầu tránh.
 */
const LoginNetworkScene = dynamic(
  () => import('@/components/login/login-network-scene'),
  {
    ssr: false,
    loading: () => null,
  },
);

/** Three r180 yêu cầu WebGL2; WebGL1 không đủ để dựng renderer. */
function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

/** Chỉ bỏ lớp dây trang trí khi tải/dựng cảnh lỗi; icon DOM và form vẫn hoạt động. */
class DecorationBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.warn('Login decoration unavailable:', error.message);
    this.props.onFailure();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

type IconNodeProps = {
  iconKey: FlowIconKey;
  label: string;
  hint: string;
  style: React.CSSProperties;
  size: number;
  center?: boolean;
  /** Độ trễ animation (giây) để nhịp các icon lệch nhau */
  delay?: number;
};

/**
 * Một icon nghiệp vụ. Nhãn đi bằng `aria-label` (không có chữ dưới icon) và tooltip chỉ hiện khi
 * hover/focus — yêu cầu thiết kế: hình không được rối chữ.
 *
 * `tabIndex` để người dùng bàn phím cũng đọc được nhãn và thấy tooltip: minh hoạ này mang thông tin
 * (7 nghiệp vụ), không phải ảnh trang trí thuần.
 */
function IconNode({
  iconKey,
  label,
  hint,
  style,
  size,
  center = false,
  delay = 0,
}: IconNodeProps) {
  return (
    <div
      className="group absolute -translate-x-1/2 -translate-y-1/2"
      style={{ ...style, ['--login-node-delay' as string]: `${delay}s` }}
      role="img"
      aria-label={label}
      tabIndex={0}
    >
      {/*
        Lớp animation PHẢI là một phần tử riêng, không phải phần tử định vị.

        Vì sao: keyframes đặt `transform`, mà `transform` của phần tử định vị đang giữ
        `translate(-50%,-50%)` để icon nằm đúng tâm. Một thuộc tính chỉ có một giá trị — animation
        ghi đè mất phần translate, icon lệch đúng nửa kích thước của nó và đầu dây hở ra. Tách lớp
        thì phần tử ngoài giữ translate, phần tử trong chỉ nổi/nghiêng.
      */}
      <div className={center ? 'login-flow-hub' : 'login-flow-node'}>
        <div
          className={[
            'relative grid place-items-center rounded-[26%] border transition-[transform,box-shadow,border-color] duration-200',
            'group-hover:scale-[1.08] group-focus-visible:scale-[1.08]',
            'group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-amber-300',
            center
              ? 'border-amber-200/70 bg-[#fff9ec] shadow-[0_18px_46px_rgba(4,36,23,.35),0_0_34px_rgba(245,185,104,.32)]'
              : 'border-[#f3e7d2] bg-[#fffaf0] shadow-[0_12px_28px_rgba(5,39,25,.3)] group-hover:shadow-[0_16px_34px_rgba(5,39,25,.38),0_0_26px_rgba(248,190,103,.34)]',
          ].join(' ')}
          style={{ width: size, height: size }}
        >
          {/* Ảnh là SVG cùng origin; `unoptimized` vì next/image không xử lý SVG. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={FLOW_ICON_SRC[iconKey]}
            alt=""
            width={size * 0.72}
            height={size * 0.72}
            className="pointer-events-none select-none"
            draggable={false}
          />
        </div>

        <span
          className={[
            'pointer-events-none absolute left-1/2 top-full z-10 mt-2 -translate-x-1/2 whitespace-nowrap',
            'rounded-lg bg-[#fffaf0] px-2.5 py-1 text-[11px] font-bold text-[#28523a] shadow-lg',
            'opacity-0 transition-opacity duration-150',
            'group-hover:opacity-100 group-focus-visible:opacity-100',
          ].join(' ')}
        >
          {hint}
        </span>
      </div>
    </div>
  );
}

/**
 * Mạng lưới minh hoạ: 7 nghiệp vụ chảy vào tâm.
 *
 * Cấu trúc hai lớp, cố ý:
 *  - **Lớp WebGL** vẽ dây cong + 14 mũi tên + quầng tâm (chuyển động bằng `useFrame`, thời gian
 *    delta nên không giật khi FPS đổi).
 *  - **Lớp SVG/DOM** vẽ dây và icon ngay từ HTML ban đầu. Chỉ ẩn dây SVG khi renderer 3D
 *    đã sẵn sàng; nếu tải/dựng cảnh lỗi hoặc giảm chuyển động, SVG vẫn là minh hoạ đầy đủ.
 *
 * Vị trí icon đặt thẳng bằng phần trăm từ `FLOW_NODE_LAYOUT_PERCENT`; toạ độ 3D của dây được nghịch
 * đảo ra từ chính phần trăm đó (`percentToScene`), nên tâm dây luôn trùng tâm icon ở mọi bề rộng.
 */
export default function LoginNetwork() {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const onSceneReady = useCallback(() => setSceneReady(true), []);
  const onSceneFailure = useCallback(() => setSceneReady(false), []);

  useEffect(() => {
    setWebgl(supportsWebGL());
  }, []);

  const nodes = useMemo(
    () =>
      FLOW_NODE_LAYOUT_PERCENT.map((node) => ({
        key: node.key,
        left: node.left,
        top: node.top,
        // Icon gần camera thì to hơn một chút; cùng hệ số với phép chiếu nên vẫn khớp dây.
        scale: depthScale(node.z),
      })),
    [],
  );

  return (
    <div
      className="relative mx-auto mt-6 w-full max-w-[640px]"
      style={{ aspectRatio: `${640} / ${390}` }}
      // Nhãn gộp cho cả khối: 7 icon bên dưới là chi tiết của cùng một ý.
      aria-label={t(
        'Mạng lưới mở bàn, đặt món, giao dịch, đối soát, sổ cái, CRM và kiểm soát cùng chảy về trung tâm nhà hàng',
      )}
    >
      {/* Quầng sáng nền: CSS, không cần WebGL nên luôn có. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(246,197,141,.16),transparent_68%)]"
      />

      {/* Base artwork is server-rendered: never wait for a chunk or a GPU to show connections. */}
      <svg
        viewBox="0 0 640 390"
        aria-hidden="true"
        data-testid="login-connections"
        className={styles.connections}
        style={{ opacity: sceneReady && webgl && !reducedMotion ? 0 : 1 }}
        fill="none"
      >
        {nodes.map((node) => {
          const x = node.left * 6.4;
          const y = node.top * 3.9;
          const dx = 320 - x;
          const dy = 195 - y;
          const bendX = -dy * 0.16;
          const bendY = dx * 0.16;
          const d = `M ${x} ${y} C ${x + dx * 0.35 + bendX} ${y + dy * 0.35 + bendY}, ${x + dx * 0.72 + bendX} ${y + dy * 0.72 + bendY}, 320 195`;
          return (
            <g key={node.key}>
              <path d={d} stroke="#9fd0ae" strokeWidth="1.5" strokeOpacity="0.6" />
              <path
                d={d}
                pathLength="1"
                stroke="#ffc574"
                strokeWidth="3"
                strokeLinecap="round"
                data-flow-spark=""
                className={styles.spark}
                style={{ ['--flow-duration' as string]: `${FLOW_WIRE_DURATION[node.key]}s` }}
              />
            </g>
          );
        })}
      </svg>

      {webgl && !reducedMotion ? (
        <DecorationBoundary onFailure={onSceneFailure}>
          <LoginNetworkScene reducedMotion={reducedMotion} onReady={onSceneReady} />
        </DecorationBoundary>
      ) : null}

      {/* Tâm: phần mềm quản lý nhà hàng */}
      <IconNode
        iconKey="hub"
        center
        label={t(FLOW_ICON_LABEL.hub)}
        hint={t(FLOW_ICON_HINT.hub)}
        size={HUB_SIZE_PX}
        style={{ left: '50%', top: '50%' }}
      />

      {nodes.map((node, index) => (
        <IconNode
          key={node.key}
          iconKey={node.key}
          label={t(FLOW_ICON_LABEL[node.key])}
          hint={t(FLOW_ICON_HINT[node.key])}
          size={NODE_SIZE_PX * node.scale}
          // Lệch nhịp theo chỉ số để 7 icon không cùng lên/xuống một nhịp (trông như máy móc).
          delay={-(index * 0.55)}
          style={{ left: `${node.left}%`, top: `${node.top}%` }}
        />
      ))}
    </div>
  );
}

/**
 * Bản mobile: giữ ĐỦ 7 nghiệp vụ trong một hàng gọn để phần minh hoạ không đẩy form xuống quá xa.
 * Không dùng cảnh 3D: khung hẹp thì mạng lưới chỉ còn vài chấm, thông tin mất chứ không thêm.
 */
export function LoginNetworkCompact() {
  const { t } = useI18n();
  const order: Exclude<FlowIconKey, 'hub'>[] = [
    'table',
    'order',
    'transaction',
    'reconcile',
    'ledger',
    'crm',
    'control',
  ];

  return (
    // 7 cột CỐ ĐỊNH, không `flex-wrap`: bọc thành 2 hàng thì hàng dưới chỉ có 1 icon trơ trọi và
    // phần minh hoạ cao thêm ~50px — đúng thứ đẩy form xuống dưới mà thiết kế muốn tránh.
    <div
      className="mt-4 grid grid-cols-7 gap-1.5"
      aria-label={t('Bảy nghiệp vụ trong hệ thống')}
    >
      {order.map((key) => (
        <span
          key={key}
          role="img"
          aria-label={t(FLOW_ICON_LABEL[key])}
          className="grid aspect-square place-items-center rounded-lg border border-[#76a6847d] bg-[#fff8e9]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={FLOW_ICON_SRC[key]} alt="" className="h-[62%] w-[62%]" />
        </span>
      ))}
    </div>
  );
}
