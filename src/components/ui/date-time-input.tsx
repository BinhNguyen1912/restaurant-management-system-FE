'use client';

import * as React from 'react';
import {
  format,
  isValid,
  parseISO,
  startOfDay,
  subDays,
  startOfMonth,
  startOfYear,
} from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/** REUI c-calendar-16 layout, adapted to the native input contract used by forms and filters. */
export const DateTimeInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'>
>(function DateTimeInput(
  {
    className,
    type = 'date',
    value,
    defaultValue,
    onChange,
    onFocus,
    disabled,
    readOnly,
    id,
    ...props
  },
  forwardedRef,
) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState(
    String(defaultValue ?? ''),
  );
  const currentValue = String(value ?? internalValue);
  const parsed = currentValue ? parseISO(currentValue) : undefined;
  const selected = parsed && isValid(parsed) ? parsed : undefined;
  const [month, setMonth] = React.useState(selected ?? new Date());
  React.useEffect(() => {
    const form = inputRef.current?.form;
    const reset = () =>
      queueMicrotask(() => setInternalValue(inputRef.current?.value ?? ''));
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, []);
  const withTime = type === 'datetime-local';
  const min = props.min ? parseISO(String(props.min)) : undefined;
  const max = props.max ? parseISO(String(props.max)) : undefined;

  function commit(next: string) {
    const input = inputRef.current;
    if (!input || disabled || readOnly) return;
    if (next && props.min && next < String(props.min)) next = String(props.min);
    if (next && props.max && next > String(props.max)) next = String(props.max);
    // Bypass React's value tracker so consumers receive a real change event,
    // including react-hook-form register handlers and native form submission.
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set?.call(input, next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function choose(date: Date) {
    const day = format(date, 'yyyy-MM-dd');
    commit(withTime ? `${day}T${currentValue.split('T')[1] || '00:00'}` : day);
    setMonth(date);
    if (!withTime) setOpen(false);
  }

  const today = new Date();
  const presets = [
    ['Hôm nay', today],
    ['Hôm qua', subDays(today, 1)],
    ['7 ngày trước', subDays(today, 7)],
    ['30 ngày trước', subDays(today, 30)],
    ['Đầu tháng', startOfMonth(today)],
    ['Đầu năm', startOfYear(today)],
  ] as const;
  const unavailable = (date: Date) =>
    !!(
      (min && isValid(min) && startOfDay(date) < startOfDay(min)) ||
      (max && isValid(max) && startOfDay(date) > startOfDay(max))
    );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setMonth(selected ?? new Date());
        setOpen(next);
      }}
    >
      <input
        {...props}
        ref={(node) => {
          inputRef.current = node;
          if (typeof forwardedRef === 'function') forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        type={type}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        readOnly={readOnly}
        tabIndex={-1}
        aria-label={props['aria-label'] ?? props.placeholder ?? 'Ngày'}
        className="sr-only"
        onFocus={(event) => {
          onFocus?.(event);
          if (!readOnly) setOpen(true);
        }}
        onChange={(event) => {
          setInternalValue(event.target.value);
          onChange?.(event);
        }}
      />
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled || readOnly}
          aria-label={
            props['aria-label'] ??
            props.placeholder ??
            (withTime ? 'Chọn ngày và giờ' : 'Chọn ngày')
          }
          aria-invalid={props['aria-invalid']}
          aria-describedby={props['aria-describedby']}
          onBlur={() =>
            inputRef.current?.dispatchEvent(
              new FocusEvent('focusout', { bubbles: true }),
            )
          }
          className={cn(
            'h-10 w-full justify-start gap-2 px-3 text-left font-normal',
            !selected && 'text-muted-foreground',
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          <span className="truncate">
            {selected
              ? format(selected, withTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy')
              : props.placeholder || 'Chọn ngày'}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto max-w-[calc(100vw-2rem)] p-0"
      >
        <div className="flex max-sm:flex-col">
          <div className="flex flex-col border-b p-2 sm:w-36 sm:border-b-0 sm:border-r">
            {presets.map(([label, date]) => (
              <Button
                key={label}
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start"
                disabled={unavailable(date)}
                onClick={() => choose(date)}
              >
                {label}
              </Button>
            ))}
          </div>
          <div>
            <Calendar
              mode="single"
              locale={vi}
              selected={selected}
              month={month}
              onMonthChange={setMonth}
              onSelect={(date) => {
                if (date) choose(date);
              }}
              disabled={unavailable}
            />
            {withTime && (
              <label className="flex items-center gap-3 border-t p-3 text-sm">
                Giờ
                <input
                  type="time"
                  aria-label="Giờ"
                  className="h-9 rounded-md border bg-background px-2"
                  value={currentValue.split('T')[1] || '00:00'}
                  step={props.step}
                  onChange={(event) => {
                    if (event.target.value)
                      commit(
                        `${format(selected ?? new Date(), 'yyyy-MM-dd')}T${event.target.value}`,
                      );
                  }}
                />
              </label>
            )}
            <div className="flex justify-end gap-2 border-t p-2">
              {!props.required && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    commit('');
                    setOpen(false);
                  }}
                >
                  Xóa
                </Button>
              )}
              <Button type="button" size="sm" onClick={() => setOpen(false)}>
                Xong
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
});
