import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LanguageCode } from '../i18n/translations';

interface InteractiveDateCalendarProps {
  value: string;
  minDate: string;
  language: LanguageCode;
  todayLegend: string;
  selectedLegend: string;
  prevMonthLabel: string;
  nextMonthLabel: string;
  onChange: (isoDate: string) => void;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  }
  return { year: y, month: m - 1, day: d };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function InteractiveDateCalendar({
  value,
  minDate,
  language,
  todayLegend,
  selectedLegend,
  prevMonthLabel,
  nextMonthLabel,
  onChange,
}: InteractiveDateCalendarProps) {
  const initialParts = parseIsoParts(value || minDate);
  const minParts = parseIsoParts(minDate);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);

  const locale = language === 'ar' ? 'ar-AE' : language === 'hi' ? 'hi-IN' : 'en-US';

  const monthHeading = useMemo(() => {
    const dt = new Date(viewYear, viewMonth, 1);
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(dt);
  }, [locale, viewYear, viewMonth]);

  const weekdayLabels = useMemo(() => {
    // Anchor on a Sunday (2026-03-01 is Sunday)
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(2026, 2, 1 + i);
      return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(dt);
    });
  }, [locale]);

  const canGoPrev =
    viewYear > minParts.year || (viewYear === minParts.year && viewMonth > minParts.month);

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] p-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5DAC8]">
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={!canGoPrev}
          aria-label={prevMonthLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white text-[#141210] hover:bg-[#F2ECE1] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>

        <span className="font-display text-lg font-semibold text-[#141210]">{monthHeading}</span>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label={nextMonthLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#5D554B]">
        {weekdayLabels.map((lbl, idx) => (
          <div key={`${lbl}-${idx}`} className="py-1">
            {lbl}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`blank-${idx}`} className="h-9" aria-hidden="true" />;
          }
          const cellIso = toIsoDate(viewYear, viewMonth, day);
          const isPast = cellIso < minDate;
          const isSelected = cellIso === value;
          const isToday = cellIso === minDate;

          return (
            <button
              key={cellIso}
              type="button"
              disabled={isPast}
              onClick={() => onChange(cellIso)}
              aria-pressed={isSelected}
              aria-label={cellIso}
              className={`relative flex h-9 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                isSelected
                  ? 'bg-[#B8531E] text-white shadow-xs cursor-pointer'
                  : isPast
                  ? 'text-[#9C9083]/60 cursor-not-allowed'
                  : isToday
                  ? 'border border-[#B8531E] bg-white text-[#B8531E] hover:bg-[#F2ECE1] cursor-pointer'
                  : 'bg-white text-[#141210] hover:bg-[#F2ECE1] cursor-pointer'
              }`}
            >
              <span>{day}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#E5DAC8] pt-2.5 text-[11px] text-[#5D554B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#B8531E]" aria-hidden="true" />
          <span>{selectedLegend}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-[#B8531E] bg-white" aria-hidden="true" />
          <span>{todayLegend}</span>
        </span>
      </div>
    </div>
  );
}
