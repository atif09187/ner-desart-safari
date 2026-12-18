import { useEffect, useState } from 'react';
import { DubaiCountdownParts, getDubaiCountdownParts } from '../lib/dubai-time';

export function useDubaiCountdown(endAt?: string | null): DubaiCountdownParts | null {
  const [parts, setParts] = useState<DubaiCountdownParts | null>(() =>
    getDubaiCountdownParts(endAt)
  );

  useEffect(() => {
    setParts(getDubaiCountdownParts(endAt));
    if (!endAt) return;

    const timer = window.setInterval(() => {
      setParts(getDubaiCountdownParts(endAt));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [endAt]);

  return parts;
}
