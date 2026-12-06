'use client';

import { useEffect, useState } from 'react';

export function DoorOpening({ onOpen }: { onOpen?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setMounted(false), prefersReduced ? 650 : 2650);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!mounted) return null;

  const handleOpen = () => {
    if (isOpen) return;
    setIsOpen(true);
    onOpen?.();
  };

  return (
    <div className={`door-opening-root ${isOpen ? 'open' : ''}`} onClick={handleOpen}>
      <div className="door door-left">
        <img className="door-cover" src="/card-cover.webp" alt="" aria-hidden="true" />
      </div>
      <div className="door door-right">
        <img className="door-cover" src="/card-cover.webp" alt="" aria-hidden="true" />
        <button
          type="button"
          className="wax-seal"
          onClick={handleOpen}
          aria-label="Mở thiệp"
        />
      </div>
      <div className="seal-date">09 · 01 · 2027</div>
      <div className="door-status">{isOpen ? 'Đang mở thiệp…' : 'Chạm vào thiệp để mở'}</div>
    </div>
  );
}
