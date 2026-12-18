import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqEntry {
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  items: FaqEntry[];
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-[760px] divide-y divide-[#E5DAC8] border-y border-[#E5DAC8]">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.question}
            data-scroll-reveal
            data-reveal-delay={Math.min(idx * 45, 220)}
            className="reveal-3d py-4 sm:py-5"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 text-start cursor-pointer group"
            >
              <span className="font-sans text-[15px] sm:text-[16.5px] font-medium leading-snug text-[#141210] transition-colors group-hover:text-[#B8531E]">
                {item.question}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#B8531E] transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <p className="faq-answer-enter mt-2.5 max-w-[65ch] text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]">
                {item.answer}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
