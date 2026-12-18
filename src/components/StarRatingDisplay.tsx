import { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingDisplayProps {
  rating: number;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
}

const SIZE_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

export function StarRatingDisplay({
  rating,
  size = 'md',
  ariaLabel,
}: StarRatingDisplayProps) {
  const clamped = Math.max(0, Math.min(5, rating));
  const iconCls = SIZE_CLASS[size];

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={ariaLabel || `${clamped.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((index) => {
        const fillFraction = Math.max(0, Math.min(1, clamped - (index - 1)));
        const percent = Math.round(fillFraction * 100);
        return (
          <span key={index} className="relative inline-block shrink-0" aria-hidden="true">
            <Star className={`${iconCls} text-[#D2C0A4]`} />
            {percent > 0 && (
              <span
                className="absolute inset-y-0 start-0 overflow-hidden"
                style={{ width: `${percent}%` }}
              >
                <Star className={`${iconCls} fill-[#FBBC04] text-[#FBBC04]`} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

const RATING_LABELS: Record<number, string> = {
  1: '1 — Poor',
  2: '2 — Fair',
  3: '3 — Good',
  4: '4 — Very Good',
  5: '5 — Excellent',
};

interface InteractiveStarPickerProps {
  value: number;
  onChange: (rating: number) => void;
  id?: string;
}

export function InteractiveStarPicker({
  value,
  onChange,
  id = 'review-rating-picker',
}: InteractiveStarPickerProps) {
  const [hovered, setHovered] = useState<number>(0);
  const activeRating = hovered || value;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        id={id}
        role="radiogroup"
        aria-label="Star rating from 1 to 5"
        className="inline-flex items-center gap-1"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeRating;
          const selected = star === value;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={RATING_LABELS[star]}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => onChange(star)}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-transparent transition-colors hover:border-[#D2C0A4] hover:bg-[#FAF7F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8531E] cursor-pointer"
            >
              <Star
                className={`h-6 w-6 transition-colors ${
                  filled ? 'fill-[#D97706] text-[#D97706]' : 'text-[#D2C0A4]'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
      <span className="text-xs font-semibold text-[#141210] tabular-nums">
        {activeRating > 0 ? RATING_LABELS[activeRating] : 'Select a rating'}
      </span>
    </div>
  );
}
