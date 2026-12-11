import { ECOPALETTE } from '@/components/login/ecosystem/palette';
import { IsoBox } from '@/components/login/ecosystem/iso';

/**
 * Bộ hình minh hoạ isometric cho từng nghiệp vụ.
 *
 * Mỗi hình là một `miniature object` độc lập: cùng góc nhìn 30°, cùng hướng sáng từ trên-phải, cùng
 * bảng màu, cùng độ dày nét. Nhờ vậy 9 hình cạnh nhau đọc như một bộ được vẽ bởi cùng một người, chứ
 * không phải 9 icon lấy từ ba bộ khác nhau.
 *
 * Tất cả dùng chung `viewBox` 0 0 96 96 để khi đặt cạnh nhau thì cùng tỉ lệ; hình được phép mọc ra
 * ngoài khung một chút (bóng đổ, giấy tờ) nên `overflow: visible`.
 *
 * KHÔNG có animation trong các file này: chuyển động do lớp ngoài điều khiển (floating, workflow
 * highlight, micro-motion khi luồng nghiệp vụ đi qua). Một hình tự chạy khi phần còn lại đứng yên sẽ
 * phá đúng cái cảm giác "cả hệ đang vận hành" mà thiết kế cần.
 *
 * Chỉ vẽ nghiệp vụ CÓ trong hệ thống (`src/routes` của BE): gọi món QR, đặt bàn + cọc, bếp, kho +
 * công thức + kiểm kê + mua hàng, thanh toán + sổ, khách hàng + điểm + voucher, nhân viên + ca két,
 * báo cáo. Không có chấm công/bảng lương nên không có hình cho chúng.
 */

/* Kính phản chiếu: trắng trung tính, không còn ánh kem của palette cũ. */
const GLASS = 'rgba(255,255,255,0.28)';

type FrameProps = {
  label: string;
  size?: number;
  className?: string;
  children: React.ReactNode;
};

function Frame({
  label,
  size = 96,
  className,
  children,
  compact = false,
}: FrameProps & { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 96 96"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={label}
      style={{ overflow: 'visible' }}
    >
      {/*
        Chuẩn hoá khung nhìn cho CẢ BỘ.

        Mỗi hình vẽ bằng toạ độ isometric tính từ gốc nên phần thân nằm lệch góc dưới-trái và chỉ chiếm
        khoảng một phần ba `viewBox`. Không chuẩn hoá thì mỗi "module" hiện ra bé xíu, cách xa nhãn của
        nó, và bóng đổ trôi khỏi vật. Một phép biến đổi ở đây áp cho mọi hình nên chúng vẫn cùng tỉ lệ
        và cùng tâm — điều kiện để bộ asset đọc như do một người vẽ.

        `compact` dùng cho tâm (nhà hàng): hình đó đã tự vẽ to hơn, phóng thêm sẽ tràn ra ngoài khung
        và đè lên các module xung quanh.
      */}
      <defs>
        {/*
          Một bóng mềm dùng chung cho cả bộ.

          Vì sao dùng `feGaussianBlur` chứ không vẽ elip tối: elip cứng đọc ra thành "vệt dầu" trên
          nền (đã thấy rõ trên ảnh chụp) vì nó không dính vào vật thể. Bóng mờ, đặt đúng đáy khối, mới
          đọc ra là "vật đứng trên mặt phẳng".
        */}
        <filter id="eco-shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>

      {/*
        Neo vào TÂM KHỐI, không phải gốc toạ độ.

        Toạ độ isometric của mỗi hình nằm trong khoảng x/y 0..48, z 0..30 nên tâm khối quanh (24,20).
        Trước đây neo vào (24,34): đó là lý do bóng nền (vẽ ở `z=0`, y≈74) bị đẩy xuống rất xa và trôi
        thành vệt tối rời rạc. Neo đúng tâm khối thì hình và bóng đi cùng nhau.
      */}
      <g
        transform={
          compact
            ? 'translate(48 48) scale(1.2) translate(-24 -22)'
            : 'translate(48 48) scale(1.66) translate(-24 -22)'
        }
      >
        <ellipse
          cx="24"
          cy="46"
          rx="17"
          ry="4.6"
          fill="rgba(0,0,0,0.34)"
          filter="url(#eco-shadow)"
        />
        {children}
      </g>
    </svg>
  );
}

