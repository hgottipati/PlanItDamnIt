import { useCallback, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { CalendarRange, X } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from './ui/utils';
import { countNights, parseYmdLocal, ymdFromDateLocal } from '@/lib/ymd';

function dayStartTs(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function isDayInClosedInterval(day: Date, a: Date, b: Date): boolean {
  const t = dayStartTs(day);
  const lo = dayStartTs(a < b ? a : b);
  const hi = dayStartTs(a < b ? b : a);
  return t >= lo && t <= hi;
}

function formatTrigger(startYmd: string, endYmd: string): { line1: string; line2: string } {
  const a = parseYmdLocal(startYmd);
  const b = parseYmdLocal(endYmd);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  const nights = countNights(startYmd, endYmd);
  return {
    line1: `${a.toLocaleDateString('en-US', opts)} → ${b.toLocaleDateString('en-US', opts)}`,
    line2: `${nights} night${nights === 1 ? '' : 's'}`,
  };
}

type Props = {
  startDate: string;
  endDate: string;
  onChange: (startYmd: string, endYmd: string) => void;
  placeholder?: string;
  className?: string;
  allowClear?: boolean;
};

/**
 * Two-click range picker. react-day-picker's default range mode would extend
 * an existing {from,to} from the first click — to get a clean check-in/checkout
 * flow, we open with `selected=undefined` and render the saved range via a
 * muted `saved_trip` modifier that disappears on first click.
 *
 * Identical pattern to ../../../nature/summer-camp-app/TripDateRangePicker.tsx.
 */
export function DateRangePicker({
  startDate,
  endDate,
  onChange,
  placeholder = 'When is this trip?',
  className,
  allowClear = true,
}: Props) {
  const [open, setOpen] = useState(false);
  const [pickerSelection, setPickerSelection] = useState<DateRange | undefined>(undefined);
  const [showSavedSpan, setShowSavedSpan] = useState(true);

  const savedFrom = useMemo(() => (startDate ? parseYmdLocal(startDate) : null), [startDate]);
  const savedTo = useMemo(() => (endDate ? parseYmdLocal(endDate) : null), [endDate]);

  const modifiers = useMemo(
    () => ({
      saved_trip: (day: Date) =>
        showSavedSpan && !!savedFrom && !!savedTo && isDayInClosedInterval(day, savedFrom, savedTo),
    }),
    [showSavedSpan, savedFrom, savedTo],
  );

  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    setPickerSelection(undefined);
    setShowSavedSpan(true);
  }, []);

  const onSelectRange = useCallback(
    (range: DateRange | undefined) => {
      setShowSavedSpan(false);
      if (!range?.from) {
        setPickerSelection(undefined);
        return;
      }
      if (range.to) {
        onChange(ymdFromDateLocal(range.from), ymdFromDateLocal(range.to));
        setOpen(false);
        setPickerSelection(undefined);
        setShowSavedSpan(true);
        return;
      }
      setPickerSelection({ from: range.from, to: undefined });
    },
    [onChange],
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      onChange('', '');
    },
    [onChange],
  );

  const hasRange = !!startDate && !!endDate;
  const { line1, line2 } = hasRange ? formatTrigger(startDate, endDate) : { line1: '', line2: '' };

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal={false}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'group w-full rounded-2xl border border-border bg-muted/50 text-left transition',
            'hover:border-primary/40 hover:bg-muted/70',
            'focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30',
            'px-4 py-3',
            className,
          )}
          aria-label="Choose trip dates, check-in through checkout"
        >
          <div className="flex w-full items-center gap-3">
            <CalendarRange className="shrink-0 h-4 w-4 text-muted-foreground group-hover:text-primary transition" />
            <div className="min-w-0 flex-1">
              {hasRange ? (
                <>
                  <div className="text-sm font-medium text-foreground leading-snug">{line1}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{line2} · tap to change</div>
                </>
              ) : (
                <div className="text-sm text-muted-foreground">{placeholder}</div>
              )}
            </div>
            {allowClear && hasRange && (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClear}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange('', ''); } }}
                className="shrink-0 w-6 h-6 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition"
              >
                <X className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="z-[200] w-auto max-w-[calc(100vw-1.5rem)] p-0 shadow-xl bg-popover border border-border"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <Calendar
          mode="range"
          defaultMonth={savedFrom ?? new Date()}
          selected={pickerSelection}
          onSelect={onSelectRange}
          numberOfMonths={2}
          modifiers={modifiers}
          modifiersClassNames={{ saved_trip: 'trip-saved-span' }}
          captionLayout="dropdown"
          startMonth={new Date(2015, 0)}
          endMonth={new Date(new Date().getFullYear() + 3, 11)}
          classNames={{
            months: 'flex flex-col gap-4 sm:flex-row sm:justify-center p-3',
            dropdowns: 'flex items-center gap-1',
            dropdown: 'text-sm font-semibold bg-transparent border-none cursor-pointer hover:text-primary focus:outline-none',
          }}
          autoFocus
        />
        <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          Tap check-in, then checkout. Shaded dates are your current trip until you pick a new check-in.
        </p>
      </PopoverContent>
    </Popover>
  );
}
