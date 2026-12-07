'use client';

import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientMusicPlayer } from './components/AmbientMusic';
import { DoorOpening } from './components/DoorOpening';
import { PhotoCarousel } from './components/PhotoCarousel';
import { Reveal } from './components/Reveal';

interface WishItem {
  id: string;
  name: string;
  message: string;
}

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

const archPath = (cx: number, w: number, springY: number, baseY: number, inset = 0) => {
  const r = w / 2 - inset;
  return `M${(cx - r).toFixed(1)} ${baseY}V${springY}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(
    2 * r
  ).toFixed(1)} 0V${baseY}`;
};

const range = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let v = from; v <= to + 0.001; v += step) out.push(Number(v.toFixed(1)));
  return out;
};

/* Onion/Byzantine dome profile: widest slightly below mid-height, tapering to a point. */
const onionPath = (cx: number, base: number, r: number, h: number) => {
  const A = (k: number) => (cx + r * k).toFixed(1);
  const Y = (t: number) => (base - h * t).toFixed(1);
  return (
    `M${A(-1)} ${Y(0)}` +
    `C${A(-1.07)} ${Y(0.28)} ${A(-0.88)} ${Y(0.6)} ${A(-0.46)} ${Y(0.87)}` +
    `C${A(-0.28)} ${Y(0.97)} ${A(-0.14)} ${Y(1)} ${A(0)} ${Y(1)}` +
    `C${A(0.14)} ${Y(1)} ${A(0.28)} ${Y(0.97)} ${A(0.46)} ${Y(0.87)}` +
    `C${A(0.88)} ${Y(0.6)} ${A(1.07)} ${Y(0.28)} ${A(1)} ${Y(0)}`
  );
};

const onionRib = (cx: number, base: number, r: number, h: number, c: number) => {
  const A = (k: number) => (cx + r * c * k).toFixed(1);
  return (
    `M${A(1)} ${base}C${A(1.04)} ${(base - h * 0.32).toFixed(1)} ${A(0.72)} ${(
      base -
      h * 0.7
    ).toFixed(1)} ${cx} ${(base - h * 0.99).toFixed(1)}`
  );
};

const onionBand = (cx: number, base: number, r: number, h: number, t: number) => {
  const hw = r * Math.sqrt(Math.max(0, 1 - t * t)) * 0.97;
  const y = (base - h * t).toFixed(1);
  return `M${(cx - hw).toFixed(1)} ${y}q${hw.toFixed(1)} 3.4 ${(2 * hw).toFixed(1)} 0`;
};

const ROOF = 128;
const LEDGE = 136;

const PORTALS = [
  { cx: 86, w: 40 },
  { cx: 142, w: 44 },
  { cx: 210, w: 62 },
  { cx: 278, w: 44 },
  { cx: 334, w: 40 },
];

const GALLERY = [66, 108, 150, 192, 234, 276, 318, 360];

const DOMES = [
  { cx: 76, r: 18, h: 26, base: 112, drum: 130, wins: [-8, 8], ww: 6, ribs: [-0.5, 0.5] },
  { cx: 142, r: 24, h: 34, base: 104, drum: 130, wins: [-11, 0, 11], ww: 7, ribs: [-0.62, 0, 0.62] },
  { cx: 210, r: 36, h: 50, base: 104, drum: 0, wins: [], ww: 0, ribs: [-0.74, -0.36, 0, 0.36, 0.74] },
  { cx: 278, r: 24, h: 34, base: 104, drum: 130, wins: [-11, 0, 11], ww: 7, ribs: [-0.62, 0, 0.62] },
  { cx: 344, r: 18, h: 26, base: 112, drum: 130, wins: [-8, 8], ww: 6, ribs: [-0.5, 0.5] },
];

const SPIRES = [46, 104, 316, 374];

function BasilicaDome({ cx, r, h, base, drum, wins, ww, ribs }: (typeof DOMES)[number]) {
  const apex = base - h;
  const dr = r * 0.84;
  return (
    <g>
      <path d={onionPath(cx, base, r, h)} className="wm-bold" />
      {ribs.map((c) => (
        <path key={c} className="wm-fine" d={onionRib(cx, base, r, h, c)} />
      ))}
      {[0.46, 0.78].map((t) => (
        <path key={t} className="wm-fine" d={onionBand(cx, base, r, h, t)} />
      ))}
      <path className="wm-bold" d={`M${(cx - r - 4).toFixed(1)} ${base}h${(2 * (r + 4)).toFixed(1)}`} />
      {drum > 0 && (
        <>
          <path
            className="wm-mid"
            d={`M${(cx - dr).toFixed(1)} ${ROOF}V${base}h${(2 * dr).toFixed(1)}V${ROOF}`}
          />
          {wins.map((o) => (
            <path
              key={o}
              className="wm-fine"
              d={archPath(cx + o, ww, base + 7, ROOF - 3)}
            />
          ))}
        </>
      )}
      <path className="wm-mid" d={`M${cx - 4.5} ${apex.toFixed(1)}v-9h9v9`} />
      <circle className="wm-fine" cx={cx} cy={apex - 11.5} r="1.9" />
      <path className="wm-mid" d={`M${cx} ${(apex - 13).toFixed(1)}v-8m-3.6 3.4h7.2`} />
    </g>
  );
}