/** Tâm hệ sinh thái: nhà hàng — mặt tiền, cửa kính, bàn, quầy tiếp đón, cây xanh. */
export function RestaurantCenter({
  size = 400,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Mô hình nhà hàng Qrder"
      size={size}
      className={className}
      compact
    >
      {/* bệ */}
      <IsoBox
        at={{ x: 5, y: 5, z: 0 }}
        w={34}
        d={34}
        h={3}
        color={ECOPALETTE.surface}
      />
      {/* thân nhà */}
      <IsoBox
        at={{ x: 9, y: 9, z: 3 }}
        w={26}
        d={26}
        h={16}
        color={ECOPALETTE.top}
      />

      {/* mặt kính: nét mảnh, không tô đặc để còn thấy bàn bên trong */}
      <g stroke={GLASS} strokeWidth="0.85" fill="none" strokeLinecap="round">
        <path d="M19 29 L19 13 M25 29 L25 13 M31 29 L31 13" />
        <path d="M12 23 L35 23" opacity="0.55" />
      </g>

      {/* bàn ăn bên trong */}
      <IsoBox
        at={{ x: 14, y: 15, z: 3 }}
        w={6}
        d={6}
        h={2.2}
        color={ECOPALETTE.cream}
      />
      <IsoBox
        at={{ x: 23, y: 18, z: 3 }}
        w={5}
        d={5}
        h={2.2}
        color={ECOPALETTE.cream}
      />

      {/* quầy tiếp đón, màu champagne */}
      <IsoBox
        at={{ x: 11, y: 31, z: 3 }}
        w={12}
        d={4}
        h={4.6}
        color={ECOPALETTE.accent}
      />

      {/* mái: hai mặt nghiêng tạo cảm giác kiến trúc */}
      <path
        d="M11 11 L47 11 L36 5 L22 5 Z"
        fill={ECOPALETTE.deep}
        opacity="0.92"
      />
      <path d="M11 11 L22 5 L22 8 L11 14 Z" fill={ECOPALETTE.left} />
      <path d="M47 11 L36 5 L36 8 L47 14 Z" fill={ECOPALETTE.right} />
      {/* biển hiệu */}
      <rect
        x="21"
        y="9.6"
        width="12"
        height="2.6"
        rx="1"
        fill={ECOPALETTE.accent}
        opacity="0.95"
      />

      {/* cây hai bên */}
      <IsoBox
        at={{ x: 3, y: 29, z: 3 }}
        w={2.2}
        d={2.2}
        h={3.6}
        color={ECOPALETTE.deep}
      />
      <circle cx="4.1" cy="9.4" r="3.8" fill={ECOPALETTE.top} />
      <circle cx="2.8" cy="11.2" r="2.4" fill={ECOPALETTE.surface} />
      <IsoBox
        at={{ x: 39, y: 11, z: 3 }}
        w={2.2}
        d={2.2}
        h={3.6}
        color={ECOPALETTE.deep}
      />
      <circle cx="40" cy="10" r="3.4" fill={ECOPALETTE.top} />
      <circle cx="41.3" cy="11.8" r="2.1" fill={ECOPALETTE.surface} />

      {/* chi tiết nhỏ */}
      <circle cx="23" cy="7.6" r="1.1" fill={ECOPALETTE.accent} opacity="0.9" />
      <path
        d="M29 38 L33 38 L33 41 L29 41 Z"
        fill={ECOPALETTE.cream}
        opacity="0.7"
      />
    </Frame>
  );
}

