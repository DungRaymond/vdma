'use client';

import { useEffect, useState } from 'react';

interface SlideItem {
  id: string;
  tag: string;
  title: string;
  caption: string;
  gradient: string;
  accent: string;
  motif: 'rings' | 'arch' | 'flowers' | 'heart' | 'toast';
}

const SLIDES: SlideItem[] = [
  {
    id: 'slide-1',
    tag: 'Save the Date',
    title: 'Ngày Chung Đôi',
    caption: '09 · 01 · 2027 — Hà Nội',
    gradient: 'linear-gradient(155deg, #6b2026 0%, #511419 52%, #2c0a0d 100%)',
    accent: '#f0d497',
    motif: 'arch',
  },
  {
    id: 'slide-2',
    tag: 'Forever Yours',
    title: 'Lời Hẹn Ước',
    caption: 'Từ hai người xa lạ thành một gia đình',
    gradient: 'linear-gradient(155deg, #873a3e 0%, #5c1b21 55%, #370e12 100%)',
    accent: '#ece4d8',
    motif: 'rings',
  },
  {
    id: 'slide-3',
    tag: 'Garden Moments',
    title: 'Khoảnh Khắc Dịu Dàng',
    caption: 'Nắm tay nhau đi qua những mùa hoa nở',
    gradient: 'linear-gradient(155deg, #4f5e4d 0%, #364536 55%, #202b21 100%)',
    accent: '#f0d497',
    motif: 'flowers',
  },
  {
    id: 'slide-4',
    tag: 'With Love',
    title: 'Trọn Vẹn Yêu Thương',
    caption: 'Việt Dũng & Minh Anh',
    gradient: 'linear-gradient(155deg, #7a2e2e 0%, #4b1418 56%, #29090c 100%)',
    accent: '#f6d9d9',
    motif: 'heart',
  },
  {
    id: 'slide-5',
    tag: 'Celebration',
    title: 'Chung Vui Bên Nhau',
    caption: 'Khách sạn Cầu Am · 11:00',
    gradient: 'linear-gradient(155deg, #6d4732 0%, #4c2320 55%, #2b0f12 100%)',
    accent: '#f0d497',
    motif: 'toast',
  },
];

function SlideMotif({ motif, accent }: { motif: SlideItem['motif']; accent: string }) {
  if (motif === 'rings') {
    return (
      <svg viewBox="0 0 180 140" className="carousel-motif" aria-hidden="true">
        <circle cx="72" cy="74" r="34" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.9" />
        <circle cx="108" cy="74" r="34" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.72" />
        <path d="M108 33l6 8-6 8-6-8z" fill={accent} opacity="0.9" />
      </svg>
    );
  }
  if (motif === 'flowers') {
    return (
      <svg viewBox="0 0 180 140" className="carousel-motif" aria-hidden="true">
        <path d="M90 124C90 88 90 56 90 26" stroke={accent} strokeWidth="1.8" opacity="0.7" />
        <path d="M90 92c-18-6-28-20-26-34 15 2 25 14 26 34z" fill="none" stroke={accent} strokeWidth="1.6" />
        <path d="M90 76c18-6 28-20 26-34-15 2-25 14-26 34z" fill="none" stroke={accent} strokeWidth="1.6" />
        <circle cx="90" cy="30" r="10" fill="none" stroke={accent} strokeWidth="1.8" />
        <circle cx="78" cy="38" r="8" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.8" />
        <circle cx="102" cy="38" r="8" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.8" />
      </svg>
    );
  }
  if (motif === 'heart') {
    return (
      <svg viewBox="0 0 180 140" className="carousel-motif" aria-hidden="true">
        <path
          d="M90 116C58 94 38 74 38 52c0-15 12-26 26-26 11 0 20 6 26 15 6-9 15-15 26-15 14 0 26 11 26 26 0 22-20 42-52 64z"
          fill="none"
          stroke={accent}
          strokeWidth="2"
          opacity="0.88"
        />
      </svg>
    );
  }
  if (motif === 'toast') {
    return (
      <svg viewBox="0 0 180 140" className="carousel-motif" aria-hidden="true">
        <path d="M62 32h22l-4 32c-1 8-13 8-14 0l-4-32zm11 32v40m-11 0h22" fill="none" stroke={accent} strokeWidth="1.8" />
        <path d="M98 32h22l-4 32c-1 8-13 8-14 0l-4-32zm11 32v40m-11 0h22" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.85" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 140" className="carousel-motif" aria-hidden="true">
      <path d="M44 124V66a46 46 0 0 1 92 0v58" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.85" />
      <path d="M58 124V68a32 32 0 0 1 64 0v56" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.55" />
      <circle cx="90" cy="48" r="4" fill={accent} opacity="0.9" />
    </svg>
  );
}

export function PhotoCarousel() {
  const [state, setState] = useState<{ current: number; prev: number | null; animKey: number }>({
    current: 0,
    prev: null,
    animKey: 0,
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((s) => ({
        current: (s.current + 1) % SLIDES.length,
        prev: s.current,
        animKey: s.animKey + 1,
      }));
    }, 4500);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (state.prev === null) return;
    const cleanup = window.setTimeout(() => {
      setState((s) => ({ ...s, prev: null }));
    }, 1950);
    return () => window.clearTimeout(cleanup);
  }, [state.prev, state.animKey]);

  const currentSlide = SLIDES[state.current];
  const prevSlide = state.prev !== null ? SLIDES[state.prev] : null;

  return (
    <div className="carousel-shell" aria-label="Album ảnh cưới Việt Dũng & Minh Anh">
      {prevSlide && (
        <div
          key={`out-${prevSlide.id}-${state.animKey}`}
          className="carousel-slide slide-out"
          style={{ background: prevSlide.gradient }}
        >
          <div className="carousel-frame-border" />
          <SlideMotif motif={prevSlide.motif} accent={prevSlide.accent} />
          <div className="carousel-caption">
            <span className="carousel-tag">{prevSlide.tag}</span>
            <h3>{prevSlide.title}</h3>
            <p>{prevSlide.caption}</p>
          </div>
        </div>
      )}

      <div
        key={`in-${currentSlide.id}-${state.animKey}`}
        className={`carousel-slide ${state.animKey > 0 ? 'slide-in' : ''}`}
        style={{ background: currentSlide.gradient }}
      >
        <div className="carousel-frame-border" />
        <SlideMotif motif={currentSlide.motif} accent={currentSlide.accent} />
        <div className="carousel-caption">
          <span className="carousel-tag">{currentSlide.tag}</span>
          <h3>{currentSlide.title}</h3>
          <p>{currentSlide.caption}</p>
        </div>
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
