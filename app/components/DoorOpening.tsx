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
    <div className={`door-opening-root ${isOpen ? 'open' : ''}`}>
      <div className="door door-left" />
      <div className="door door-right">
        <button
          type="button"
          className="wax-seal"
          onClick={handleOpen}
          aria-label="Mở thiệp"
        >
          <span className="wax-seal-inner">
            <span className="wax-seal-monogram">VĐ·MA</span>
            <span className="wax-seal-sub">09·01·27</span>
          </span>
        </button>
      </div>
      <div className="door-status">{isOpen ? 'Đang mở thiệp…' : 'Chạm vào dấu sáp để mở thiệp'}</div>
    </div>
  );
}