/** Gọi món QR: điện thoại dựng trên bàn, menu trượt ra. */
export function QrOrdering({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame label="Gọi món bằng QR tại bàn" size={size} className={className}>
      {/* bàn */}
      <IsoBox
        at={{ x: 6, y: 20, z: 0 }}
        w={26}
        d={16}
        h={3}
        color={ECOPALETTE.surface}
      />
      {/* điện thoại dựng nghiêng trên bàn */}
      <IsoBox
        at={{ x: 15, y: 24, z: 3 }}
        w={9}
        d={4}
        h={13}
        color={ECOPALETTE.deep}
      />
      <path
        d="M16.4 9.4 L23 9.4 L23 26 L16.4 26 Z"
        fill={ECOPALETTE.cream}
        opacity="0.95"
      />
      {/* mã QR trên màn hình */}
      <g fill={ECOPALETTE.deep} opacity="0.75">
        <rect x="17.4" y="11.4" width="2.4" height="2.4" />
        <rect x="20.6" y="11.4" width="1.6" height="1.6" />
        <rect x="17.4" y="15" width="1.6" height="1.6" />
        <rect x="19.6" y="15.6" width="2.4" height="2.4" />
        <rect x="17.4" y="19.2" width="2.4" height="2.4" />
        <rect x="20.8" y="19.6" width="1.6" height="1.6" />
      </g>
      {/* menu trượt ra, hơi nâng khỏi mặt bàn */}
      <g transform="translate(6 6) rotate(-6)">
        <rect
          x="24"
          y="20"
          width="16"
          height="20"
          rx="2"
          fill={ECOPALETTE.cream}
        />
        <rect
          x="26"
          y="23"
          width="12"
          height="2"
          rx="1"
          fill={ECOPALETTE.accentDeep}
          opacity="0.8"
        />
        <rect
          x="26"
          y="27"
          width="9"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.left}
          opacity="0.45"
        />
        <rect
          x="26"
          y="30"
          width="11"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.left}
          opacity="0.45"
        />
        <rect
          x="26"
          y="33"
          width="7"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.left}
          opacity="0.45"
        />
      </g>
      {/* ly nước cho có không gian bàn */}
      <IsoBox
        at={{ x: 26, y: 27, z: 3 }}
        w={2.4}
        d={2.4}
        h={3}
        color={ECOPALETTE.cream}
      />
    </Frame>
  );
}

/** Đặt bàn: sơ đồ bàn + phiếu xác nhận có dấu cọc. */
export function Reservation({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Đặt bàn, sơ đồ bàn và tiền cọc"
      size={size}
      className={className}
    >
      {/* sàn */}
      <IsoBox
        at={{ x: 5, y: 18, z: 0 }}
        w={28}
        d={18}
        h={2.6}
        color={ECOPALETTE.surface}
      />
      {/* ba bàn nhỏ trên sơ đồ: một bàn đã đặt (champagne) */}
      <IsoBox
        at={{ x: 10, y: 22, z: 2.6 }}
        w={6}
        d={6}
        h={2.4}
        color={ECOPALETTE.cream}
      />
      <IsoBox
        at={{ x: 20, y: 22, z: 2.6 }}
        w={6}
        d={6}
        h={2.4}
        color={ECOPALETTE.accent}
      />
      <IsoBox
        at={{ x: 15, y: 29, z: 2.6 }}
        w={6}
        d={6}
        h={2.4}
        color={ECOPALETTE.cream}
      />
      {/* phiếu xác nhận dựng đứng, hơi xoay */}
      <g transform="translate(34 10) rotate(7)">
        <rect
          x="0"
          y="0"
          width="16"
          height="22"
          rx="2"
          fill={ECOPALETTE.cream}
        />
        <rect
          x="2.4"
          y="3"
          width="9"
          height="2"
          rx="1"
          fill={ECOPALETTE.left}
          opacity="0.5"
        />
        <rect
          x="2.4"
          y="7"
          width="11"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.left}
          opacity="0.35"
        />
        <rect
          x="2.4"
          y="10"
          width="8"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.left}
          opacity="0.35"
        />
        {/* dấu cọc */}
        <circle cx="8" cy="16.4" r="3.2" fill={ECOPALETTE.accent} />
        <path
          d="M6.6 16.4 L7.8 17.6 L9.6 15.4"
          stroke={ECOPALETTE.deep}
          strokeWidth="1.1"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </Frame>
  );
}

