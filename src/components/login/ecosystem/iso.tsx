import { LIGHT } from '@/components/login/ecosystem/palette';

/**
 * Phép chiếu isometric dùng chung cho MỌI hình minh hoạ.
 *
 * Vì sao phải gom về một chỗ: spec yêu cầu mọi asset "cùng góc nhìn, cùng hướng ánh sáng, cùng phong
 * cách hình khối". Ba tính chất đó không thể đạt được nếu mỗi hình tự vẽ tay toạ độ. Ở đây hình chỉ
 * khai báo **khối** (vị trí, kích thước, màu); hàm này dựng ra ba mặt phẳng có sẵn độ sáng + bóng đổ.
 * Sửa hằng số góc nhìn là cả bộ asset đổi cùng lúc — đó là điều kiện để chúng trông như một bộ.
 */

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

export type Iso3 = { x: number; y: number; z: number };

/** Toạ độ 3D → toạ độ màn hình trong khung `viewBox` của hình. */
export function project({ x, y, z }: Iso3): { X: number; Y: number } {
  return { X: (x - y) * COS30, Y: (x + y) * SIN30 - z };
}

const toPath = (points: { X: number; Y: number }[]) =>
  `${points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.X.toFixed(2)} ${point.Y.toFixed(2)}`).join(' ')} Z`;

/** Nhân độ sáng một màu hex — dựng mặt trên/trái/phải từ MỘT màu gốc. */
export function shade(hex: string, factor: number): string {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((channel) => channel + channel)
          .join('')
      : value;
  const channels = [0, 2, 4].map((offset) =>
    parseInt(full.slice(offset, offset + 2), 16),
  );
  const scaled = channels.map((channel) =>
    Math.max(0, Math.min(255, Math.round(channel * factor))),
  );
  return `#${scaled.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export type IsoBoxProps = {
  /** góc "trước-trái-dưới" của khối */
  at: Iso3;
  /** rộng theo trục x */
  w: number;
  /** sâu theo trục y */
  d: number;
  /** cao theo trục z */
  h: number;
  /** màu gốc; ba mặt suy ra theo cùng một hướng sáng */
  color: string;
  opacity?: number;
};

/**
 * Một khối hộp isometric: bóng + mặt trái (khuất sáng) + mặt phải (hứng sáng) + mặt trên.
 *
 * Vẽ theo thứ tự xa → gần nên khối sau đè khối trước đúng chiều sâu mà không cần z-index.
 */
export function IsoBox({ at, w, d, h, color, opacity = 1 }: IsoBoxProps) {
  const { x, y, z } = at;

  const top = [
    project({ x, y, z: z + h }),
    project({ x: x + w, y, z: z + h }),
    project({ x: x + w, y: y + d, z: z + h }),
    project({ x, y: y + d, z: z + h }),
  ];
  // mặt phải: phía +y (hướng về người xem, bên phải trên màn hình)
  const right = [
    project({ x, y: y + d, z }),
    project({ x: x + w, y: y + d, z }),
    project({ x: x + w, y: y + d, z: z + h }),
    project({ x, y: y + d, z: z + h }),
  ];
  // mặt trái: phía +x (hướng về người xem, bên trái trên màn hình)
  const left = [
    project({ x: x + w, y, z }),
    project({ x: x + w, y: y + d, z }),
    project({ x: x + w, y: y + d, z: z + h }),
    project({ x: x + w, y, z: z + h }),
  ];

  return (
    <g opacity={opacity}>
      {/*
        KHÔNG vẽ bóng riêng cho từng khối.

        Đã thử và phải bỏ: mỗi khối một elip tối ở `z = 0` sinh ra những vệt đen rời nằm dưới cả cụm
        (thấy rõ trên ảnh chụp: các "vết dầu" rải khắp nền). Bóng phải là MỘT khối liền dưới cả hình —
        xem `GroundShadow`, do từng illustration tự đặt.
      */}
      <path d={toPath(left)} fill={shade(color, LIGHT.left)} />
      <path d={toPath(right)} fill={shade(color, LIGHT.right)} />
      <path d={toPath(top)} fill={shade(color, LIGHT.top)} />
    </g>
  );
}

/**
 * Một bóng nền duy nhất dưới cả hình.
 *
 * Thay cho bóng từng khối: mắt đọc một vệt tối liền dưới vật thể là "vật đứng trên sàn"; nhiều vệt
 * tối rời nhau là "có lỗ trên sàn".
 */
export function GroundShadow({
  cx = 48,
  cy = 74,
  rx = 25,
  ry = 6.5,
}: {
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
}) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={LIGHT.shadow} />;
}
