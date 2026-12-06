'use client';

import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientMusicPlayer } from './components/AmbientMusic';
import { DoorOpening } from './components/DoorOpening';
import { FloatingWishes, type WishItem } from './components/FloatingWishes';
import { PhotoCarousel } from './components/PhotoCarousel';
import { Reveal } from './components/Reveal';

const WEDDING_TARGET = new Date('2027-01-09T11:00:00+07:00').getTime();
const MAP_QUERY =
  'Kh%C3%A1ch+s%E1%BA%A1n+C%E1%BA%A7u+Am,+9+Chu+V%C4%83n+An,+H%C3%A0+%C4%90%C3%B4ng,+H%C3%A0+N%E1%BB%99i';
const MAP_OPEN_URL = `https://maps.google.com/?q=${MAP_QUERY}`;
const MAP_EMBED_URL = `https://maps.google.com/maps?q=${MAP_QUERY}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

const INITIAL_WISHES: WishItem[] = [
  { id: 'w1', name: 'Ngọc Anh', message: 'Chúc đôi bạn trẻ trăm năm hạnh phúc nhé!' },
  { id: 'w2', name: 'Minh Tuấn', message: 'Happy Wedding Việt Dũng & Minh Anh!' },
  { id: 'w3', name: 'Hà Linh', message: 'Đẹp đôi quá, chúc hai bạn mãi bên nhau trọn đời.' },
  { id: 'w4', name: 'Quốc Bảo', message: 'Chúc mừng ngày vui của hai em, sớm có tin vui nhé!' },
  { id: 'w5', name: 'Thu Trang', message: 'Mong hai bạn luôn giữ được nụ cười rạng rỡ như hôm nay.' },
];

const WISH_SUGGESTIONS = [
  'Chúc hai bạn trăm năm hạnh phúc, sớm đón thiên thần nhỏ!',
  'Mừng ngày chung đôi của Việt Dũng & Minh Anh, mãi yêu thương nhau nhé!',
  'Chúc cuộc sống hôn nhân của hai bạn luôn ngập tràn tiếng cười.',
];

const STORAGE_KEYS = {
  wishes: 'vdma-wedding-wishes-v1',
  liked: 'vdma-wedding-liked-v1',
  rsvp: 'vdma-wedding-rsvp-v1',
};

function CastleWatermark() {
  return (
    <svg viewBox="0 0 420 260" className="castle-watermark" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M40 245h340" />
        <path d="M76 245V126h44v119M300 245V126h44v119" />
        <path d="M70 126l28-46 28 46M294 126l28-46 28 46" />
        <path d="M120 245V98h180v147" />
        <path d="M150 98V64h120v34" />
        <path d="M144 64l66-46 66 46" />
        <path d="M210 18V4m-5 6h10" />
        <path d="M180 245v-58a30 30 0 0 1 60 0v58" />
        <path d="M192 245v-56a18 18 0 0 1 36 0v56" />
        <rect x="140" y="128" width="18" height="32" rx="9" />
        <rect x="262" y="128" width="18" height="32" rx="9" />
        <rect x="90" y="150" width="16" height="28" rx="8" />
        <rect x="314" y="150" width="16" height="28" rx="8" />
      </g>
    </svg>
  );
}

function FloralBranch({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 200" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <path d="M72 190C66 140 68 88 86 24" />
        <path d="M69 148c-22-8-38-24-40-44 20 2 34 16 40 44z" fill="currentColor" fillOpacity="0.1" />
        <path d="M70 116c22-6 38-22 42-42-20 0-34 14-42 42z" fill="currentColor" fillOpacity="0.1" />
        <path d="M76 78c-18-10-28-24-28-40 16 4 24 18 28 40z" fill="currentColor" fillOpacity="0.12" />
        <circle cx="88" cy="24" r="10" fill="currentColor" fillOpacity="0.16" />
        <circle cx="72" cy="34" r="7" fill="currentColor" fillOpacity="0.12" />
        <circle cx="102" cy="36" r="7" fill="currentColor" fillOpacity="0.12" />
        <circle cx="48" cy="96" r="5" fill="currentColor" fillOpacity="0.16" />
      </g>
    </svg>
  );
}

function CrayonHeart() {
  return (
    <svg viewBox="0 0 240 240" className="crayon-heart-svg" aria-hidden="true">
      <defs>
        <filter id="crayon-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" />
        </filter>
      </defs>
      <g filter="url(#crayon-rough)">
        <path
          d="M120 206C62 164 26 125 26 80c0-29 22-50 49-50 20 0 36 11 45 27 9-16 25-27 45-27 27 0 49 21 49 50 0 45-36 84-94 126z"
          fill="#c42b31"
        />
        <path
          d="M44 74l36-22M38 98l68-40M44 122l112-64M58 144l126-72M78 164l112-62M98 184l74-42"
          stroke="#e4575d"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.45"
        />
      </g>
    </svg>
  );
}

export default function Home() {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const dropdownWrapRef = useRef<HTMLDivElement | null>(null);
  const musicRef = useRef<AmbientMusicPlayer | null>(null);

  const [doorOpened, setDoorOpened] = useState(false);
  const [countdown, setCountdown] = useState([0, 0, 0, 0]);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(12);

  const [wishes, setWishes] = useState<WishItem[]>(INITIAL_WISHES);
  const [latestWishId, setLatestWishId] = useState<string | null>(null);
  const [wishName, setWishName] = useState('');
  const [wishMsg, setWishMsg] = useState('');

  const [wishesOpen, setWishesOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [rsvpSavedName, setRsvpSavedName] = useState<string | null>(null);
  const [phoneQrOpen, setPhoneQrOpen] = useState(false);
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [shareUrl, setShareUrl] = useState('https://vietdung-minhanh.wedding');
  const [phoneQrUrl, setPhoneQrUrl] = useState('');

  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    setShareUrl(window.location.href);

    try {
      const savedWishes = localStorage.getItem(STORAGE_KEYS.wishes);
      if (savedWishes) {
        const parsed = JSON.parse(savedWishes) as WishItem[];
        if (Array.isArray(parsed) && parsed.length > 0) setWishes(parsed);
      }
      const savedLiked = localStorage.getItem(STORAGE_KEYS.liked);
      if (savedLiked === 'true') {
        setLiked(true);
        setLikeCount(13);
      }
      const savedRsvp = localStorage.getItem(STORAGE_KEYS.rsvp);
      if (savedRsvp) setRsvpSavedName(savedRsvp);
    } catch {
      // Ignore storage restrictions
    }

    musicRef.current = new AmbientMusicPlayer(setMusicPlaying);
    void musicRef.current.start();
    return () => {
      musicRef.current?.dispose();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Generate real scannable QR code for the current invitation URL
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#511419', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setPhoneQrUrl(url);
      })
      .catch(() => {
        if (active) setPhoneQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  // Escape key closes open modals/sheets/dropdowns
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setGiftOpen(false);
      setRsvpOpen(false);
      setPhoneQrOpen(false);
      setWishesOpen(false);
      setCalendarMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close calendar dropdown on outside click
  useEffect(() => {
    if (!calendarMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        dropdownWrapRef.current &&
        e.target instanceof Node &&
        !dropdownWrapRef.current.contains(e.target)
      ) {
        setCalendarMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [calendarMenuOpen]);

  // Countdown tick
  useEffect(() => {
    const update = () => {
      let left = Math.max(0, WEDDING_TARGET - Date.now());
      const days = Math.floor(left / 86400000);
      left %= 86400000;
      const hours = Math.floor(left / 3600000);
      left %= 3600000;
      const minutes = Math.floor(left / 60000);
      const seconds = Math.floor((left % 60000) / 1000);
      setCountdown([days, hours, minutes, seconds]);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Smooth frame-rate-independent auto-scroll
  useEffect(() => {
    if (!autoScrolling) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      container.scrollTop += 52 * dt;
      if (container.scrollTop + container.clientHeight >= container.scrollHeight - 2) {
        setAutoScrolling(false);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    const stopOnUserInput = () => setAutoScrolling(false);
    container.addEventListener('wheel', stopOnUserInput, { passive: true });
    container.addEventListener('touchstart', stopOnUserInput, { passive: true });
    container.addEventListener('pointerdown', stopOnUserInput, { passive: true });

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      container.removeEventListener('wheel', stopOnUserInput);
      container.removeEventListener('touchstart', stopOnUserInput);
      container.removeEventListener('pointerdown', stopOnUserInput);
    };
  }, [autoScrolling]);

  const toggleMusic = async () => {
    const player = musicRef.current;
    if (!player) return;
    if (player.isPlaying()) {
      player.stop();
    } else {
      const ok = await player.start();
      if (!ok) notify('Trình duyệt chưa hỗ trợ phát âm thanh.');
    }
  };

  const toggleLike = () => {
    setLiked((prev) => {
      const next = !prev;
      setLikeCount((c) => (next ? c + 1 : Math.max(0, c - 1)));
      try {
        localStorage.setItem(STORAGE_KEYS.liked, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: document.title,
          text: 'Mời bạn đến chung vui cùng Việt Dũng & Minh Anh',
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        notify('Đã sao chép liên kết thiệp.');
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        notify('Không thể chia sẻ lúc này.');
      }
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`Đã sao chép ${label}.`);
    } catch {
      notify('Không thể sao chép tự động.');
    }
  };

  const scrollByStep = (direction: -1 | 1) => {
    setAutoScrolling(false);
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollBy({ top: direction * el.clientHeight * 0.75, behavior: 'smooth' });
  };

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = wishName.trim();
    const message = wishMsg.trim();
    if (!name || !message) return;
    const newItem: WishItem = {
      id: `wish-${Date.now()}`,
      name,
      message,
    };
    setWishes((prev) => {
      const next = [newItem, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.wishes, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    setLatestWishId(newItem.id);
    setWishName('');
    setWishMsg('');
    notify('Cảm ơn bạn đã gửi lời chúc yêu thương!');
  };

  const downloadIcs = () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//VietDungMinhAnh//Wedding//VI',
      'BEGIN:VEVENT',
      'DTSTART:20270109T033000Z',
      'DTEND:20270109T070000Z',
      'SUMMARY:Lễ Thành Hôn — Việt Dũng & Minh Anh',
      'DESCRIPTION:Đón khách từ 10:30 · Nghi lễ lúc 11:00',
      'LOCATION:Khách sạn Cầu Am, Số 9 Chu Văn An, Yết Kiêu, Hà Đông, Hà Nội',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'le-thanh-hon-viet-dung-minh-anh.ics';
    a.click();
    URL.revokeObjectURL(url);
    setCalendarMenuOpen(false);
    notify('Đã tải tệp lịch (.ics).');
  };

  const openExternalCalendar = (provider: 'google' | 'outlook' | 'yahoo') => {
    const title = encodeURIComponent('Lễ Thành Hôn — Việt Dũng & Minh Anh');
    const details = encodeURIComponent('Đón khách từ 10:30 · Nghi lễ lúc 11:00');
    const loc = encodeURIComponent('Khách sạn Cầu Am, Số 9 Chu Văn An, Hà Đông, Hà Nội');
    let url = '';
    if (provider === 'google') {
      url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=20270109T033000Z/20270109T070000Z&details=${details}&location=${loc}`;
    } else if (provider === 'outlook') {
      url = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${title}&startdt=2027-01-09T10:30:00+07:00&enddt=2027-01-09T14:00:00+07:00&body=${details}&location=${loc}`;
    } else {
      url = `https://calendar.yahoo.com/?v=60&title=${title}&st=20270109T033000Z&et=20270109T070000Z&desc=${details}&in_loc=${loc}`;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    setCalendarMenuOpen(false);
  };

  // January 2027 starts on Friday (Mon-first index: 4 empty slots)
  const calendarCells = [...Array.from({ length: 4 }, () => null), ...Array.from({ length: 31 }, (_, i) => i + 1)];

  return (
    <div className="zen-stage">
      <div className="zen-frame-wrap">
        <main className="zen-card-frame">
          {/* Burgundy velvet double doors with wax seal */}
          <DoorOpening
            onOpen={() => {
              setDoorOpened(true);
              void musicRef.current?.start();
            }}
          />

          {/* Top-left auto-scroll play button */}
          {!autoScrolling && (
            <button
              type="button"
              id="auto-scroll-play"
              className="auto-scroll-btn"
              onClick={() => setAutoScrolling(true)}
              aria-label="Tự động cuộn thiệp"
              title="Tự động cuộn"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            </button>
          )}

          {/* Top-right spinning music disc toggle */}
          <button
            type="button"
            id="audio-control-wrapper"
            className={`audio-toggle ${musicPlaying ? 'mrotate' : ''}`}
            onClick={toggleMusic}
            aria-label={musicPlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền'}
            title={musicPlaying ? 'Tắt nhạc' : 'Bật nhạc'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="2.6" fill="currentColor" />
              <path d="M12 6.2a5.8 5.8 0 0 1 5.8 5.8" opacity="0.65" />
            </svg>
            {!musicPlaying && (
              <span className="icon-cancel" aria-hidden="true">
                <span className="icon-line" />
              </span>
            )}
          </button>

          {/* Bottom-left floating wish bubbles */}
          <FloatingWishes wishes={wishes} latestWishId={latestWishId} active={doorOpened} />

          {/* Scrollable 500px-wide invitation canvas */}
          <div ref={scrollContainerRef} className="zen-scroll-container custom-scrollbar">
            {/* SECTION 1: Hero / Save The Date */}
            <section className="hero-section">
              <CastleWatermark />

              <Reveal
                animation="fadeIn"
                duration={1.6}
                enabled={doorOpened}
                scrollContainerRef={scrollContainerRef}
              >
                <div className="hero-eyebrow">TRÂN TRỌNG BÁO TIN LỄ THÀNH HÔN</div>
                <h1 className="hero-title">SAVE THE DATE</h1>
                <div className="hero-names">Việt Dũng &amp; Minh Anh</div>
                <div className="hero-subdate">09 · 01 · 2027 · Hà Nội</div>
              </Reveal>

              <Reveal
                animation="fadeIn"
                duration={1.5}
                delay={0.2}
                enabled={doorOpened}
                scrollContainerRef={scrollContainerRef}
                className="hero-envelope-stage"
              >
                {/* Layered burgundy velvet envelope */}
                <div className="hero-envelope">
                  <div className="hero-env-back" />
                  <div className="hero-env-card">
                    <span>Thiệp Mời</span>
                    <small>Việt Dũng · Minh Anh</small>
                  </div>
                  <div className="hero-env-flap" />
                  <div className="hero-env-seal" aria-hidden="true">♥</div>
                </div>

                {/* Tilted Polaroid card with continuous 3.1s float */}
                <div className="hero-polaroid animation-float">
                  <div className="polaroid-photo">
                    <svg viewBox="0 0 120 120" width="76" height="76" aria-hidden="true">
                      <circle cx="46" cy="46" r="14" fill="#f0d497" opacity="0.9" />
                      <circle cx="74" cy="48" r="13" fill="#e8c3b9" opacity="0.9" />
                      <path d="M24 108c2-24 16-36 28-36s20 12 22 36" fill="#ece4d8" opacity="0.88" />
                      <path d="M52 108c2-22 14-34 26-34s22 12 24 34" fill="#f0d497" opacity="0.72" />
                    </svg>
                  </div>
                  <div className="polaroid-caption">09.01.2027</div>
                </div>

                {/* Floral bouquet with continuous 4.7s bounce */}
                <div className="hero-floral animation-bounce">
                  <FloralBranch className="floral-svg-gold" />
                </div>
              </Reveal>
            </section>

            {/* SECTION 2: Formal Burgundy Invitation Card */}
            <section className="card-section-pad">
              <Reveal animation="fadeIn" duration={1.6} scrollContainerRef={scrollContainerRef}>
                <article className="burgundy-card formal-card">
                  <CastleWatermark />
                  <FloralBranch className="card-floral-right" />

                  <p className="formal-kicker">TRÂN TRỌNG BÁO TIN LỄ THÀNH HÔN CỦA CHÚNG TÔI</p>

                  <div className="formal-couple">
                    <span>Việt Dũng</span>
                    <em>&amp;</em>
                    <span>Minh Anh</span>
                  </div>

                  <div className="formal-venue">
                    <strong>KHÁCH SẠN CẦU AM</strong>
                    <p>Số 9 Chu Văn An, phường Yết Kiêu, quận Hà Đông, Hà Nội</p>
                  </div>

                  <div className="formal-time">
                    <span>VÀO LÚC 11:00</span>
                    <small>Đón khách từ 10:30</small>
                  </div>

                  <div className="formal-date-bar">
                    <span>Thứ bảy</span>
                    <strong>09</strong>
                    <span>Tháng 01</span>
                    <span>Năm 2027</span>
                  </div>

                  <p className="formal-lunar">(Tức ngày 02 tháng 12 năm Bính Ngọ)</p>
                </article>
              </Reveal>
            </section>

            {/* SECTION 3: Photo Carousel */}
            <section className="card-section-pad">
              <Reveal animation="fadeIn" duration={1.5} scrollContainerRef={scrollContainerRef}>
                <PhotoCarousel />
              </Reveal>
            </section>

            {/* SECTION 4: Countdown, Calendar & Add to Calendar */}
            <section className="card-section-pad">
              <Reveal animation="fadeIn" duration={1.6} scrollContainerRef={scrollContainerRef}>
                <article className="burgundy-card calendar-card">
                  <CastleWatermark />
                  <FloralBranch className="card-floral-left" />

                  <p className="formal-kicker">ĐẾM NGƯỢC ĐẾN NGÀY VUI</p>
                  <h2 className="card-heading">Save Our Date</h2>

                  <div className="countdown-grid" aria-label="Đếm ngược">
                    {[
                      ['Ngày', countdown[0]],
                      ['Giờ', countdown[1]],
                      ['Phút', countdown[2]],
                      ['Giây', countdown[3]],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="countdown-cell">
                        <strong>{String(val).padStart(2, '0')}</strong>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="calendar-glass">
                    <div className="calendar-month-title">Tháng 01 · 2027</div>
                    <div className="calendar-weekdays">
                      {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                        <span key={d}>{d}</span>
                      ))}
                    </div>
                    <div className="calendar-days">
                      {calendarCells.map((day, idx) =>
                        day === null ? (
                          <span key={`empty-${idx}`} className="cal-empty" />
                        ) : day === 9 ? (
                          <span key={day} className="cal-day cal-wedding-day">
                            <svg viewBox="0 0 40 40" className="heart-date" aria-hidden="true">
                              <path
                                d="M20 34C10 27 4 21 4 14c0-5 4-9 9-9 3.2 0 5.6 1.6 7 4 1.4-2.4 3.8-4 7-4 5 0 9 4 9 9 0 7-6 13-16 20z"
                                fill="none"
                                stroke="#e54153"
                                strokeWidth="2.4"
                              />
                            </svg>
                            <em>09</em>
                          </span>
                        ) : (
                          <span key={day} className="cal-day">
                            {day}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  <div className="calendar-actions">
                    <div className="dropdown-wrap" ref={dropdownWrapRef}>
                      <button
                        type="button"
                        className="pill-btn cream-pill"
                        onClick={() => setCalendarMenuOpen((o) => !o)}
                        aria-expanded={calendarMenuOpen}
                      >
                        Thêm vào lịch
                      </button>

                      {calendarMenuOpen && (
                        <div className="calendar-dropdown" role="menu">
                          <button type="button" onClick={() => openExternalCalendar('google')}>
                            Google Calendar
                          </button>
                          <button type="button" onClick={downloadIcs}>
                            Apple Calendar (.ics)
                          </button>
                          <button type="button" onClick={() => openExternalCalendar('outlook')}>
                            Outlook
                          </button>
                          <button type="button" onClick={() => openExternalCalendar('yahoo')}>
                            Yahoo Calendar
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="pill-btn outline-cream-pill"
                      onClick={() => setRsvpOpen(true)}
                    >
                      Xác nhận tham dự
                    </button>
                  </div>
                </article>
              </Reveal>
            </section>

            {/* SECTION 5: Story */}
            <section className="card-section-pad story-section">
              <Reveal animation="fadeIn" duration={1.6} scrollContainerRef={scrollContainerRef}>
                <div className="story-paper-card">
                  <span className="section-kicker">CHUYỆN CHÚNG MÌNH</span>
                  <h2 className="section-title">Từ hai người xa lạ thành một gia đình</h2>
                  <p>
                    Có những cuộc gặp gỡ tưởng như tình cờ, rồi trở thành điều dịu dàng nhất trong
                    cuộc đời. Chúng mình chọn cùng nhau đi tiếp, bằng sự tin tưởng, tiếng cười và
                    thật nhiều yêu thương.
                  </p>
                  <p>Cảm ơn bạn đã có mặt trong hành trình ấy.</p>
                </div>
              </Reveal>
            </section>

            {/* SECTION 6: Venue & Embedded Map */}
            <section className="card-section-pad map-section">
              <Reveal animation="fadeIn" duration={1.6} scrollContainerRef={scrollContainerRef}>
                <span className="section-kicker">TIỆC CƯỚI TỔ CHỨC TẠI</span>
                <h2 className="section-title">Khách sạn Cầu Am</h2>
                <p className="map-address">Số 9 Chu Văn An, phường Yết Kiêu, quận Hà Đông, Hà Nội</p>
              </Reveal>

              <Reveal animation="fadeIn" duration={1.5} scrollContainerRef={scrollContainerRef}>
                <div className="map-card">
                  <iframe
                    className="map-iframe"
                    title="Bản đồ Khách sạn Cầu Am"
                    loading="lazy"
                    src={MAP_EMBED_URL}
                  />
                  <a
                    href={MAP_OPEN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-corner-btn"
                    aria-label="Mở bản đồ"
                  >
                    ↗
                  </a>
                  <a
                    href={MAP_OPEN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-expand-pill animate-bounce-5s"
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" />
                      <circle cx="12" cy="11" r="2.2" />
                    </svg>
                    <span>Mở</span>
                    <span className="map-pill-extra">&nbsp;trong Google Map</span>
                  </a>
                </div>
              </Reveal>
            </section>

            {/* SECTION 7: Mừng Cưới / Wedding Gift */}
            <section className="card-section-pad gift-section">
              <Reveal animation="fadeIn" duration={1.6} scrollContainerRef={scrollContainerRef}>
                <h2 className="gift-title">MỪNG CƯỚI</h2>
              </Reveal>
              <Reveal animation="fadeIn" duration={1.5} scrollContainerRef={scrollContainerRef}>
                <button
                  type="button"
                  className="gift-heart-btn animation-wobble"
                  onClick={() => setGiftOpen(true)}
                  aria-label="Mở hộp quà mừng cưới"
                >
                  <CrayonHeart />
                </button>
                <p className="gift-hint">Chạm vào trái tim để gửi lời chúc &amp; mừng cưới</p>
              </Reveal>
            </section>

            {/* SECTION 8: Full-bleed Thank You Footer */}
            <footer className="thankyou-footer">
              <Reveal
                animation="fadeIn"
                duration={1}
                delay={0.5}
                scrollContainerRef={scrollContainerRef}
                className="thankyou-bg-wrap"
              >
                <div className="thankyou-portrait-bg" />
                <div className="thankyou-scrim" />
              </Reveal>

              <Reveal
                animation="fadeInUp"
                duration={1.5}
                delay={0.5}
                scrollContainerRef={scrollContainerRef}
                className="thankyou-content"
              >
                <div className="thankyou-script">Thank you</div>
                <p>
                  Sự hiện diện của Quý Khách chính là món quà ý nghĩa nhất, gia đình chúng tôi vô
                  cùng trân quý khi được cùng Quý Khách chia sẻ niềm hạnh phúc trong ngày trọng đại
                  này.
                </p>
                <span className="thankyou-sign">Việt Dũng &amp; Minh Anh</span>
              </Reveal>
            </footer>
          </div>

          {/* Wishes Bottom-Sheet Popup inside card frame */}
          {wishesOpen && (
            <div
              className="sheet-backdrop"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setWishesOpen(false);
              }}
            >
              <div className="blessing-sheet-shell">
                <div className="bless-logo" aria-hidden="true">♥</div>
                <section className="blessing-box-popup" role="dialog" aria-label="Gửi lời chúc">
                  <button
                    type="button"
                    className="sheet-close"
                    onClick={() => setWishesOpen(false)}
                    aria-label="Đóng hộp lời chúc"
                  >
                    ×
                  </button>
                  <h3>Lời chúc yêu thương</h3>
                <form onSubmit={handleWishSubmit} className="wish-form">
                  <input
                    type="text"
                    placeholder="Tên của bạn"
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    required
                    maxLength={60}
                  />
                  <textarea
                    rows={2}
                    placeholder="Nhập lời chúc gửi tới Việt Dũng & Minh Anh..."
                    value={wishMsg}
                    onChange={(e) => setWishMsg(e.target.value)}
                    required
                    maxLength={200}
                  />
                  <div className="wish-suggestions">
                    {WISH_SUGGESTIONS.map((s, idx) => (
                      <button key={idx} type="button" onClick={() => setWishMsg(s)}>
                        Gợi ý {idx + 1}
                      </button>
                    ))}
                  </div>
                  <button type="submit" className="wish-submit-btn">
                    Gửi lời chúc
                  </button>
                </form>

                <div className="wish-list">
                  {wishes.map((w) => (
                    <div key={w.id} className="wish-list-item">
                      <strong>{w.name}</strong>
                      <p>{w.message}</p>
                    </div>
                  ))}
                </div>
                </section>
              </div>
            </div>
          )}
        </main>

        {/* Right-Side Floating Action Rail */}
        <aside className="action-rail" aria-label="Tương tác thiệp cưới">
          <div className="rail-avatar" title="Việt Dũng & Minh Anh">
            VĐ·MA
          </div>

          <button
            type="button"
            className={`rail-btn ${liked ? 'is-liked' : ''}`}
            onClick={toggleLike}
            aria-label="Thích thiệp cưới"
          >
            <span className="rail-circle">♥</span>
            <span className="rail-label">{likeCount}</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={() => setWishesOpen((o) => !o)}
            aria-label="Lời chúc"
          >
            <span className="rail-circle">💬</span>
            <span className="rail-label">{wishes.length}</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={() => setGiftOpen(true)}
            aria-label="Quà mừng"
          >
            <span className="rail-circle">🎁</span>
            <span className="rail-label">Quà mừng</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={() => setRsvpOpen(true)}
            aria-label="Xác nhận tham dự"
          >
            <span className="rail-circle">✓</span>
            <span className="rail-label">Xác nhận</span>
          </button>

          <button type="button" className="rail-btn" onClick={handleShare} aria-label="Chia sẻ">
            <span className="rail-circle">↗</span>
            <span className="rail-label">Chia sẻ</span>
          </button>

          <button
            type="button"
            className="rail-btn"
            onClick={() => setPhoneQrOpen(true)}
            aria-label="Xem trên điện thoại"
          >
            <span className="rail-circle">📱</span>
            <span className="rail-label">Điện thoại</span>
          </button>
        </aside>

        {/* Outer Desktop Scroll Up / Down Buttons */}
        <div className="scroll-nav-btns" aria-label="Điều hướng cuộn">
          <button type="button" onClick={() => scrollByStep(-1)} aria-label="Cuộn lên">
            ▲
          </button>
          <button type="button" onClick={() => scrollByStep(1)} aria-label="Cuộn xuống">
            ▼
          </button>
        </div>
      </div>

      {/* Gift QR Modal */}
      {giftOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setGiftOpen(false);
          }}
        >
          <section className="zen-modal gift-modal" role="dialog" aria-modal="true" aria-labelledby="gift-modal-title">
            <button type="button" className="modal-close" onClick={() => setGiftOpen(false)} aria-label="Đóng">
              ×
            </button>
            <h2 id="gift-modal-title">Hộp Quà Yêu Thương</h2>
            <p className="modal-sub">Cảm ơn tình cảm của bạn dành cho Việt Dũng &amp; Minh Anh</p>

            <div className="gift-cards-grid">
              <div className="gift-person-card groom-card">
                <span className="gift-role">Chú rể</span>
                <strong>Nguyễn Việt Dũng</strong>
                <div className="gift-qr-box">
                  <img
                    src="/qr-mung-cuoi.png"
                    alt="Mã QR mừng cưới Nguyễn Việt Dũng"
                    className="qr-svg"
                  />
                </div>
                <a
                  href="/qr-mung-cuoi.png"
                  download="qr-mung-cuoi-viet-dung-minh-anh.png"
                  className="copy-stk-btn"
                >
                  Tải mã QR
                </a>
              </div>

              <div className="gift-person-card bride-card">
                <span className="gift-role">Cô dâu</span>
                <strong>Vũ Minh Anh</strong>
                <div className="gift-qr-box">
                  <img
                    src="/qr-mung-cuoi.png"
                    alt="Mã QR mừng cưới Vũ Minh Anh"
                    className="qr-svg"
                  />
                </div>
                <a
                  href="/qr-mung-cuoi.png"
                  download="qr-mung-cuoi-viet-dung-minh-anh.png"
                  className="copy-stk-btn"
                >
                  Tải mã QR
                </a>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* RSVP Modal */}
      {rsvpOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRsvpOpen(false);
          }}
        >
          <section className="zen-modal" role="dialog" aria-modal="true" aria-labelledby="rsvp-title">
            <button type="button" className="modal-close" onClick={() => setRsvpOpen(false)} aria-label="Đóng">
              ×
            </button>
            <h2 id="rsvp-title">Hẹn gặp bạn nhé</h2>
            <p className="modal-sub">
              {rsvpSavedName
                ? `Bạn đã xác nhận với tên ${rsvpSavedName}. Có thể gửi cập nhật lại nếu cần.`
                : 'Cho chúng mình biết bạn có thể đến chung vui không.'}
            </p>
            <form
              className="rsvp-form"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const guest = String(data.get('guest') ?? '').trim();
                if (!guest) return;
                setRsvpSavedName(guest);
                try {
                  localStorage.setItem(STORAGE_KEYS.rsvp, guest);
                } catch {
                  // Ignore storage errors
                }
                notify(`Cảm ơn ${guest}, chúng mình đã ghi nhận lời xác nhận.`);
                setRsvpOpen(false);
              }}
            >
              <label htmlFor="guest">Tên của bạn</label>
              <input id="guest" name="guest" required maxLength={80} autoComplete="name" />

              <label htmlFor="attendance">Xác nhận</label>
              <select id="attendance" name="attendance">
                <option value="yes">Mình sẽ tham dự</option>
                <option value="no">Tiếc quá, mình bận mất</option>
              </select>

              <label htmlFor="guestsCount">Số lượng khách</label>
              <select id="guestsCount" name="guestsCount" defaultValue="1">
                <option value="1">1 người</option>
                <option value="2">2 người</option>
                <option value="3">3 người</option>
                <option value="4">4 người</option>
              </select>

              <button type="submit" className="rsvp-submit-btn">
                Gửi xác nhận
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Phone QR Modal */}
      {phoneQrOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPhoneQrOpen(false);
          }}
        >
          <section className="zen-modal phone-modal" role="dialog" aria-modal="true" aria-labelledby="phone-qr-title">
            <button type="button" className="modal-close" onClick={() => setPhoneQrOpen(false)} aria-label="Đóng">
              ×
            </button>
            <h2 id="phone-qr-title">Xem trên điện thoại</h2>
            <p className="modal-sub">Quét mã QR để mở thiệp cưới trên thiết bị di động</p>
            <div className="phone-qr-wrap">
              {phoneQrUrl && (
                <img src={phoneQrUrl} alt="Mã QR mở thiệp cưới trên điện thoại" className="qr-svg" />
              )}
            </div>
            <button
              type="button"
              className="rsvp-submit-btn"
              onClick={() => copyText(shareUrl, 'liên kết thiệp')}
            >
              Sao chép link thiệp
            </button>
          </section>
        </div>
      )}

      {/* Toast Notification */}
      <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