/** Nhà bếp: khay món + phiếu chế biến trên màn hình KDS. */
export function Kitchen({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Màn hình bếp nhận đơn và điều phối chế biến"
      size={size}
      className={className}
    >
      {/* bàn chế biến */}
      <IsoBox
        at={{ x: 6, y: 20, z: 0 }}
        w={26}
        d={16}
        h={3.4}
        color={ECOPALETTE.surface}
      />
      {/* màn hình KDS dựng */}
      <g transform="translate(24 12)">
        <rect
          x="0"
          y="0"
          width="20"
          height="14"
          rx="1.8"
          fill={ECOPALETTE.deep}
        />
        <rect
          x="1.6"
          y="1.8"
          width="16.8"
          height="10.4"
          rx="1.2"
          fill={ECOPALETTE.top}
          opacity="0.9"
        />
        {/* các dòng phiếu */}
        <rect
          x="3.2"
          y="3.6"
          width="7"
          height="1.4"
          rx="0.7"
          fill={ECOPALETTE.accent}
        />
        <rect
          x="3.2"
          y="6.4"
          width="11"
          height="1.2"
          rx="0.6"
          fill={ECOPALETTE.cream}
          opacity="0.7"
        />
        <rect
          x="3.2"
          y="9"
          width="9"
          height="1.2"
          rx="0.6"
          fill={ECOPALETTE.cream}
          opacity="0.5"
        />
        <path
          d="M10 14 L10 17 L8 17 L12 21 L16 17 L14 17 L14 14 Z"
          fill={ECOPALETTE.left}
          opacity="0.6"
        />
      </g>
      {/* khay món */}
      <g transform="translate(12 34)">
        <ellipse
          cx="8"
          cy="6"
          rx="8"
          ry="3.6"
          fill={ECOPALETTE.cream}
          opacity="0.95"
        />
        <ellipse
          cx="8"
          cy="5.4"
          rx="5.6"
          ry="2.4"
          fill={ECOPALETTE.accentDeep}
          opacity="0.85"
        />
        <ellipse cx="8" cy="5" rx="3.2" ry="1.3" fill={ECOPALETTE.accent} />
      </g>
      {/* hơi nóng */}
      <g
        stroke={ECOPALETTE.muted}
        strokeWidth="0.8"
        fill="none"
        opacity="0.5"
        strokeLinecap="round"
      >
        <path d="M18 32 C16.6 30 19 28.6 17.8 26.8" />
        <path d="M22 31.4 C20.8 29.6 23 28.2 21.8 26.6" />
      </g>
    </Frame>
  );
}

/** Kho nguyên liệu: thùng hàng, rau củ, phiếu kiểm kê. */
export function Inventory({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Kho nguyên liệu, công thức và kiểm kê"
      size={size}
      className={className}
    >
      <IsoBox
        at={{ x: 4, y: 18, z: 0 }}
        w={28}
        d={18}
        h={2.6}
        color={ECOPALETTE.surface}
      />
      {/* hai thùng hàng chồng */}
      <IsoBox
        at={{ x: 8, y: 22, z: 2.6 }}
        w={9}
        d={9}
        h={7}
        color={ECOPALETTE.accentDeep}
      />
      <IsoBox
        at={{ x: 9.6, y: 23.6, z: 9.6 }}
        w={6}
        d={6}
        h={5}
        color={ECOPALETTE.accent}
      />
      {/* thùng thứ hai thấp hơn */}
      <IsoBox
        at={{ x: 20, y: 24, z: 2.6 }}
        w={8}
        d={8}
        h={5.4}
        color={ECOPALETTE.top}
      />
      {/* rau củ: mấy cụm tròn nhỏ */}
      <circle cx="16" cy="14.4" r="2.6" fill={ECOPALETTE.top} />
      <circle cx="13.8" cy="15.6" r="1.9" fill={ECOPALETTE.surface} />
      <circle
        cx="26"
        cy="19.4"
        r="2.1"
        fill={ECOPALETTE.accent}
        opacity="0.9"
      />
      {/* phiếu kiểm kê */}
      <g transform="translate(33 16) rotate(6)">
        <rect
          x="0"
          y="0"
          width="13"
          height="18"
          rx="1.6"
          fill={ECOPALETTE.cream}
        />
        <rect
          x="2"
          y="2.6"
          width="9"
          height="1.4"
          rx="0.7"
          fill={ECOPALETTE.left}
          opacity="0.5"
        />
        <g stroke={ECOPALETTE.left} strokeWidth="0.9" opacity="0.45">
          <path d="M2.4 7 H9 M2.4 10 H11 M2.4 13 H8" />
        </g>
        <circle cx="9.6" cy="15.4" r="1.7" fill={ECOPALETTE.accent} />
      </g>
    </Frame>
  );
}

