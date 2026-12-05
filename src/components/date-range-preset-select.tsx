'use client'

import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { vi } from 'date-fns/locale'
import type { DateRange } from 'react-day-picker'
import {
  DATE_PRESETS,
  DATE_PRESET_LABELS,
  type DatePreset,
  presetRange,
  toIsoDay,
} from '@/lib/date-presets'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useI18n } from '@/i18n/locale-provider'

/** REUI c-calendar-16: quick ranges beside a range calendar. Changes apply atomically. */
export default function DateRangePresetSelect({
  value,
  onChange,
  className,
}: {
  value: DatePreset | undefined
  onChange: (range: { from: string; to: string }, preset: DatePreset | undefined) => void
  className?: string
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState<DateRange | undefined>()
  const [month, setMonth] = useState(new Date())
  const [draftPreset, setDraftPreset] = useState<DatePreset | undefined>(value)

  return (
    <div className={`flex flex-col justify-end ${className ?? ''}`} data-testid="date-preset-select">
      <span className="mb-1 block text-xs font-medium leading-4 text-muted-foreground">
        {t('Khoảng nhanh')}
      </span>
      <Popover open={open} onOpenChange={(next) => {
        if (next) {
          const range = value ? presetRange(value) : undefined
          setDate(range)
          setMonth(range?.from ?? new Date())
          setDraftPreset(value)
        }
        setOpen(next)
      }}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="h-10 w-[210px] justify-start font-normal" aria-label={t('Chọn khoảng thời gian nhanh')}>
            <CalendarDays className="mr-2 size-4 shrink-0" aria-hidden />
            <span className="truncate">{value ? t(DATE_PRESET_LABELS[value]) : t('Chọn khoảng')}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)] p-0">
          <div className="flex max-sm:flex-col">
            <div className="max-h-48 overflow-y-auto border-b p-2 sm:max-h-80 sm:w-48 sm:border-b-0 sm:border-r">
              {DATE_PRESETS.map((preset) => (
                <Button type="button" key={preset} size="sm" variant={draftPreset === preset ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => {
                  const range = presetRange(preset)
                  setDate(range)
                  setMonth(range.from)
                  setDraftPreset(preset)
                }}>
                  {t(DATE_PRESET_LABELS[preset])}
                </Button>
              ))}
            </div>
            <Calendar locale={vi} mode="range" month={month} onMonthChange={setMonth} selected={date} onSelect={(range) => {
              setDate(range)
              setDraftPreset(undefined)
            }} />
          </div>
          <div className="flex justify-end gap-2 border-t p-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>{t('Hủy')}</Button>
            <Button type="button" size="sm" disabled={!date?.from || !date?.to} onClick={() => {
              if (!date?.from || !date?.to) return
              onChange({ from: toIsoDay(date.from), to: toIsoDay(date.to) }, draftPreset)
              setOpen(false)
            }}>{t('Áp dụng')}</Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
