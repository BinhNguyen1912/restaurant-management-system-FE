import {
  endOfDay,
  endOfMonth,
  endOfQuarter,
  endOfWeek,
  endOfYear,
  startOfDay,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subQuarters,
  subWeeks,
  subYears,
} from 'date-fns';

/**
 * Các mốc thời gian dùng chung cho mọi màn Tài chính.
 *
 * Để ở một chỗ vì bốn màn (sổ quỹ, nhật ký sổ cái, đối soát, báo cáo doanh thu) phải hiểu "tháng
 * trước" GIỐNG NHAU. Mỗi màn tự tính là ba chỗ lệch nhau ngay lần sửa đầu tiên, và lệch một ngày ở
 * đối soát nghĩa là lệch tiền.
 *
 * Tuần bắt đầu **Thứ Hai** (`weekStartsOn: 1`) — quán Việt Nam tính tuần theo lịch làm việc, không
 * theo chủ nhật kiểu Mỹ.
 */
export const DATE_PRESETS = [
  'today',
  'yesterday',
  'thisWeek',
  'lastWeek',
  'thisMonth',
  'lastMonth',
  'thisQuarter',
  'lastQuarter',
  'thisYear',
  'lastYear',
  'last30Days',
  'monthToDate',
  'yearToDate',
  'weekToDate',
] as const;

export type DatePreset = (typeof DATE_PRESETS)[number];

/** Nhãn tiếng Việt của từng mốc — dùng trực tiếp trong ô chọn. */
export const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  today: 'Hôm nay',
  yesterday: 'Hôm qua',
  thisWeek: 'Tuần này',
  lastWeek: 'Tuần trước',
  thisMonth: 'Tháng này',
  lastMonth: 'Tháng trước',
  thisQuarter: 'Quý này',
  lastQuarter: 'Quý trước',
  thisYear: 'Năm nay',
  lastYear: 'Năm trước',
  last30Days: '30 ngày gần nhất',
  monthToDate: 'Từ đầu tháng đến hiện tại',
  yearToDate: 'Từ đầu năm đến hiện tại',
  weekToDate: 'Từ đầu tuần đến hiện tại',
};

const WEEK_OPTIONS = { weekStartsOn: 1 as const };

/**
 * Khoảng ngày của một mốc.
 *
 * `now` truyền vào để test biên được (cuối tháng, đổi năm, tháng 2) mà không phải đợi đồng hồ.
 * `end` luôn là **cuối ngày**: mốc "hôm nay" phải bao trọn đơn lúc 23:59, nếu không thì bữa tối
 * biến mất khỏi báo cáo.
 */
export function presetRange(
  preset: DatePreset,
  now: Date = new Date(),
): { from: Date; to: Date } {
  switch (preset) {
    case 'today':
      return { from: startOfDay(now), to: endOfDay(now) };
    case 'yesterday': {
      const day = subDays(now, 1);
      return { from: startOfDay(day), to: endOfDay(day) };
    }
    case 'thisWeek':
      return {
        from: startOfWeek(now, WEEK_OPTIONS),
        to: endOfWeek(now, WEEK_OPTIONS),
      };
    case 'lastWeek': {
      const week = subWeeks(now, 1);
      return {
        from: startOfWeek(week, WEEK_OPTIONS),
        to: endOfWeek(week, WEEK_OPTIONS),
      };
    }
    case 'thisMonth':
      return { from: startOfMonth(now), to: endOfMonth(now) };
    case 'lastMonth': {
      const month = subMonths(now, 1);
      return { from: startOfMonth(month), to: endOfMonth(month) };
    }
    case 'thisQuarter':
      return { from: startOfQuarter(now), to: endOfQuarter(now) };
    case 'lastQuarter': {
      const quarter = subQuarters(now, 1);
      return { from: startOfQuarter(quarter), to: endOfQuarter(quarter) };
    }
    case 'thisYear':
      return { from: startOfYear(now), to: endOfYear(now) };
    case 'lastYear': {
      const year = subYears(now, 1);
      return { from: startOfYear(year), to: endOfYear(year) };
    }
    /**
     * "30 ngày gần nhất" tính cả hôm nay: hôm nay + 29 ngày trước = 30 ngày. Dùng `subDays(30)`
     * là 31 ngày — lệch một ngày so với câu chữ và so với báo cáo của ngân hàng.
     */
    case 'last30Days':
      return { from: startOfDay(subDays(now, 29)), to: endOfDay(now) };
    case 'monthToDate':
      return { from: startOfMonth(now), to: endOfDay(now) };
    case 'yearToDate':
      return { from: startOfYear(now), to: endOfDay(now) };
    case 'weekToDate':
      return { from: startOfWeek(now, WEEK_OPTIONS), to: endOfDay(now) };
  }
}

/** `yyyy-MM-dd` theo giờ máy — đúng định dạng `type="date"` và tham số của BE. */
export function toIsoDay(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
