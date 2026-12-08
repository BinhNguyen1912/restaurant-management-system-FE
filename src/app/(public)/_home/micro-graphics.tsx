/* eslint-disable @next/next/no-img-element */

/**
 * Biểu đồ nhỏ trong thẻ thông tin của phần "Qrder vận hành ra sao?".
 *
 * Bản giao vẽ bốn SVG nội tuyến nặng ~2.4 kB mỗi cái, toàn bộ là hình tĩnh; ở đây
 * tách ra một chỗ để phần JSX của section đọc được như markup thật.
 */

export function MicroGraphicOrder() {
  return (
    <svg className="micro-graphic" viewBox="0 0 180 72" aria-hidden="true">
      <rect x="12" y="7" width="36" height="58" rx="8" fill="#152d48" />
      <rect x="17" y="15" width="26" height="41" rx="3" fill="#eaf2ff" />
      <path
        d="M22 22h7v7h-7zm11 0h6v7h-6zm-11 11h7v6h-7zm10 1h7v6h-7z"
        fill="#4f76b4"
      />
      <path
        d="M51 36h72"
        stroke="#a7bbd5"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <circle className="micro-travel" cx="55" cy="36" r="5" fill="#f15a24" />
      <rect
        x="125"
        y="14"
        width="42"
        height="43"
        rx="7"
        fill="#fff"
        stroke="#b9c9db"
        strokeWidth="2"
      />
      <path
        d="M133 25h25m-25 7h18m-18 7h23"
        stroke="#6d88ab"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MicroGraphicKitchen() {
  return (
    <svg className="micro-graphic" viewBox="0 0 180 72" aria-hidden="true">
      <rect
        x="10"
        y="18"
        width="43"
        height="38"
        rx="7"
        fill="#fff4dd"
        stroke="#e7c887"
      />
      <rect
        x="69"
        y="18"
        width="43"
        height="38"
        rx="7"
        fill="#e5f0ff"
        stroke="#a9c8ed"
      />
      <rect
        x="128"
        y="18"
        width="43"
        height="38"
        rx="7"
        fill="#e5f5e8"
        stroke="#abd7b6"
      />
      <path
        d="M20 27h22m-22 8h16m-16 8h19M79 27h22m-22 8h16m-16 8h19M138 27h22m-22 8h16m-16 8h19"
        stroke="#8b9fb5"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M53 37h16m43 0h16"
        stroke="#9db4d0"
        strokeWidth="2"
        strokeDasharray="3 3"
      />
      <circle
        className="micro-kitchen-pulse"
        cx="90"
        cy="50"
        r="4"
        fill="#2f75d1"
      />
    </svg>
  );
}

export function MicroGraphicPayment() {
  return (
    <svg className="micro-graphic" viewBox="0 0 180 72" aria-hidden="true">
      <path
        d="M16 12h55v49l-7-5-8 5-8-5-8 5-8-5-8 5-8-5Z"
        fill="#fff"
        stroke="#c7d2de"
        strokeWidth="2"
      />
      <path
        d="M25 25h35m-35 8h27m-27 8h31"
        stroke="#a1b4c6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M73 36h31"
        stroke="#9db4d0"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <g className="micro-card">
        <rect x="108" y="23" width="42" height="27" rx="5" fill="#275ca9" />
        <path d="M108 33h42" stroke="#bcd4f6" strokeWidth="5" />
      </g>
      <circle className="micro-check" cx="153" cy="22" r="13" fill="#d6f2da" />
      <path
        className="micro-check-mark"
        d="m147 22 4 4 8-9"
        fill="none"
        stroke="#279158"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MicroGraphicManage() {
  return (
    <svg className="micro-graphic" viewBox="0 0 180 72" aria-hidden="true">
      <rect
        x="17"
        y="10"
        width="146"
        height="52"
        rx="8"
        fill="#fff"
        stroke="#bdcbdc"
        strokeWidth="2"
      />
      <path d="M28 51h124" stroke="#d9e3eb" strokeWidth="2" />
      <rect
        className="micro-bar bar-one"
        x="37"
        y="38"
        width="16"
        height="13"
        rx="3"
        fill="#92b6ed"
      />
      <rect
        className="micro-bar bar-two"
        x="64"
        y="30"
        width="16"
        height="21"
        rx="3"
        fill="#6e9fdf"
      />
      <rect
        className="micro-bar bar-three"
        x="91"
        y="22"
        width="16"
        height="29"
        rx="3"
        fill="#447bcb"
      />
      <rect
        className="micro-bar bar-four"
        x="118"
        y="15"
        width="16"
        height="36"
        rx="3"
        fill="#265ca9"
      />
    </svg>
  );
}
