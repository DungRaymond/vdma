'use client';

import { useEffect, useRef, useState } from 'react';

export interface WishItem {
  id: string;
  name: string;
  message: string;
}

interface FloatingBubble {
  uid: string;
  name: string;
  message: string;
}

export function FloatingWishes({
  wishes,
  latestWishId,
  active = true,
}: {
  wishes: WishItem[];
  latestWishId: string | null;
  active?: boolean;
}) {
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);
  const cursorRef = useRef(0);
  const uidRef = useRef(0);

  // Immediately push newly submitted wish into the floating stream
  useEffect(() => {
    if (!active || !latestWishId) return;
    const found = wishes.find((w) => w.id === latestWishId);
    if (!found) return;
    uidRef.current += 1;
    const uid = `live-${uidRef.current}`;
    setBubbles((prev) => [...prev.slice(-3), { uid, name: found.name, message: found.message }]);
  }, [active, latestWishId, wishes]);

  useEffect(() => {
    if (!active || wishes.length === 0) return;

    const spawn = () => {
      const item = wishes[cursorRef.current % wishes.length];
      cursorRef.current += 1;
      uidRef.current += 1;
      const uid = `b-${uidRef.current}`;
      setBubbles((prev) => [...prev.slice(-3), { uid, name: item.name, message: item.message }]);
    };

    let intervalId: number | null = null;
    const initialTimer = window.setTimeout(() => {
      spawn();
      intervalId = window.setInterval(spawn, 3200);
    }, 1200);

    return () => {
      window.clearTimeout(initialTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [active, wishes]);

  return (
    <div className="floating-wishes-layer" aria-hidden="true">
      {bubbles.map((b) => (
        <div
          key={b.uid}
          className="blessing-msg"
          onAnimationEnd={() =>
            setBubbles((prev) => prev.filter((item) => item.uid !== b.uid))
          }
        >
          <strong>{b.name}:</strong> {b.message}
        </div>
      ))}
    </div>
  );
}