/** Thanh toán: máy POS, hoá đơn trượt ra, thẻ. */
export function Payment({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Thanh toán, máy POS và hoá đơn"
      size={size}
      className={className}
    >
      <IsoBox
        at={{ x: 8, y: 20, z: 0 }}
        w={26}
        d={15}
        h={3}
        color={ECOPALETTE.surface}
      />
      {/* thân POS */}
      <IsoBox
        at={{ x: 16, y: 24, z: 3 }}
        w={11}
        d={8}
        h={9}
        color={ECOPALETTE.deep}
      />
      {/* màn hình nghiêng */}
      <path d="M17.4 12.6 L27 12.6 L29 5.6 L19.4 5.6 Z" fill={ECOPALETTE.top} />
      <path
        d="M18.6 11.4 L26.2 11.4 L27.8 6.6 L20.2 6.6 Z"
        fill={ECOPALETTE.accent}
        opacity="0.85"
      />
      {/* hoá đơn trượt ra khỏi máy */}
      <g transform="translate(6 2) rotate(-4)">
        <path
          d="M24 14 L38 14 L38 32 L35.5 30.4 L33 32 L30.5 30.4 L28 32 L25.5 30.4 L24 32 Z"
          fill={ECOPALETTE.cream}
        />
        <g stroke={ECOPALETTE.left} strokeWidth="0.9" opacity="0.45">
          <path d="M26.4 18 H35.6 M26.4 21.4 H33.4 M26.4 24.8 H35.6" />
        </g>
        <rect
          x="26.4"
          y="27.4"
          width="6"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.accent}
        />
      </g>
      {/* thẻ thanh toán */}
      <g transform="translate(34 30) rotate(-12)">
        <rect
          x="0"
          y="0"
          width="14"
          height="9"
          rx="1.6"
          fill={ECOPALETTE.accentDeep}
        />
        <rect
          x="1.4"
          y="5.4"
          width="6"
          height="1.4"
          rx="0.7"
          fill={ECOPALETTE.deep}
          opacity="0.5"
        />
        <rect
          x="1.4"
          y="2"
          width="3.4"
          height="2.4"
          rx="0.6"
          fill={ECOPALETTE.cream}
          opacity="0.8"
        />
      </g>
    </Frame>
  );
}

/** Khách hàng & loyalty: thẻ thành viên, điểm, voucher. */
export function Loyalty({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Khách hàng, điểm tích luỹ và voucher"
      size={size}
      className={className}
    >
      {/* hai thẻ xếp lớp */}
      <g transform="translate(20 30) rotate(-8)">
        <rect
          x="0"
          y="0"
          width="26"
          height="16"
          rx="2.4"
          fill={ECOPALETTE.top}
        />
        <rect
          x="2"
          y="2"
          width="22"
          height="12"
          rx="1.8"
          fill={ECOPALETTE.surface}
          opacity="0.6"
        />
      </g>
      <g transform="translate(22 24) rotate(4)">
        <rect
          x="0"
          y="0"
          width="28"
          height="17"
          rx="2.6"
          fill={ECOPALETTE.accent}
        />
        <circle cx="6" cy="6.4" r="2.6" fill={ECOPALETTE.deep} opacity="0.55" />
        <rect
          x="11"
          y="5.2"
          width="11"
          height="1.6"
          rx="0.8"
          fill={ECOPALETTE.deep}
          opacity="0.45"
        />
        <rect
          x="4"
          y="11.4"
          width="8"
          height="1.4"
          rx="0.7"
          fill={ECOPALETTE.deep}
          opacity="0.3"
        />
        {/* sao tích điểm */}
        <path
          d="M21 11 l1.1 2.2 2.4 .35 -1.75 1.7 .4 2.4 -2.15-1.15 -2.15 1.15 .4-2.4 -1.75-1.7 2.4-.35 Z"
          fill={ECOPALETTE.cream}
          opacity="0.9"
        />
      </g>
      {/* voucher */}
      <g transform="translate(30 40) rotate(-10)">
        <path
          d="M0 0 H20 V5 a2 2 0 0 0 0 4 V9 H0 V5 a2 2 0 0 0 0 -4 Z"
          fill={ECOPALETTE.cream}
        />
        <rect
          x="3"
          y="3"
          width="7"
          height="1.4"
          rx="0.7"
          fill={ECOPALETTE.accentDeep}
        />
        <rect
          x="3"
          y="6"
          width="9"
          height="1.2"
          rx="0.6"
          fill={ECOPALETTE.left}
          opacity="0.35"
        />
      </g>
    </Frame>
  );
}

