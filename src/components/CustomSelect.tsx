import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

/**
 * Accessible custom selection menu with keyboard navigation and mobile bottom-sheet support.
 */
export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  label,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  className = '',
  buttonClassName = '',
  size = 'md',
  disabled = false,
}) => {
  const autoId = useId();
  const controlId = id || `custom-select-${autoId}`;
  const listboxId = `${controlId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value) || null;
  const selectedIdx = options.findIndex((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;
    setHighlightedIdx(selectedIdx >= 0 ? selectedIdx : 0);

    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, selectedIdx]);

  const handleSelect = (opt: CustomSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const moveHighlight = (delta: number) => {
    if (options.length === 0) return;
    let next = highlightedIdx;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + delta + options.length) % options.length;
      if (!options[next].disabled) {
        setHighlightedIdx(next);
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        moveHighlight(1);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        moveHighlight(-1);
      }
    } else if (e.key === 'Home' && isOpen) {
      e.preventDefault();
      setHighlightedIdx(0);
    } else if (e.key === 'End' && isOpen) {
      e.preventDefault();
      setHighlightedIdx(options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (isOpen && highlightedIdx >= 0 && options[highlightedIdx]) {
        e.preventDefault();
        handleSelect(options[highlightedIdx]);
      }
    }
  };

  const paddingHeight =
    size === 'sm' ? 'px-3 py-1.5 text-xs min-h-[36px]' : 'px-3.5 py-2.5 text-sm min-h-[44px]';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel || label || placeholder}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2.5 rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] text-start font-medium text-[#141210] transition-all hover:border-[#B8531E]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8531E] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${paddingHeight} ${
          isOpen ? 'border-[#B8531E] bg-white shadow-sm' : ''
        } ${buttonClassName}`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : <span className="text-[#5D554B]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5D554B] transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#B8531E]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <>
          {/* Mobile backdrop for bottom-sheet UX */}
          <div
            className="fixed inset-0 z-40 bg-[#141210]/45 backdrop-blur-[1px] sm:hidden"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel || label || placeholder}
            className="
              fixed inset-x-0 bottom-0 z-50 max-h-[70vh] rounded-t-2xl border-t border-[#D2C0A4] bg-white shadow-2xl
              sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:mt-1.5 sm:w-full sm:min-w-[210px] sm:max-h-72 sm:rounded-xl sm:border sm:border-[#D2C0A4] sm:shadow-xl
              flex flex-col overflow-hidden
            "
          >
            {/* Mobile Sheet Header */}
            <div className="flex items-center justify-between border-b border-[#E5DAC8] bg-[#FAF7F2] px-4 py-3 sm:hidden">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5D554B]">
                {label || ariaLabel || placeholder}
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white text-[#141210]"
                aria-label="Close options"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-1.5 space-y-0.5 safe-bottom sm:pb-1.5">
              {options.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={opt.value || `opt-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-[#B8531E]/10 font-semibold text-[#943F13]'
                        : isHighlighted
                        ? 'bg-[#FAF7F2] text-[#141210]'
                        : 'text-[#221E1A] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate">{opt.label}</span>
                        {opt.badge && (
                          <span className="shrink-0 rounded bg-[#F2ECE1] px-1.5 py-0.5 text-[10px] font-semibold text-[#5D554B] tabular-nums">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <p className="mt-0.5 text-[11px] font-normal text-[#5D554B] line-clamp-1">
                          {opt.description}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#B8531E]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
