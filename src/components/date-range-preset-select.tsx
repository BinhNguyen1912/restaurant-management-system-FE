'use client';

import { useState } from 'react';
import { format, isSameDay, subDays } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import { vi } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import {
  DATE_PRESETS,
  DATE_PRESET_LABELS,
  type DatePreset,
  presetRange,
  toIsoDay,
} from '@/lib/date-presets';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useI18n } from '@/i18n/locale-provider';

/** REUI c-calendar-16: quick ranges beside a range calendar. Changes apply atomically. */
export default function DateRangePresetSelect({
  value,
  onChange,
  className,
}: {
  value: DatePreset | undefined;
  onChange: (
    range: { from: string; to: string },
    preset: DatePreset | undefined,
  ) => void;
  className?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<DateRange | undefined>();
  const [month, setMonth] = useState(new Date());
  const [draftPreset, setDraftPreset] = useState<DatePreset | undefined>(value);

  return (
    /*
     * Nhãn nằm INLINE cạnh nút, không xếp trên.
     *
     * Bản trước dùng `flex-col` + nhãn phía trên nên cả khối cao 60px trong khi các điều khiển khác
     * trong cùng thanh (ô ngày, nút Reset/Tải lại) chỉ 40px — dù cha có `items-end`, khối này vẫn
     * cao hơn và đẩy lệch tâm 10px. Đo trên trình duyệt thấy rõ: 60px vs 40px.
     * Nhãn inline giữ nguyên nghĩa, và mọi điều khiển trong thanh cùng cao 40px.
     */
    <div
      className={`flex items-center gap-2 ${className ?? ''}`}
      data-testid="date-preset-select"
    >
      <span className="hidden whitespace-nowrap text-xs font-medium text-muted-foreground sm:inline">
        {t('Khoảng nhanh')}
      </span>
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) {
            const range = value ? presetRange(value) : undefined;
            setDate(range);
            setMonth(range?.from ?? new Date());
            setDraftPreset(value);
          }
          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-[190px] justify-start font-normal"
            aria-label={t('Chọn khoảng thời gian nhanh')}
          >
            <CalendarDays className="mr-2 size-4 shrink-0" aria-hidden />
            <span className="truncate">
              {value ? t(DATE_PRESET_LABELS[value]) : t('Chọn khoảng')}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-auto max-w-[calc(100vw-2rem)] p-0"
        >
          <div className="flex max-sm:flex-col">
            <div className="max-h-48 overflow-y-auto border-b p-2 sm:max-h-80 sm:w-48 sm:border-b-0 sm:border-r">
              {DATE_PRESETS.map((preset) => (
                <Button
                  type="button"
                  key={preset}
                  size="sm"
                  variant={draftPreset === preset ? 'secondary' : 'ghost'}
                  className="w-full justify-start"
                  onClick={() => {
                    const range = presetRange(preset);
                    setDate(range);
                    setMonth(range.from);
                    setDraftPreset(preset);
                  }}
                >
                  {t(DATE_PRESET_LABELS[preset])}
                </Button>
              ))}
            </div>
            <Calendar
              locale={vi}
              mode="range"
              month={month}
              onMonthChange={setMonth}
              selected={date}
              onSelect={(range) => {
                setDate(range);
                setDraftPreset(undefined);
              }}
            />
          </div>
          <div className="flex justify-end gap-2 border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
            >
              {t('Hủy')}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!date?.from || !date?.to}
              onClick={() => {
                if (!date?.from || !date?.to) return;
                onChange(
                  { from: toIsoDay(date.from), to: toIsoDay(date.to) },
                  draftPreset,
                );
                setOpen(false);
              }}
            >
              {t('Áp dụng')}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/**
 * Chọn MỘT ngày, cùng hình thức với `DateRangePresetSelect`.
 *
 * Màn Đặt bàn chỉ xem một ngày: timeline theo giờ của ngày đó, và BE nhận `fromDate`/`toDate` bằng
 * đầu/cuối ngày. Dùng range picker ở đó là sai ngữ nghĩa — người dùng chọn hai ngày mà màn hình chỉ
 * hiện được một.
 *
 * Vì sao vẫn là popover chứ không để `<input type="date">`: ô ngày native trông khác hẳn các bộ lọc
 * còn lại (Sổ quỹ, Sổ cái, Đối soát, Báo cáo, Đơn hàng) và không có mốc nhanh. Ở đây giữ đúng một
 * kiểu: bấm nút → chọn Hôm nay / Hôm qua / … hoặc bấm trên lịch → Áp dụng.
 */
export function DatePickerButton({
  value,
  onChange,
  className,
}: {
  /** `yyyy-MM-dd` theo giờ máy. */
  value: string;
  onChange: (day: string) => void;
  className?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(`${value}T00:00:00`) : undefined;
  const [month, setMonth] = useState(selected ?? new Date());
  const [draft, setDraft] = useState<Date | undefined>(selected);

  const quick: Array<[string, Date]> = [
    [t('Hôm nay'), new Date()],
    [t('Hôm qua'), subDays(new Date(), 1)],
    [t('7 ngày trước'), subDays(new Date(), 7)],
    [t('30 ngày trước'), subDays(new Date(), 30)],
  ];

  return (
    <div
      className={`flex items-center gap-2 ${className ?? ''}`}
      data-testid="date-picker-button"
    >
      {/*
        Nhãn INLINE, không xếp trên — cùng lý do đã ghi ở `DateRangePresetSelect`: nhãn trên làm
        khối cao 58px trong khi các nút cạnh nó cao 40px, nên hàng lọc lệch tâm (đo được 57px trên
        màn Sổ cái). Muốn giữ chữ "Ngày" mà vẫn thẳng hàng thì nhãn phải nằm ngang.
      */}
      <span className="hidden whitespace-nowrap text-xs font-medium text-muted-foreground sm:inline">
        {t('Ngày')}
      </span>
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) {
            setDraft(selected);
            setMonth(selected ?? new Date());
          }
          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-[170px] justify-start font-normal"
            aria-label={t('Chọn ngày')}
          >
            <CalendarDays className="mr-2 size-4 shrink-0" aria-hidden />
            <span className="truncate">
              {selected ? format(selected, 'dd/MM/yyyy') : t('Chọn ngày')}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-auto max-w-[calc(100vw-2rem)] p-0"
        >
          <div className="flex max-sm:flex-col">
            <div className="flex flex-col gap-0.5 border-b p-2 sm:w-40 sm:border-b-0 sm:border-r">
              {quick.map(([label, day]) => (
                <Button
                  key={label}
                  type="button"
                  size="sm"
                  variant={
                    draft && isSameDay(draft, day) ? 'secondary' : 'ghost'
                  }
                  className="justify-start"
                  onClick={() => {
                    setDraft(day);
                    setMonth(day);
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Calendar
              locale={vi}
              mode="single"
              month={month}
              onMonthChange={setMonth}
              selected={draft}
              onSelect={(day) => day && setDraft(day)}
            />
          </div>
          <div className="flex justify-end gap-2 border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
            >
              {t('Hủy')}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!draft}
              onClick={() => {
                if (!draft) return;
                onChange(toIsoDay(draft));
                setOpen(false);
              }}
            >
              {t('Áp dụng')}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
