'use client'

import { CalendarDays } from 'lucide-react'

import {
  DATE_PRESETS,
  DATE_PRESET_LABELS,
  type DatePreset,
  presetRange,
  toIsoDay,
} from '@/lib/date-presets'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useI18n } from '@/i18n/locale-provider'

/**
 * Chọn nhanh khoảng ngày cho các màn Tài chính.
 *
 * Vì sao là ô chọn chứ không phải hàng 14 nút: 14 nút chiếm hai hàng và đẩy ô ngày xuống dưới trên
 * màn 390px; ô chọn giữ được một dòng, vẫn liệt kê đủ.
 *
 * Component chỉ **báo** khoảng ngày đã chọn — người gọi tự giữ `fromDate`/`toDate`. Nhờ vậy sửa tay
 * một trong hai ngày vẫn được (ô chọn trở về trạng thái "tuỳ chọn" thay vì ghi đè lên).
 *
 * Bọc trong `flex flex-col justify-end` thay vì `grid gap-1`: nhãn nằm TRÊN ô chọn, nên khối này cao
 * hơn một hàng điều khiển. Canh đáy thì ô chọn luôn thẳng hàng với các ô ngày bên cạnh, bất kể nhãn
 * của chúng có hay không — trước đây khối này và nút Reset lệch nhau 20px, đúng kiểu "cái trên cái
 * thấp".
 */
export default function DateRangePresetSelect({
  value,
  onChange,
  className,
}: {
  /** mốc đang áp; `undefined` = người dùng đã sửa tay */
  value: DatePreset | undefined
  onChange: (range: { from: string; to: string }, preset: DatePreset) => void
  className?: string
}) {
  const { t } = useI18n()

  return (
    <div className={`flex flex-col justify-end ${className ?? ''}`} data-testid="date-preset-select">
      <span className="mb-1 block text-xs font-medium leading-4 text-muted-foreground">
        {t('Khoảng nhanh')}
      </span>
      <Select
        value={value ?? ''}
        onValueChange={(preset) => {
          const range = presetRange(preset as DatePreset)
          onChange({ from: toIsoDay(range.from), to: toIsoDay(range.to) }, preset as DatePreset)
        }}
      >
        <SelectTrigger className="h-10 w-[210px]" aria-label={t('Chọn khoảng thời gian nhanh')}>
          <CalendarDays className="mr-1 size-4 shrink-0" aria-hidden />
          <SelectValue placeholder={t('Chọn khoảng')} />
        </SelectTrigger>
        <SelectContent>
          {DATE_PRESETS.map((preset) => (
            <SelectItem key={preset} value={preset}>
              {t(DATE_PRESET_LABELS[preset])}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
