'use client';

import { useEffect, useState } from 'react';

export function DoorOpening() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const openDelay = prefersReduced ? 80 : 380;
    const unmountDelay = prefersReduced ? 700 : 2650;

    const openTimer = window.setTimeout(() => {
      setIsOpen(true);
    }, openDelay);

    const unmountTimer = window.setTimeout(() => {
      setMounted(false);
    }, openDelay + unmountDelay);

    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      className={`door-opening-root ${isOpen ? 'open' : ''}`}
      onClick={() => setIsOpen(true)}
      aria-hidden="true"
    >
      <div className="door door-left" />
      <div className="door door-right">
        <div className="wax-seal">
          <div className="wax-seal-inner">
            <span className="wax-seal-monogram">VĐ·MA</span>
            <span className="wax-seal-sub">09·01·27</span>
          </div>
        </div>
      </div>
      <div className="door-status">Đang mở thiệp…</div>
    </div>
  );
}
