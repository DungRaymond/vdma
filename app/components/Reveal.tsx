'use client';

import { useEffect, useRef, useState } from 'react';

interface RevealProps {
  animation?: 'fadeIn' | 'fadeInUp';
  duration?: number;
  delay?: number;
  enabled?: boolean;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  children: React.ReactNode;
}

export function Reveal({
  animation = 'fadeIn',
  duration = 1.5,
  delay = 0,
  enabled = true,
  scrollContainerRef,
  className = '',
  children,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || revealed) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        root: scrollContainerRef?.current ?? null,
        threshold: 0.08,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, revealed, scrollContainerRef]);

  return (
    <div
      ref={ref}
      className={`reveal-node reveal-${animation} ${revealed ? 'is-revealed' : ''} ${className}`}
      style={
        {
          '--reveal-dur': `${duration}s`,
          '--reveal-delay': `${delay}s`,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
