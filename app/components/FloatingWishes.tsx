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
}: {
  wishes: WishItem[];
  latestWishId: string | null;
}) {
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);
  const cursorRef = useRef(0);
  const uidRef = useRef(0);

  // Immediately push newly submitted wish into the floating stream
  useEffect(() => {
    if (!latestWishId) return;
    const found = wishes.find((w) => w.id === latestWishId);
    if (!found) return;
    uidRef.current += 1;
    const uid = `live-${uidRef.current}`;
    setBubbles((prev) => [...prev.slice(-3), { uid, name: found.name, message: found.message }]);
  }, [latestWishId, wishes]);

  useEffect(() => {
    if (wishes.length === 0) return;

    const spawn = () => {
      const item = wishes[cursorRef.current % wishes.length];
      cursorRef.current += 1;
      uidRef.current += 1;
      const uid = `b-${uidRef.current}`;
      setBubbles((prev) => [...prev.slice(-3), { uid, name: item.name, message: item.message }]);
    };

    const initialTimer = window.setTimeout(spawn, 2900);
    const interval = window.setInterval(spawn, 2800);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [wishes]);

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
