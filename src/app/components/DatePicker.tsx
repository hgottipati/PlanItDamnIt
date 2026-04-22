import { useCallback, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from './ui/utils';
import { parseYmdLocal, ymdFromDateLocal, formatYmdShort } from '@/lib/ymd';

type DatePickerProps = {
  value: string;
  onChange: (ymd: string) => void;
  placeholder?: string;
  className?: string;
  allowClear?: boolean;
};

export function DatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  className,
  allowClear = true,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => (value ? parseYmdLocal(value) : undefined), [value]);

  const onSelect = useCallback(
    (d: Date | undefined) => {
      if (!d) return;
      onChange(ymdFromDateLocal(d));
      setOpen(false);
    },
    [onChange],
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      onChange('');
    },
    [onChange],
  );

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'group w-full rounded-2xl border border-border bg-muted/50 text-left transition hover:border-primary/40 hover:bg-muted/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 px-4 py-3',
            className,
          )}
          aria-label={placeholder}
        >
          <div className="flex w-full items-center gap-3">
            <CalendarIcon className="shrink-0 h-4 w-4 text-muted-foreground group-hover:text-primary transition" aria-hidden />
            <span className={cn('flex-1 text-sm', value ? 'text-foreground font-medium' : 'text-muted-foreground')}>
              {value ? formatYmdShort(value) : placeholder}
            </span>
            {allowClear && value && (
              <span
                role="button"
                tabIndex={0}
                aria-label="Clear date"
                onClick={handleClear}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onChange('');
                  }
                }}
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
        className="z-[200] w-auto p-0 shadow-xl bg-popover"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <Calendar
          mode="single"
          defaultMonth={selected ?? new Date()}
          selected={selected}
          onSelect={onSelect}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
