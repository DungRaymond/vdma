'use client';

import { useCallback, useEffect, useState } from 'react';

interface SlideItem {
  id: string;
  src: string;
  alt: string;
}

const SLIDES: SlideItem[] = Array.from({ length: 18 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return {
    id: `photo-${num}`,
    src: `/gallery/${num}.webp`,
    alt: `Ảnh cưới Việt Dũng & Minh Anh ${num}`,
  };
});

export function PhotoCarousel() {
  const [state, setState] = useState<{ current: number; prev: number | null; animKey: number }>({
    current: 0,
    prev: null,
    animKey: 0,
  });

  const goTo = useCallback((delta: number) => {
    setState((s) => ({
      current: (s.current + delta + SLIDES.length) % SLIDES.length,
      prev: s.current,
      animKey: s.animKey + 1,
    }));
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      goTo(1);
    }, 4500);

    return () => window.clearInterval(interval);
  }, [goTo, state.animKey]);

  useEffect(() => {
    if (state.prev === null) return;
    const cleanup = window.setTimeout(() => {
      setState((s) => ({ ...s, prev: null }));
    }, 1950);
    return () => window.clearTimeout(cleanup);
  }, [state.prev, state.animKey]);

  // Preload next photo for seamless aniZoomIn transitions
  useEffect(() => {
    const nextIdx = (state.current + 1) % SLIDES.length;
    const img = new window.Image();
    img.src = SLIDES[nextIdx].src;
  }, [state.current]);

  const currentSlide = SLIDES[state.current];
  const prevSlide = state.prev !== null ? SLIDES[state.prev] : null;

  return (
    <div className="carousel-shell" aria-label="Album ảnh cưới Việt Dũng & Minh Anh">
      {prevSlide && (
        <div
          key={`out-${prevSlide.id}-${state.animKey}`}
          className="carousel-slide slide-out"
        >
          <img src={prevSlide.src} alt={prevSlide.alt} className="carousel-photo" />
        </div>
      )}

      <div
        key={`in-${currentSlide.id}-${state.animKey}`}
        className={`carousel-slide ${state.animKey > 0 ? 'slide-in' : ''}`}
      >
        <img src={currentSlide.src} alt={currentSlide.alt} className="carousel-photo" />
      </div>

      <div className="carousel-scrim" aria-hidden="true" />

      <button
        type="button"
        className="carousel-nav carousel-prev"
        onClick={() => goTo(-1)}
        aria-label="Ảnh trước"
      >
        ‹
      </button>
      <button
        type="button"
        className="carousel-nav carousel-next"
        onClick={() => goTo(1)}
        aria-label="Ảnh tiếp theo"
      >
        ›
      </button>

      <div className="carousel-counter" aria-hidden="true">
        {String(state.current + 1).padStart(2, '0')} / {SLIDES.length}
      </div>

      <div className="carousel-dots" aria-hidden="true">
        {SLIDES.map((slide, idx) => (
          <span
            key={slide.id}
            className={`carousel-dot ${idx === state.current ? 'active' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}