function BasilicaPortal({ cx, w }: { cx: number; w: number }) {
  const spring = 204;
  const base = 238;
  const door = w / 2 - 15;
  return (
    <g>
      <path className="wm-bold" d={archPath(cx, w, spring, base)} />
      <path className="wm-mid" d={archPath(cx, w, spring, base, 6)} />
      <path className="wm-fine" d={archPath(cx, w, spring, base, 12)} />
      <path
        className="wm-mid"
        d={`M${(cx - door).toFixed(1)} ${base}v-${base - spring - 2}h${(2 * door).toFixed(
          1,
        )}v${base - spring - 2}`}
      />
      <path className="wm-fine" d={`M${cx} ${base}v-${base - spring - 2}`} />
    </g>
  );
}

function BasilicaHorse({ x, flip }: { x: number; flip: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${flip} 1)`}>
      <path className="wm-bold" d="M-7 -7.6c2 -3.4 8 -3.4 10 0c-2 2.8 -8 2.8 -10 0z" />
      <path className="wm-mid" d="M-4.8 -7.8l-2 7.8M3.6 -7.8l2 7.8" />
      <path className="wm-bold" d="M2.6 -9.4c2.8 -0.8 4 -3 3.6 -5.6c1.4 -0.4 2.4 0.6 2.4 2.2c0 2.2 -1.8 3.6 -3.6 4.2" />
      <path className="wm-fine" d="M-6.6 -9.6c-1.8 -1 -3 -0.4 -3.2 1.2" />
    </g>
  );
}

function CastleWatermark() {
  return (
    <svg viewBox="0 0 420 250" className="castle-watermark" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* stylobate */}
        <path className="wm-bold" d="M22 238h376M34 246h352M28 242h364" />

        {/* ground arcade + bay joints */}
        {PORTALS.map((p) => (
          <BasilicaPortal key={p.cx} cx={p.cx} w={p.w} />
        ))}
        {[56, 113, 172, 248, 307, 364].map((x) => (
          <path key={x} className="wm-fine" d={`M${x} 238V200`} />
        ))}
        <path className="wm-fine" d={`M${210 - 13} 200a13 13 0 0 1 26 0`} />
        <circle className="wm-fine" cx={210} cy={180} r="3.4" />

        {/* main cornice */}
        <path className="wm-bold" d="M38 158h344M38 165h344" />

        {/* upper loggia */}
        {GALLERY.map((cx) => (
          <path key={cx} className="wm-mid" d={archPath(cx, 30, 150, 158)} />
        ))}
        {range(87, 340, 42).map((x) => (
          <path key={x} className="wm-fine" d={`M${x} 158v-8`} />
        ))}

        {/* balustrade ledge */}
        <path className="wm-bold" d={`M38 ${ROOF}h344M38 ${LEDGE}h344`} />
        {range(50, 372, 24).map((x) => (
          <path key={x} className="wm-fine" d={`M${x} ${LEDGE}v-${LEDGE - ROOF}`} />
        ))}

        {/* domes, tallest at the centre */}
        {DOMES.map((d) => (
          <BasilicaDome key={d.cx} {...d} />
        ))}

        {/* corner pinnacles */}
        {SPIRES.map((x) => (
          <g key={x} className="wm-mid">
            <path d={`M${x - 5} ${ROOF}l5 -34l5 34`} />
            <path className="wm-fine" d={`M${x - 7} ${ROOF}h14`} />
            <circle cx={x} cy={ROOF - 38} r="2" />
          </g>
        ))}

        {/* bronze quadriga on the balustrade */}
        <g transform="translate(210 128) scale(1.55)">
          {[-19, -6.5, 6.5, 19].map((o, i) => (
            <BasilicaHorse key={o} x={o} flip={i % 2 ? -1 : 1} />
          ))}
          <path className="wm-bold" d="M-28 0h56" />
        </g>
      </g>
    </svg>
  );
}

type Pt = { x: number; y: number };
type Curve = [Pt, Pt, Pt, Pt];

const curvePoint = (c: Curve, t: number): Pt => {
  const u = 1 - t;
  return {
    x: u ** 3 * c[0].x + 3 * u ** 2 * t * c[1].x + 3 * u * t ** 2 * c[2].x + t ** 3 * c[3].x,
    y: u ** 3 * c[0].y + 3 * u ** 2 * t * c[1].y + 3 * u * t ** 2 * c[2].y + t ** 3 * c[3].y,
  };
};

const curveAngle = (c: Curve, t: number) => {
  const u = 1 - t;
  const dx =
    3 * u ** 2 * (c[1].x - c[0].x) + 6 * u * t * (c[2].x - c[1].x) + 3 * t ** 2 * (c[3].x - c[2].x);
  const dy =
    3 * u ** 2 * (c[1].y - c[0].y) + 6 * u * t * (c[2].y - c[1].y) + 3 * t ** 2 * (c[3].y - c[2].y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
};

const curvePath = (c: Curve) =>
  `M${c[0].x} ${c[0].y}C${c[1].x} ${c[1].y} ${c[2].x} ${c[2].y} ${c[3].x} ${c[3].y}`;

const leafHalf = (L: number, t: number) => L * 0.32 * Math.sin(Math.PI * t) * (1 - 0.3 * t);

function leafOutline(L: number, teeth: number) {
  const step = L / teeth;
  const parts = ['M0 0'];
  for (let i = 1; i <= teeth; i++) {
    const x = i * step;
    parts.push(
      `Q${(x - step * 0.5).toFixed(1)} ${(-leafHalf(L, (i - 0.5) / teeth) * 1.4).toFixed(1)} ${x.toFixed(
        1,
      )} ${(-leafHalf(L, i / teeth) * 0.42).toFixed(1)}`,
    );
  }
  for (let i = teeth; i >= 1; i--) {
    const x = i * step;
    parts.push(
      `Q${(x + step * 0.5).toFixed(1)} ${(leafHalf(L, (i - 0.5) / teeth) * 1.4).toFixed(1)} ${x.toFixed(
        1,
      )} ${(leafHalf(L, i / teeth) * 0.42).toFixed(1)}`,
    );
  }
  parts.push('L0 0Z');
  return parts.join(' ');
}

function leafVeins(L: number, teeth: number) {
  const run = (L / teeth) * 0.95;
  const parts = [`M1 0L${(L - 1).toFixed(1)} 0`];
  for (let i = 1; i < teeth; i++) {
    const x = (i * L) / teeth;
    const h = leafHalf(L, i / teeth) * 0.86;
    parts.push(`M${x.toFixed(1)} 0q${(run * 0.45).toFixed(1)} ${(-h * 0.4).toFixed(1)} ${run.toFixed(1)} ${(-h).toFixed(1)}`);
    parts.push(`M${x.toFixed(1)} 0q${(run * 0.45).toFixed(1)} ${(h * 0.4).toFixed(1)} ${run.toFixed(1)} ${h.toFixed(1)}`);
  }
  return parts.join(' ');
}

type LeafSpec = { x: number; y: number; rot: number; L: number; teeth: number };

function leavesOn(c: Curve, count: number, len: number, spread: number, teeth: number): LeafSpec[] {
  return Array.from({ length: count }, (_, i) => {
    const t = 0.08 + (i / Math.max(count - 1, 1)) * 0.86;
    const p = curvePoint(c, t);
    return {
      x: p.x,
      y: p.y,
      rot: curveAngle(c, t) + (i % 2 === 0 ? spread : -spread),
      L: len * (1 - 0.5 * t),
      teeth: Math.max(4, teeth - Math.round(t * 2)),
    };
  });
}

const MAIN_STEM: Curve = [
  { x: 70, y: 196 },
  { x: 57, y: 150 },
  { x: 66, y: 82 },
  { x: 88, y: 26 },
];

const SIDE_STEMS: Curve[] = [
  [
    { x: 63, y: 159 },
    { x: 51, y: 154 },
    { x: 38, y: 147 },
    { x: 28, y: 129 },
  ],
  [
    { x: 69, y: 117 },
    { x: 84, y: 113 },
    { x: 100, y: 106 },
    { x: 112, y: 91 },
  ],
  [
    { x: 77, y: 75 },
    { x: 68, y: 67 },
    { x: 60, y: 58 },
    { x: 51, y: 47 },
  ],
];

const SPRIG_LEAVES: LeafSpec[] = [
  ...leavesOn(MAIN_STEM, 11, 34, 56, 7),
  ...leavesOn(SIDE_STEMS[0], 5, 19, 52, 5),
  ...leavesOn(SIDE_STEMS[1], 5, 19, 54, 5),
  ...leavesOn(SIDE_STEMS[2], 4, 16, 50, 4),
];

const PETALS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
const STAMENS = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3 + 0.4);

const SPRIG_FLOWERS: Array<[number, number, number, number]> = [
  [89, 23, 1, 0],
  [104, 33, 0.78, 22],
  [76, 33, 0.72, -14],
  [96, 46, 0.55, 38],
  [26, 124, 0.6, 12],
];

const SPRIG_BERRIES: Array<[number, number]> = [
  [112, 91],
  [51, 47],
  [61, 176],
];

function FloralBranch({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 200" className={className} aria-hidden="true">
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={curvePath(MAIN_STEM)} strokeWidth="1.4" />
        {SIDE_STEMS.map((c, i) => (
          <path key={i} d={curvePath(c)} strokeWidth="1" />
        ))}

        {SPRIG_LEAVES.map((lf, i) => (
          <g key={i} transform={`translate(${lf.x.toFixed(1)} ${lf.y.toFixed(1)}) rotate(${lf.rot.toFixed(1)})`}>
            <path d={leafOutline(lf.L, lf.teeth)} strokeWidth="0.85" fill="currentColor" fillOpacity="0.1" />
            <path d={leafVeins(lf.L, lf.teeth)} strokeWidth="0.4" opacity="0.85" />
          </g>
        ))}

        {SPRIG_FLOWERS.map(([x, y, s, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
            {PETALS.map((a, j) => (
              <ellipse
                key={j}
                cx={(6.4 * Math.cos(a)).toFixed(1)}
                cy={(6.4 * Math.sin(a)).toFixed(1)}
                rx="4.6"
                ry="2.6"
                transform={`rotate(${((a * 180) / Math.PI).toFixed(1)} ${(6.4 * Math.cos(a)).toFixed(1)} ${(
                  6.4 * Math.sin(a)
                ).toFixed(1)})`}
                strokeWidth="0.7"
                fill="currentColor"
                fillOpacity="0.12"
              />
            ))}
            <circle r="2.7" strokeWidth="0.6" fill="currentColor" fillOpacity="0.2" />
            {STAMENS.map((a, j) => (
              <path
                key={j}
                strokeWidth="0.45"
                d={`M0 0l${(5.4 * Math.cos(a)).toFixed(1)} ${(5.4 * Math.sin(a)).toFixed(1)}`}
              />
            ))}
          </g>
        ))}

        {SPRIG_BERRIES.map(([x, y], i) => (
          <g key={i} strokeWidth="0.7">
            <path d={`M${x} ${y}l-5 -6M${x} ${y}l2 -8M${x} ${y}l6 -4`} />
            <circle cx={x - 5.6} cy={y - 7.4} r="2.5" fill="currentColor" fillOpacity="0.16" />
            <circle cx={x + 1.6} cy={y - 9.4} r="2.1" fill="currentColor" fillOpacity="0.16" />
            <circle cx={x + 6.8} cy={y - 5.2} r="1.8" fill="currentColor" fillOpacity="0.16" />
          </g>
        ))}

        <path
          d="M88 26c8-8 16-5 16 3c0 6-6 9-10 6c-3-2-2-6 1-7M70 196c-6 4-14 3-17-3"
          strokeWidth="0.7"
        />
        <path d="M63 159c-4-6-2-12 4-13M69 117c5-5 12-3 14 3" strokeWidth="0.6" />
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
                    <img src="/hero-couple.webp" alt="Việt Dũng và Minh Anh" />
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

            {/* SECTION 7.5: Inline Wishes Zone */}
            <section className="card-section-pad wishes-zone-section">
              <Reveal animation="fadeIn" duration={1.5} scrollContainerRef={scrollContainerRef}>
                <div className="wishes-zone-card">
                  <span className="section-kicker">SỔ LƯU BÚT</span>
                  <h2 className="section-title">Lời chúc yêu thương</h2>
                  <p className="wishes-zone-count">{wishes.length} lời chúc đã gửi</p>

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

                  <div className="wishes-zone-list custom-scrollbar">
                    {wishes.map((w) => (
                      <div key={w.id} className="wishes-zone-item">
                        <strong>{w.name}</strong>
                        <p>{w.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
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