/** Nhân viên & ca két: thẻ nhân viên, bảng ca. */
export function Staff({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Nhân viên, phân quyền và ca két"
      size={size}
      className={className}
    >
      <IsoBox
        at={{ x: 8, y: 20, z: 0 }}
        w={24}
        d={14}
        h={2.6}
        color={ECOPALETTE.surface}
      />
      {/* thẻ nhân viên dựng đứng */}
      <g transform="translate(12 14) rotate(-6)">
        <rect
          x="0"
          y="0"
          width="17"
          height="24"
          rx="2.2"
          fill={ECOPALETTE.cream}
        />
        <circle cx="8.5" cy="7.4" r="3.4" fill={ECOPALETTE.top} />
        <circle cx="8.5" cy="6.4" r="1.5" fill={ECOPALETTE.cream} />
        <path
          d="M6.2 9.6 a2.9 2.9 0 0 1 4.6 0"
          fill={ECOPALETTE.cream}
          opacity="0.9"
        />
        <rect
          x="3.6"
          y="13.6"
          width="9.8"
          height="1.5"
          rx="0.75"
          fill={ECOPALETTE.left}
          opacity="0.45"
        />
        <rect
          x="3.6"
          y="16.6"
          width="7"
          height="1.2"
          rx="0.6"
          fill={ECOPALETTE.left}
          opacity="0.3"
        />
        <rect
          x="3.6"
          y="19.4"
          width="10.4"
          height="1.8"
          rx="0.9"
          fill={ECOPALETTE.accent}
          opacity="0.85"
        />
      </g>
      {/* bảng ca làm */}
      <g transform="translate(34 16)">
        <rect
          x="0"
          y="0"
          width="20"
          height="15"
          rx="1.8"
          fill={ECOPALETTE.deep}
          opacity="0.92"
        />
        <g fill={ECOPALETTE.cream} opacity="0.55">
          <rect x="2" y="2.4" width="6" height="1.3" rx="0.65" />
          <rect x="2" y="5.6" width="9" height="1.3" rx="0.65" />
          <rect x="2" y="8.8" width="7" height="1.3" rx="0.65" />
        </g>
        <g fill={ECOPALETTE.accent}>
          <rect x="13" y="2.4" width="4.6" height="1.3" rx="0.65" />
          <rect x="13" y="8.8" width="4.6" height="1.3" rx="0.65" />
        </g>
      </g>
    </Frame>
  );
}

/** Báo cáo: màn hình phân tích với cột và đường, không số liệu giả. */
export function Analytics({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Frame
      label="Thống kê và báo cáo vận hành"
      size={size}
      className={className}
    >
      <IsoBox
        at={{ x: 8, y: 20, z: 0 }}
        w={26}
        d={16}
        h={2.8}
        color={ECOPALETTE.surface}
      />
      {/* màn hình dựng, hơi nghiêng */}
      <g transform="translate(13 10)">
        <rect
          x="0"
          y="0"
          width="27"
          height="19"
          rx="2.2"
          fill={ECOPALETTE.deep}
        />
        <rect
          x="1.8"
          y="1.8"
          width="23.4"
          height="15.4"
          rx="1.4"
          fill={ECOPALETTE.top}
          opacity="0.35"
        />
        {/* cột */}
        <g fill={ECOPALETTE.accent}>
          <rect x="4" y="10.6" width="2.4" height="4.6" rx="0.5" />
          <rect x="7.6" y="8" width="2.4" height="7.2" rx="0.5" />
          <rect x="11.2" y="11.6" width="2.4" height="3.6" rx="0.5" />
        </g>
        <g fill={ECOPALETTE.cream} opacity="0.8">
          <rect x="14.8" y="6.4" width="2.4" height="8.8" rx="0.5" />
          <rect x="18.4" y="9" width="2.4" height="6.2" rx="0.5" />
        </g>
        {/* đường xu hướng */}
        <path
          d="M3.4 12.4 L7.6 10 L11.4 12.2 L15.6 7.6 L20.4 9.4"
          fill="none"
          stroke={ECOPALETTE.cream}
          strokeWidth="1"
          opacity="0.75"
          strokeLinecap="round"
        />
        <circle cx="20.4" cy="9.4" r="1.2" fill={ECOPALETTE.accent} />
      </g>
      {/* chân đế */}
      <path
        d="M25 29 L27.6 29 L27.6 32 L25 32 Z"
        fill={ECOPALETTE.left}
        opacity="0.7"
      />
    </Frame>
  );
}
