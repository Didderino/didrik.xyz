import React, { useState, useEffect, useRef, useMemo, useCallback, useContext, createContext } from 'react';

// ---------- DATA ----------
// Item shapes:
//   { id, title, subtitle, body }                       → opens a content panel
//   { id, title, subtitle, href }                       → opens an external link in a new tab
//   { id, title, subtitle, body: "skate-edit", youtube }→ skate edit (video embed)
//   { id, title, subtitle, body: "film-roll", slug, count, meta } → film roll gallery
//
// HOW TO ADD A NEW PHOTO ROLL:
//   1. Put scans in /img/<slug>/ as 01.jpg, 02.jpg, ... NN.jpg (zero-padded).
//   2. Add a new entry below with that slug and count.
//   3. Run `cd ~/didrik-site && npx vercel --prod`.
//
// HOW TO ADD A LOGBOOK ENTRY: scroll down to LOG_ENTRIES.
const CATEGORIES = [
  {
    id: "about",
    label: "About me",
    icon: "user",
    items: [
      { id: "about-me", title: "About Didrik", subtitle: "23 · bergen / berlin", body: "about" },
      { id: "now", title: "Now", subtitle: "Winter 2026", body: "now" },
      { id: "contact", title: "Contact", subtitle: "Send me an email", mailto: true, icon: "mail" },
    ],
  },
  {
    id: "work",
    label: "Projects",
    icon: "imac",
    items: [
      // `badge` overrides the category icon in the menu list — each work item
      // shows its own favicon under a small glassy frame instead of the iMac glyph.
      { id: "w-stue",      title: "stue",                subtitle: "A shared home for your flat",         body: "work-stue",     badge: "/img/work-stue/favicon.png" },
      { id: "w-t3shop",    title: "t3shop",              subtitle: "Website · Shopify Liquid",          body: "work-t3shop",   badge: "/img/work-t3shop/favicon.png" },
      { id: "w-claudia",   title: "Claudia Galbraith",   subtitle: "Website · Films & photographs",     body: "work-claudia",  badge: "/img/work-claudia/favicon.png" },
      { id: "w-amalie",    title: "Amalie Østensjø-Kristensen", subtitle: "Website · Director portfolio", body: "work-amalie",   badge: "/img/work-amalie/favicon.png" },
      { id: "w-bullneck",  title: "Bullneck Ballerina",  subtitle: "Website · Berlin post-punk",        body: "work-bullneck", badge: "/img/work-bullneck/favicon.png" },
    ],
  },
  {
    id: "pictures",
    label: "Photos",
    icon: "image",
    items: [
      // slug → folder name under public/img/. count → number of images there.
      // Add new sets by dropping images named 01.jpg, 02.jpg, ... into a new
      // folder and prepending a new entry here.
      // `badge` here is a 128px thumb of the set's first photo. Generate with
      // `sips -Z 128 -s format jpeg public/img/<slug>/01.jpg --out public/img/<slug>/thumb.jpg`.
      { id: "p-2023", title: "2023", subtitle: "Olympus Mju II · Kodak Gold + B&W", body: "film-roll",
        slug: "pack-01", count: 2, badge: "/img/pack-01/thumb.jpg",
        meta: { camera: "Olympus Mju II", stock: "Kodak Gold + B&W", date: "2023" } },
      { id: "p-japan", title: "Japan", subtitle: "Fuji Rensha · Fuji · 2024", body: "film-roll",
        slug: "roll-01", count: 6, badge: "/img/roll-01/thumb.jpg",
        meta: { camera: "Fuji Rensha", stock: "Fuji", date: "Japan, 2024" } },
    ],
  },
  {
    id: "skate",
    label: "Skate",
    icon: "skate",
    items: [
      {
        id: "sk-everyday", title: "EVERYDAY", subtitle: "Views Limited · Bergen 2023",
        body: "skate-edit", youtube: "iJQ_2I1RRo4", badge: "/img/skate/everyday.jpg",
        credits: {
          film: "Georg Nuttall",
          cast: ["Amund Jonsson", "Didrik", "Povilas Jucys", "Sander Systad", "August Hågøy", "Elias Heitmann", "Hauk Vangen", "Oliver Nuttall"],
          additional: ["Herman Bucher", "Frank Williams Kayasman", "Andreas Ottesen", "Victor Dale", "Truls Knarvik", "Kristoffer Kaald", "Dovydas Jucys", "Mikolaj Wilczak", "Håvard Helleland", "Jonas Bang"],
          location: "Bergen, 2023",
        },
      },
      {
        id: "sk-paristokyo", title: "PARIS TOKYO", subtitle: "Views Limited · Bergen 2022",
        body: "skate-edit", youtube: "XAoQOppZdf8", badge: "/img/skate/paristokyo.jpg",
        credits: {
          film: "Georg Nuttall (filmed & edited)",
          cast: ["August Hågøy", "Jonas Bang", "Didrik"],
          music: "Tim Hecker · John Glacier",
          location: "Bergen, 2022",
        },
      },
      {
        id: "sk-who", title: "WHO?", subtitle: "Views Limited · Bergen 2021",
        body: "skate-edit", youtube: "_zNDGDopFQI", badge: "/img/skate/who.jpg",
        credits: {
          film: "Georg Nuttall",
          cast: ["Amund Jonsson", "Povilas Jucys", "Sean Stephenson", "Didrik", "August Hågøy", "Jonas Bang", "Herman Bucher", "Andreas Ottesen", "Sander Systad", "Oliver Nuttall", "Elias Heitmann"],
          location: "Bergen, 2021",
        },
      },
    ],
  },
  {
    id: "sounds",
    label: "Music",
    icon: "note",
    items: [
      // All three pulled live from Spotify. Setup once with scripts/spotify-auth.js.
      { id: "now-playing",     title: "Now Playing",     subtitle: "Live from Spotify",  body: "now-playing" },
      { id: "on-rotation",     title: "On Rotation",     subtitle: "Top tracks · 4 weeks", body: "on-rotation" },
      { id: "recently-played", title: "Recently Played", subtitle: "Last 10",            body: "recently-played" },
    ],
  },
  {
    id: "links",
    label: "Links",
    icon: "link",
    items: [
      { id: "ig", title: "Instagram", subtitle: "@didrikln", href: "https://instagram.com/didrikln/" },
    ],
  },
];


// ---------- ICONS (original glyphs) ----------
function Icon({ name, size = 64 }) {
  const stroke = "rgba(255,255,255,0.92)";
  const fill = "rgba(255,255,255,0.10)";
  const common = { width: size, height: size, viewBox: "0 0 64 64", fill: "none", stroke, strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "mail":
      return (
        <svg {...common}>
          <rect x="10" y="17" width="44" height="30" rx="3" fill={fill} />
          <path d="M11 20l21 16 21-16" />
        </svg>
      );
    case "user":
      return (
        <svg {...common}>
          <circle cx="32" cy="24" r="9" fill={fill} />
          <path d="M14 52c2-9 10-14 18-14s16 5 18 14" fill={fill} />
        </svg>
      );
    case "doc":
      return (
        <svg {...common}>
          <path d="M18 10h20l10 10v34H18z" fill={fill} />
          <path d="M38 10v10h10" />
          <path d="M24 30h16M24 38h16M24 46h10" />
        </svg>
      );
    case "imac":
      // Big desktop monitor — wide screen, narrow neck, foot at the bottom.
      return (
        <svg {...common}>
          {/* Monitor body */}
          <rect x="6" y="10" width="52" height="34" rx="2" fill={fill} />
          {/* Inner screen bezel */}
          <rect x="10" y="14" width="44" height="24" rx="1" />
          {/* Stand neck */}
          <path d="M28 44 L36 44 L34 52 L30 52 Z" fill={fill} />
          {/* Base / foot */}
          <line x1="16" y1="52" x2="48" y2="52" />
        </svg>
      );
    case "image":
      return (
        <svg {...common}>
          <rect x="10" y="14" width="44" height="36" rx="2" fill={fill} />
          <circle cx="22" cy="26" r="3.5" />
          <path d="m14 46 12-12 10 10 6-6 8 8" />
        </svg>
      );
    case "note":
      return (
        <svg {...common}>
          <path d="M26 46V14l22-4v32" fill={fill} />
          <circle cx="22" cy="46" r="5" fill={fill} />
          <circle cx="44" cy="42" r="5" fill={fill} />
        </svg>
      );
    case "link":
      return (
        <svg {...common}>
          <path d="M28 36c-4-4-4-10 0-14l6-6c4-4 10-4 14 0s4 10 0 14l-4 4" fill={fill} />
          <path d="M36 28c4 4 4 10 0 14l-6 6c-4 4-10 4-14 0s-4-10 0-14l4-4" fill={fill} />
        </svg>
      );
    case "skate":
      // Skateboard truck, front view: kingpin nut on top, wide hanger across
      // the middle with axle stubs poking out the ends, baseplate trapezoid +
      // pivot bushing underneath.
      return (
        <svg {...common}>
          {/* kingpin nut */}
          <circle cx="32" cy="19" r="2.2" fill={fill} />
          {/* hanger — long pill with a gentle dip on top where the kingpin sits */}
          <path d="M8 30 C8 26 13 24 19 25 C24 26 28 24 32 24 C36 24 40 26 45 25 C51 24 56 26 56 30 C56 34 51 36 45 35 L19 35 C13 36 8 34 8 30 Z" fill={fill} />
          {/* axle stubs */}
          <line x1="2" y1="30" x2="8" y2="30" />
          <line x1="56" y1="30" x2="62" y2="30" />
          {/* axle-end nuts */}
          <circle cx="3" cy="30" r="1.4" fill={fill} />
          <circle cx="61" cy="30" r="1.4" fill={fill} />
          {/* baseplate trapezoid below the hanger */}
          <path d="M26 36 L38 36 L36 46 L28 46 Z" fill={fill} />
          {/* pivot bushing */}
          <rect x="28" y="46" width="8" height="3" rx="1" fill={fill} />
        </svg>
      );
    case "pin":
      // Classic map pin droplet with a smaller circle inside.
      return (
        <svg {...common}>
          <path d="M32 8c-9 0-16 7-16 16 0 12 16 32 16 32s16-20 16-32c0-9-7-16-16-16z" fill={fill} />
          <circle cx="32" cy="24" r="6" />
        </svg>
      );
    default:
      return <svg {...common}><circle cx="32" cy="32" r="14" fill={fill} /></svg>;
  }
}

// Smaller item-icon variant
function ItemIcon({ category, size = 36 }) {
  return <Icon name={CATEGORIES.find(c => c.id === category)?.icon || "doc"} size={size} />;
}

// ---------- BACKGROUND WAVE ----------
// Mathematically periodic ribbon paths — period 1200px exactly matches the
// CSS animation's translateX(-1200px), so the loop is seamless (the previous
// hand-drawn paths weren't periodic, which is what caused the visible reset).
// Each ribbon is a primary sine (full period) + a secondary sine at half-period
// with 20% amplitude for organic feel; both are periodic over 1200, so the sum
// is too.
const RIBBON_PERIOD = 1200;
function generateWavePath({ baseline, amplitude, phase = 0,
                            startX = -1200, endX = 4200, step = 30 }) {
  const pts = [];
  for (let x = startX; x <= endX; x += step) {
    const t1 = 2 * Math.PI * (x + phase) / RIBBON_PERIOD;
    const t2 = 2 * Math.PI * (x + phase * 1.3) / (RIBBON_PERIOD / 2);
    const y = baseline + amplitude * Math.sin(t1) + amplitude * 0.2 * Math.sin(t2);
    pts.push(`${x.toFixed(0)},${y.toFixed(1)}`);
  }
  return "M" + pts.join(" L");
}
// Tight cluster — same shape, slightly offset, like the PS3 XMB ribbon band.
// Each layer differs by only a few px in baseline and a small phase shift, so
// stacked together they read as one cohesive wave rather than five scattered
// ones. Stroke width + opacity per layer (set in CSS) is what gives the
// halo-to-hairline gradient look.
const RIBBON_PATHS = [
  generateWavePath({ baseline: 638, amplitude: 88, phase:   0 }),
  generateWavePath({ baseline: 642, amplitude: 90, phase:  35 }),
  generateWavePath({ baseline: 640, amplitude: 92, phase:  70 }),
  generateWavePath({ baseline: 641, amplitude: 89, phase:  20 }),
  generateWavePath({ baseline: 639, amplitude: 91, phase:  50 }),
];

// CSS ease-in-out, cubic-bezier(0.42, 0, 0.58, 1), solved by bisection.
function easeInOut(x) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) {
    const s = (lo + hi) / 2;
    const bx = 3 * (1 - s) * (1 - s) * s * 0.42 + 3 * (1 - s) * s * s * 0.58 + s * s * s;
    if (bx < x) lo = s; else hi = s;
  }
  const s = (lo + hi) / 2;
  return 3 * (1 - s) * s * s + s * s * s;
}

// Background hue drift: twilight purple, toward indigo, toward magenta, back.
// 6 minutes per cycle, easing at each stop. It used to be a CSS animation of an
// inherited custom property on .root, which restyled the whole page and
// repainted the gradient 60 times a second. The hue moves at most ~0.5deg per
// second, so two updates a second on the gradient alone look the same.
const HUE_CYCLE_MS = 360 * 1000;
const HUE_STOPS = [[0, 285], [0.33, 252], [0.66, 318], [1, 285]];
function hueAt(ms) {
  const p = (ms % HUE_CYCLE_MS) / HUE_CYCLE_MS;
  for (let i = 1; i < HUE_STOPS.length; i++) {
    const [p0, h0] = HUE_STOPS[i - 1], [p1, h1] = HUE_STOPS[i];
    if (p <= p1) return h0 + (h1 - h0) * easeInOut((p - p0) / (p1 - p0));
  }
  return HUE_STOPS[0][1];
}
function useHueDrift(ref) {
  useEffect(() => {
    const start = performance.now();
    const tick = () => {
      if (document.hidden || !ref.current) return;
      ref.current.style.setProperty("--bg-hue", `${hueAt(performance.now() - start).toFixed(2)}deg`);
    };
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [ref]);
}

// One clock for everything that moves in the background (ribbons, particles).
// The browser only has to put a new frame on screen when something changed, so
// moving it all on the same BG_FPS beat halves the frames drawn on a 60Hz
// screen (and quarters them at 120Hz). The ribbons move well under a pixel
// per frame at this rate. Stops while the tab is hidden.
const BG_FPS = 30;
const bgTicker = (() => {
  const subs = new Set();
  let raf = 0, last = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 1000 / BG_FPS - 2) return;
    last = now;
    subs.forEach((fn) => fn(now / 1000));
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (subs.size && !document.hidden) raf = requestAnimationFrame(loop);
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", sync);
  return {
    add(fn) {
      subs.add(fn);
      sync();
      return () => { subs.delete(fn); sync(); };
    },
  };
})();

// Ribbon motion, one entry per <g className="ribbon"> in document order.
// Each slides left by one wave period (so it loops seamlessly) over `dur`
// seconds, with a tiny ±2 unit vertical glide; `dir` flips the glide, `offset`
// staggers the layers. The highlight also shimmers between two opacities.
const RIBBON_MOTION = [
  { dur: 110, offset: 0,  dir: -1 },  // halo
  { dur: 92,  offset: 18, dir: 1 },   // mid a
  { dur: 84,  offset: 28, dir: -1 },  // mid b
  { dur: 72,  offset: 10, dir: 1 },   // inner a
  { dur: 66,  offset: 22, dir: -1 },  // inner b
  { dur: 70,  offset: 14, dir: 1, shimmer: { dur: 14, from: 0.45, to: 0.85 } },  // highlight
];
function useRibbonFlow(ref) {
  useEffect(() => {
    const els = ref.current ? [...ref.current.querySelectorAll(".ribbon")] : [];
    return bgTicker.add((t) => {
      els.forEach((el, i) => {
        const m = RIBBON_MOTION[i];
        if (!m) return;
        const p = ((t + m.offset) % m.dur) / m.dur;
        // Triangle wave: 0, 2, 0, -2, 0 over the loop.
        const q = p * 4;
        const glide = q < 1 ? q : q < 3 ? 2 - q : q - 4;
        el.style.transform =
          `translate3d(${(-RIBBON_PERIOD * p).toFixed(2)}px, ${(2 * m.dir * glide).toFixed(2)}px, 0)`;
        if (m.shimmer) {
          const sp = (t % m.shimmer.dur) / m.shimmer.dur;
          const k = easeInOut(sp < 0.5 ? sp * 2 : (1 - sp) * 2);
          el.style.opacity = (m.shimmer.from + (m.shimmer.to - m.shimmer.from) * k).toFixed(3);
        }
      });
    });
  }, [ref]);
}

function WaveBackground({ wave, particles }) {
  const gradRef = useRef(null);
  const stackRef = useRef(null);
  useHueDrift(gradRef);
  useRibbonFlow(stackRef);
  return (
    <div className="bg-wrap" aria-hidden="true">
      <div className="bg-grad" ref={gradRef} />
      <div className="bg-glow" />
      <svg className="wave" viewBox="0 0 1920 1080" preserveAspectRatio="none">
        <defs>
          <linearGradient id="ribbonFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0)" />
            <stop offset="10%" stopColor="rgba(220,235,255,0.45)" />
            <stop offset="35%" stopColor="rgba(235,245,255,0.95)" />
            <stop offset="65%" stopColor="rgba(220,235,255,0.85)" />
            <stop offset="90%" stopColor="rgba(200,220,255,0.30)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <filter id="blur-xl" x="-5%" y="-50%" width="110%" height="200%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <filter id="blur-md" x="-5%" y="-50%" width="110%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <filter id="blur-sm" x="-5%" y="-50%" width="110%" height="200%">
            <feGaussianBlur stdDeviation="1" />
          </filter>
        </defs>
        <g style={{ opacity: wave }} className="ribbon-stack" ref={stackRef}>
          {/* Each ribbon is a <g> moved by useRibbonFlow, with the blurred path
              inside it, so the blur is painted once and the layer just slides. */}
          {/* Wide, very soft halo layer */}
          <g className="ribbon ribbon-halo">
            <path d={RIBBON_PATHS[0]}
              stroke="url(#ribbonFade)" strokeWidth="70" fill="none"
              opacity="0.10" filter="url(#blur-xl)" />
          </g>
          {/* Mid gauze */}
          <g className="ribbon ribbon-mid-a">
            <path d={RIBBON_PATHS[1]}
              stroke="url(#ribbonFade)" strokeWidth="34" fill="none"
              opacity="0.18" filter="url(#blur-md)" />
          </g>
          <g className="ribbon ribbon-mid-b">
            <path d={RIBBON_PATHS[2]}
              stroke="url(#ribbonFade)" strokeWidth="22" fill="none"
              opacity="0.22" filter="url(#blur-md)" />
          </g>
          {/* Inner sheer ribbons */}
          <g className="ribbon ribbon-inner-a">
            <path d={RIBBON_PATHS[3]}
              stroke="url(#ribbonFade)" strokeWidth="9" fill="none"
              opacity="0.45" filter="url(#blur-sm)" />
          </g>
          <g className="ribbon ribbon-inner-b">
            <path d={RIBBON_PATHS[4]}
              stroke="url(#ribbonFade)" strokeWidth="4" fill="none"
              opacity="0.65" />
          </g>
          {/* Hairline highlight (useRibbonFlow also shimmers its opacity) */}
          <g className="ribbon ribbon-highlight">
            <path d={RIBBON_PATHS[1]}
              stroke="rgba(255,255,255,0.85)" strokeWidth="1.4" fill="none" />
          </g>
        </g>
      </svg>
      {particles && <ParticleField wave={wave} />}
    </div>
  );
}

// Particles riding along the wave path. Most cluster within a horizontal band
// around y≈55%, with a sparse upper layer for atmosphere.
function ParticleField({ wave }) {
  const particles = useMemo(() => {
    const arr = [];
    const N = 140;
    for (let i = 0; i < N; i++) {
      const inBand = i % 4 !== 0;
      const seed = i * 9301 + 49297;
      const r1 = ((seed % 233280) / 233280);
      const r2 = (((seed * 7) % 233280) / 233280);
      const r3 = (((seed * 13) % 233280) / 233280);
      const x = r1 * 110 - 5;
      const y = inBand
        ? 40 + r2 * 28 + Math.sin(r1 * Math.PI * 2) * 6
        : r2 * 100;
      const size = 1 + (i % 5) * 0.35 + (inBand ? 0.4 : 0);
      const duration = 18 + r3 * 26;
      const delay = -r1 * duration;
      const peak = (inBand ? 0.55 : 0.25) + r3 * 0.4;
      const twinkleDur = 4 + (i % 7) * 0.8;
      const twinkleDelay = -r2 * twinkleDur;
      const drift = 60 + r3 * 80;     // vertical bob amplitude px
      const variant = i % 3;
      arr.push({ x, y, size, duration, delay, peak, twinkleDur, twinkleDelay, drift, variant });
    }
    return arr;
  }, []);

  // One canvas instead of 140 animated elements. Each dot used to be its own
  // GPU layer, and the twinkle ran on the main thread for all of them.
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const small = window.matchMedia("(max-width: 768px)"); // hidden there in CSS
    const FILL = ["rgba(255,255,255,0.95)", "rgba(220,235,255,0.95)", "rgba(255,250,230,0.95)"];
    const GLOW = [[5, "rgba(255,255,255,0.8)"], [6, "rgba(200,220,255,0.9)"], [6, "rgba(255,240,210,0.85)"]];
    const PAD = 14; // room for the glow around the dot, in CSS px
    let dpr = 1, W = 0, H = 0, sprites = new Map();

    // A dot with its glow, drawn once per size and tint, then stamped.
    const sprite = (p) => {
      const key = `${p.variant}:${p.size.toFixed(2)}`;
      let c = sprites.get(key);
      if (!c) {
        const side = Math.ceil((p.size + PAD * 2) * dpr);
        c = document.createElement("canvas");
        c.width = c.height = side;
        const g = c.getContext("2d");
        g.scale(dpr, dpr);
        const mid = p.size / 2 + PAD;
        g.shadowBlur = GLOW[p.variant][0] * dpr;
        g.shadowColor = GLOW[p.variant][1];
        g.fillStyle = FILL[p.variant];
        g.beginPath();
        g.arc(mid, mid, p.size / 2, 0, Math.PI * 2);
        g.fill();
        sprites.set(key, c);
      }
      return c;
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      sprites = new Map();
    };
    const draw = (t) => {
      if (small.matches) return;
      if (!W) resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        // Twinkle: 0, up to peak at the halfway point, back to 0.
        const tw = ((t - p.twinkleDelay) % p.twinkleDur) / p.twinkleDur;
        const alpha = p.peak * easeInOut(tw < 0.5 ? tw * 2 : (1 - tw) * 2);
        if (alpha < 0.01) continue;
        // Drift: from 10vw left of its spot to 110vw right of it, linear.
        const prog = ((t - p.delay) % p.duration) / p.duration;
        const x = (p.x / 100 - 0.1 + 1.2 * prog) * W;
        const y = (p.y / 100) * H;
        if (x < -PAD || x > W + PAD) continue;
        const img = sprite(p);
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(img, Math.round((x - PAD) * dpr), Math.round((y - PAD) * dpr));
      }
    };
    const off = bgTicker.add(draw);
    window.addEventListener("resize", resize);
    return () => {
      off();
      window.removeEventListener("resize", resize);
    };
  }, [particles]);

  return <canvas ref={canvasRef} className="particles" style={{ opacity: wave }} />;
}

// ---------- CLOCK ----------
function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15 * 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

// Tiny analog clock for the status bar. Same monoline aesthetic as the rest of
// the icon set. Hands are drawn with simple trig — hour hand sweeps 1/12 of
// the way around for every hour (plus the fractional offset from minutes),
// minute hand sweeps 1/60 per minute.
function AnalogClock({ size = 16, hour, minute }) {
  const hourDeg   = ((hour % 12) + minute / 60) * 30;
  const minuteDeg = minute * 6;
  const polar = (deg, r) => {
    const rad = (deg - 90) * Math.PI / 180;
    return { x: 12 + r * Math.cos(rad), y: 12 + r * Math.sin(rad) };
  };
  const h = polar(hourDeg, 4.2);
  const m = polar(minuteDeg, 6.6);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      className="sb-clock"
    >
      <circle cx="12" cy="12" r="9.5" strokeWidth="1.2" />
      <line x1="12" y1="12" x2={h.x} y2={h.y} strokeWidth="1.6" />
      <line x1="12" y1="12" x2={m.x} y2={m.y} strokeWidth="1.1" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Bottom-left visitor counter. Pings /api/count once on mount, which
// increments the running total in Upstash Redis. Renders nothing until the
// API responds — and silently nothing if Upstash isn't configured yet.
function VisitorCount({ open }) {
  const [count, setCount] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/count", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => { if (alive && data.status === "ok" && data.count) setCount(data.count); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (count == null) return null;
  return (
    <div className={`visitor-count ${open ? "is-dim" : ""}`} aria-label={`Visitor ${count}`}>
      <span className="vc-eyebrow">visitor</span>
      <span className="vc-num">№ {count.toLocaleString()}</span>
    </div>
  );
}

// Top-right pill: analog clock + date + 24-hour time. Dims (along with the
// XMB) when a content panel is open.
function StatusBar({ open }) {
  const now = useClock();
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const date = `${now.getDate()}/${now.getMonth() + 1}`;
  return (
    <div className={`statusbar ${open ? "is-dim" : ""}`}>
      <AnalogClock hour={now.getHours()} minute={now.getMinutes()} />
      <span className="sb-datetime">{date} {time}</span>
    </div>
  );
}

// ---------- XMB NAV ----------
// Mobile shrinks columns so all categories fit on one screen — same feel as
// desktop where you can see the whole row at a glance.
function useColWidth() {
  const get = () => (typeof window !== "undefined" && window.innerWidth < 600 ? 76 : 200);
  const [w, setW] = useState(get);
  useEffect(() => {
    const onResize = () => setW(get());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return w;
}

// Inline replacement for the static "Now Playing" XMB item. Swaps the music
// icon for the live album art and the title/sub for track/artist. An eyebrow
// line above the title spells out "Currently playing on Spotify" or "Last
// played on Spotify" so visitors know what they're looking at.
function NowPlayingMenuItem({ data, active, onClick }) {
  const hasLive = data?.status === "ok" && data?.title;
  const eyebrow = !hasLive
    ? "From Spotify"
    : data.isPlaying
      ? "Currently playing on Spotify"
      : "Last played on Spotify";
  return (
    <button
      key="now-playing"
      type="button"
      className={`xmb-item np-item ${active ? "is-active" : ""}`}
      onClick={onClick}
      tabIndex={-1}
    >
      <div className="xmb-item-icon np-item-icon">
        {hasLive && data.albumArt ? (
          <img className="np-item-art" src={data.albumArt} alt="" loading="lazy" />
        ) : (
          <Icon name="note" size={36} />
        )}
        {hasLive && data.isPlaying && <span className="np-item-dot" aria-hidden="true" />}
      </div>
      <div className="xmb-item-text">
        <div className={`np-item-eyebrow ${hasLive && data.isPlaying ? "is-live" : ""}`}>{eyebrow}</div>
        <div className="xmb-item-title">{hasLive ? data.title : "Now Playing"}</div>
        <div className="xmb-item-sub">{hasLive ? data.artist : "Live from Spotify"}</div>
      </div>
    </button>
  );
}

function XMB({ catIdx, itemIdx, onSelectCat, onSelectItem, onOpen, nowPlaying }) {
  const colWidth = useColWidth();
  // 50vw (viewport center) instead of 50% (row's own center) — the row's
  // intrinsic width is N × colWidth which doesn't equal the viewport on phones,
  // so the old math pushed the active column hard to the right on small screens.
  return (
    <div className="xmb">
      <div
        className="xmb-row"
        style={{ transform: `translateX(calc(50vw - ${catIdx * colWidth + colWidth / 2}px))` }}
      >
        {CATEGORIES.map((cat, ci) => {
          const active = ci === catIdx;
          return (
            <div key={cat.id} className={`xmb-col ${active ? "is-active" : ""}`} style={{ width: colWidth }}>
              <button className="xmb-cat" onClick={() => onSelectCat(ci)}>
                <div className="xmb-icon-wrap">
                  <Icon name={cat.icon} size={64} />
                </div>
                <div className="xmb-cat-label">{cat.label}</div>
              </button>
              <div className="xmb-items">
                {cat.items.map((item, ii) => {
                  const itemActive = active && ii === itemIdx;
                  const click = () => { onSelectItem(ci, ii); onOpen(item); };

                  // The now-playing item renders live Spotify data instead of
                  // a static icon/title/sub. Same click behavior as other items.
                  if (item.id === "now-playing") {
                    return <NowPlayingMenuItem key={item.id} data={nowPlaying} active={itemActive} onClick={click} />;
                  }

                  return (
                    <button
                      key={item.id}
                      className={`xmb-item ${itemActive ? "is-active" : ""}`}
                      onClick={click}
                      tabIndex={-1}
                    >
                      <div className="xmb-item-icon">
                        {item.badge ? (
                          <span className="xmb-item-favicon" aria-hidden="true">
                            <img src={item.badge} alt="" loading="lazy" />
                          </span>
                        ) : (
                          item.icon ? <Icon name={item.icon} size={36} /> : <ItemIcon category={cat.id} size={36} />
                        )}
                      </div>
                      <div className="xmb-item-text">
                        <div className="xmb-item-title">
                          {item.title}
                          {item.href && <span className="xmb-item-ext" aria-hidden="true">↗</span>}
                        </div>
                        <div className="xmb-item-sub">{item.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- LIGHTBOX ----------
// Fullscreen image viewer with prev/next navigation. Context-based so any
// component below App can call `useLightbox().open(images, index)` to open it.
// Closes on Esc / × / click-outside. Multi-image: arrows + ‹ › buttons + swipe.
const LightboxContext = createContext(null);
function useLightbox() { return useContext(LightboxContext); }

function Lightbox({ images, index, onClose, onPrev, onNext }) {
  const current = images[index];
  const multi = images.length > 1;

  // Keyboard nav. Capture phase + stopImmediatePropagation so other window
  // listeners (e.g. ContentPanel's Esc-to-close) don't double-fire on the
  // same key.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      } else if (multi && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        (e.key === "ArrowRight" ? onNext : onPrev)();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [onClose, onPrev, onNext, multi]);

  // Touch swipe — record start pos, classify on touchend.
  // `swipedRef` flags a real swipe so the synthesized click event that fires
  // after touchend doesn't ALSO trigger the click-outside-to-close handler.
  const touchRef  = useRef({ x: 0, y: 0, t: 0 });
  const swipedRef = useRef(false);
  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
    swipedRef.current = false;
  };
  const onTouchEnd = (e) => {
    const start = touchRef.current;
    if (!start.t) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const dt = Date.now() - start.t;
    touchRef.current = { x: 0, y: 0, t: 0 };
    if (dt > 600) return;
    // Treat as horizontal swipe only if dx dominates and crosses threshold
    const absX = Math.abs(dx), absY = Math.abs(dy);
    if (multi && absX > 40 && absX > absY) {
      swipedRef.current = true;       // flag for the click handler
      (dx < 0 ? onNext : onPrev)();
    }
  };

  const onBackdropClick = (e) => {
    // Don't close if this click is the tail of a swipe gesture
    if (swipedRef.current) { swipedRef.current = false; return; }
    if (e.target === e.currentTarget) onClose();
  };

  // Stop any taps on buttons from bubbling — keeps the swipe / outside-click
  // detection on the backdrop honest.
  const stop = (e) => e.stopPropagation();

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      onClick={onBackdropClick}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <button className="lb-close" type="button" onClick={(e) => { stop(e); onClose(); }} aria-label="Close">×</button>
      {multi && (
        <>
          <button className="lb-prev" type="button" onClick={(e) => { stop(e); onPrev(); }} aria-label="Previous">‹</button>
          <button className="lb-next" type="button" onClick={(e) => { stop(e); onNext(); }} aria-label="Next">›</button>
          <div className="lb-count">{index + 1} / {images.length}</div>
        </>
      )}
      <OptimizedImage
        className="lb-img"
        key={current.src}
        src={current.src}
        alt={current.alt || ""}
        onClick={stop}
        widths={[800, 1080, 1200, 1600, 1920]}
        sizes="(max-width: 600px) 94vw, 88vw"
        quality={82}
      />
    </div>
  );
}

// Vercel's image-optimization endpoint: emits AVIF/WebP from the original
// asset, sized to whatever the device actually needs. Wraps a plain <img> with
// a generated srcset; the browser picks the size from `sizes` + DPR.
//
// Skipped during `vite dev` since the /_vercel/image endpoint only exists on
// Vercel's edge — locally we just serve the original.
const VERCEL_OPTIMIZE = !import.meta.env.DEV;
const DEFAULT_SIZES = "100vw";

function OptimizedImage({
  src,
  alt,
  widths = [400, 800, 1200, 1600],
  sizes = DEFAULT_SIZES,
  quality = 75,
  ...rest
}) {
  if (!VERCEL_OPTIMIZE) {
    return <img src={src} alt={alt} loading="lazy" {...rest} />;
  }
  const optUrl = (w) =>
    `/_vercel/image?url=${encodeURIComponent(src)}&w=${w}&q=${quality}`;
  const srcSet = widths.map((w) => `${optUrl(w)} ${w}w`).join(", ");
  return (
    <img
      src={optUrl(widths[widths.length - 1])}  // fallback to largest if srcset isn't supported
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading="lazy"
      {...rest}
    />
  );
}

// Click handler that opens the lightbox at a given index. Cmd/Ctrl/Shift +
// click still opens the image in a new tab (standard a11y/browser behavior).
function useImageClick() {
  const lb = useLightbox();
  return useCallback((images, index) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    lb?.open(images, index);
  }, [lb]);
}

// Single hero image — opens a 1-item lightbox (no prev/next).
function WorkShotHero({ src, alt }) {
  const onImg = useImageClick();
  const images = useMemo(() => [{ src, alt }], [src, alt]);
  return (
    <a className="work-shot" href={src} onClick={onImg(images, 0)}>
      <OptimizedImage
        src={src}
        alt={alt}
        widths={[384, 640, 800, 1080, 1200]}
        sizes="(max-width: 600px) 92vw, 640px"
      />
    </a>
  );
}

// Film roll gallery — generates the image list from the item's slug + count,
// then renders a clickable grid that opens the lightbox at the right index.
function FilmRoll({ item }) {
  const slug = item?.slug;
  const count = item?.count || 0;
  const meta = item?.meta || {};
  const images = useMemo(() => {
    return Array.from({ length: count }).map((_, i) => ({
      src: `/img/${slug}/${String(i + 1).padStart(2, "0")}.jpg`,
      alt: `${item?.title || "scan"} – scan ${i + 1}`,
    }));
  }, [slug, count, item?.title]);
  const onImg = useImageClick();

  if (count === 0) {
    return (
      <article>
        <p className="lead">No scans uploaded yet.</p>
        <div className="photo-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Placeholder key={i} label={`scan ${String(i + 1).padStart(2, "0")}`} height={150} />
          ))}
        </div>
        <p className="caption small">
          Drop scans in <code>/img/{slug}/</code> as <code>01.jpg</code>, <code>02.jpg</code>, … then bump <code>count</code> in the data and redeploy.
        </p>
      </article>
    );
  }

  return (
    <article>
      <div className="photo-grid">
        {images.map((img, i) => (
          <a key={img.src} href={img.src} onClick={onImg(images, i)} className="film-scan-link">
            <OptimizedImage
              src={img.src}
              alt={img.alt}
              className="film-scan"
              widths={[256, 384, 640]}
              sizes="(max-width: 600px) 45vw, (max-width: 880px) 30vw, 200px"
            />
          </a>
        ))}
      </div>
      <p className="caption">{meta.camera} · {meta.stock} · {meta.date}</p>
    </article>
  );
}

// 3-up row of mobile screenshots — clicking any opens the lightbox at that
// index so visitors can arrow through them.
function WorkShots3Up({ images }) {
  const onImg = useImageClick();
  return (
    <div className="work-shots work-shots-3up">
      {images.map((img, i) => (
        <a key={img.src} href={img.src} onClick={onImg(images, i)}>
          <OptimizedImage
            src={img.src}
            alt={img.alt}
            widths={[256, 384, 640, 800]}
            sizes="(max-width: 600px) 30vw, 200px"
          />
        </a>
      ))}
    </div>
  );
}

// ---------- CONTENT PANELS ----------
function Placeholder({ label, height = 220 }) {
  return (
    <div className="placeholder" style={{ height }}>
      <div className="placeholder-stripes" />
      <div className="placeholder-label">{label}</div>
    </div>
  );
}

// Lazy-loaded video embed. Until the user actually clicks play, we just show
// the YouTube thumbnail with a play overlay — no iframe, no ~200KB player
// shell, no analytics requests. Click swaps in the iframe with autoplay=1.
function VideoEmbed({ youtube, vimeo, label }) {
  const [loaded, setLoaded] = useState(false);
  if (!youtube && !vimeo) {
    return <Placeholder label={label || "video — paste a YouTube/Vimeo ID into the data"} height={380} />;
  }
  if (loaded) {
    const src = youtube
      ? `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1`
      : `https://player.vimeo.com/video/${vimeo}?autoplay=1`;
    return (
      <div className="video-frame">
        <iframe
          src={src}
          title={label || "video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  const thumb = youtube ? `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` : null;
  return (
    <button
      type="button"
      className="video-frame video-poster"
      aria-label={`Play ${label || 'video'}`}
      onClick={() => setLoaded(true)}
    >
      {thumb && <img src={thumb} alt="" loading="lazy" />}
      <span className="video-play" aria-hidden="true">▶</span>
    </button>
  );
}

// Tiny shared hook used by both the chip and the panel. Polls /api/now-playing
// every 30s. The endpoint is edge-cached for 15s so concurrent pollers don't
// hammer Spotify — they share the cached response.
function useNowPlaying() {
  const [data, setData] = useState({ status: "loading" });
  useEffect(() => {
    let alive = true;
    const fetchOnce = async () => {
      try {
        const r = await fetch("/api/now-playing", { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json();
        if (alive) setData(json);
      } catch (e) {
        if (alive) setData({ status: "error", error: String(e?.message || e) });
      }
    };
    fetchOnce();
    const t = setInterval(fetchOnce, 30 * 1000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return data;
}

// Generic hook for any Spotify endpoint that returns { status, tracks }.
function useTrackList(endpoint, interval = 5 * 60 * 1000) {
  const [data, setData] = useState({ status: "loading" });
  useEffect(() => {
    let alive = true;
    const fetchOnce = async () => {
      try {
        const r = await fetch(endpoint, { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json();
        if (alive) setData(json);
      } catch (e) {
        if (alive) setData({ status: "error", error: String(e?.message || e) });
      }
    };
    fetchOnce();
    const t = setInterval(fetchOnce, interval);
    return () => { alive = false; clearInterval(t); };
  }, [endpoint, interval]);
  return data;
}

// Shared renderer for any "list of tracks" panel — keeps On Rotation and
// Recently Played visually identical, just fed by different endpoints.
function TrackList({ data, emptyText }) {
  if (data.status === "loading") return <article><p className="lead">Checking the turntable…</p></article>;
  if (data.status === "needs-scope") {
    return (
      <article>
        <p className="lead">Needs a re-auth.</p>
        <p>Run <code>node scripts/spotify-auth.js</code> again with the new <code>user-top-read</code> scope, then update <code>SPOTIFY_REFRESH_TOKEN</code> in Vercel.</p>
      </article>
    );
  }
  if (data.status === "unconfigured") {
    return <article><p className="lead">Spotify isn't connected yet.</p></article>;
  }
  if (data.status !== "ok" || !data.tracks?.length) {
    return <article><p className="lead">{emptyText || "Nothing here yet."}</p></article>;
  }
  return (
    <article>
      <ol className="sp-list">
        {data.tracks.map((t, i) => (
          <li key={`${t.url || t.title}-${i}`}>
            <span className="sp-num">{String(i + 1).padStart(2, "0")}</span>
            {t.albumArt && (
              <a href={t.url} target="_blank" rel="noreferrer" className="sp-art-link" aria-label={t.title}>
                <img className="sp-art" src={t.albumArt} alt="" loading="lazy" />
              </a>
            )}
            <div className="sp-text">
              <a href={t.url} target="_blank" rel="noreferrer" className="sp-title">{t.title}</a>
              <div className="sp-meta">{t.artist}{t.album ? ` · ${t.album}` : ""}</div>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

function OnRotation() {
  const data = useTrackList("/api/top-tracks");
  return <TrackList data={data} emptyText="Not enough listening data yet." />;
}

function RecentlyPlayed() {
  const data = useTrackList("/api/recently-played", 60 * 1000);
  return <TrackList data={data} emptyText="No recent activity." />;
}

// Live Spotify "Now Playing" widget — full panel view. Uses the same hook as
// the inline XMB item; the API's edge cache keeps both pollers cheap.
function NowPlaying() {
  const data = useNowPlaying();

  if (data.status === "loading") {
    return <article><p className="lead">Checking the turntable…</p></article>;
  }
  if (data.status === "unconfigured") {
    return (
      <article>
        <p className="lead">Spotify isn't connected yet.</p>
        <p>Run <code>node scripts/spotify-auth.js</code> from the repo, then set <code>SPOTIFY_CLIENT_ID</code>, <code>SPOTIFY_CLIENT_SECRET</code>, and <code>SPOTIFY_REFRESH_TOKEN</code> in Vercel env vars and redeploy.</p>
      </article>
    );
  }
  if (data.status === "error" || !data.title) {
    return <article><p className="lead">Quiet right now.</p></article>;
  }
  return (
    <article className="np">
      <div className="np-eyebrow">{data.isPlaying ? "Now playing" : "Last played"}</div>
      <div className="np-row">
        {data.albumArt && (
          <a href={data.url} target="_blank" rel="noreferrer" className="np-art-link" aria-label={`Open ${data.title} in Spotify`}>
            <img className="np-art" src={data.albumArt} alt="" loading="lazy" />
          </a>
        )}
        <div className="np-text">
          <a href={data.url} target="_blank" rel="noreferrer" className="np-title">{data.title}</a>
          <div className="np-artist">{data.artist}</div>
          {data.album && <div className="np-album">{data.album}</div>}
        </div>
      </div>
    </article>
  );
}

// Google My Maps embed. To create one:
//   1. Go to mymaps.google.com → Create a new map.
//   2. Drop pins for each spot. Click a pin to add notes + photos.
//   3. Share → "Public on the web" → Embed on my site → copy the iframe src.
//   4. Paste that URL into the item's `mapSrc` field.
function MapEmbed({ src, label }) {
  if (!src) {
    return (
      <div className="map-empty">
        <Placeholder label={label || "map — paste a Google My Maps embed URL into the data"} height={360} />
        <p className="caption small">Make a map at <em>mymaps.google.com</em>, then Share → Embed on my site → paste the <code>src</code> URL into the <code>mapSrc</code> field for this spot.</p>
      </div>
    );
  }
  return (
    <div className="map-frame">
      <iframe src={src} title={label || "spots map"} loading="lazy" />
    </div>
  );
}

function ContentBody({ kind, item }) {
  switch (kind) {
    case "about":
      return (
        <article>
          <p className="lead">Didrik, 23 — bergen / berlin based.</p>
          <p>A personal archive. Current, past, and future interests, updated whenever.</p>
        </article>
      );
    case "now":
      return (
        <article>
          <p className="lead">Interning in Bergen &amp; Gothenburg.</p>
          <h2>Goal for the summer</h2>
          <ul>
            <li>Swim in the ocean as much as possible.</li>
            <li>Grill as much as possible.</li>
            <li>Meet up with the homies as much as possible.</li>
          </ul>
        </article>
      );

    // ---------- SKATE EDITS ----------
    // One panel for any skate-edit item. Pulls video ID + credits from `item`.
    case "skate-edit": {
      const c = item?.credits || {};
      return (
        <article>
          <VideoEmbed youtube={item?.youtube} label={item?.title} />
          <dl className="contact-list">
            {c.film       && (<><dt>Film by</dt><dd>{c.film}</dd></>)}
            {c.cast       && (<><dt>Featuring</dt><dd>{c.cast.join(", ")}</dd></>)}
            {c.additional && (<><dt>Additional</dt><dd>{c.additional.join(", ")}</dd></>)}
            {c.music      && (<><dt>Music</dt><dd>{c.music}</dd></>)}
            {c.location   && (<><dt>Location</dt><dd>{c.location}</dd></>)}
          </dl>
          <p>
            Released by <a href="https://www.viewslimited.com" target="_blank" rel="noreferrer">Views Limited</a>.
            {item?.youtube && <> Also on <a href={`https://www.youtube.com/watch?v=${item.youtube}`} target="_blank" rel="noreferrer">YouTube ↗</a>.</>}
          </p>
        </article>
      );
    }

    // ---------- FILM ROLLS ----------
    case "film-roll":
      return <FilmRoll item={item} />;

    // ---------- SOUNDS ----------
    case "now-playing":     return <NowPlaying />;
    case "on-rotation":     return <OnRotation />;
    case "recently-played": return <RecentlyPlayed />;

    // ---------- WORK ----------
    case "work-stue":
      return (
        <article>
          <WorkShots3Up images={[
            { src: "/img/work-stue/01.jpg", alt: "stue — landing" },
            { src: "/img/work-stue/02.jpg", alt: "stue — dashboard" },
            { src: "/img/work-stue/03.jpg", alt: "stue — budget" },
          ]} />
          <p className="lead">A shared home for your flat.</p>
          <p>Shopping, cleaning, and money — together, quietly. An app for the day-to-day in a shared flat.</p>
          <dl className="contact-list">
            <dt>Role</dt><dd>Design + development</dd>
            <dt>Status</dt><dd>v1 · live</dd>
            <dt>Live</dt><dd><a href="https://stue.space" target="_blank" rel="noreferrer">stue.space ↗</a></dd>
          </dl>
        </article>
      );
    case "work-bullneck":
      return (
        <article>
          <WorkShotHero src="/img/work-bullneck/01.jpg" alt="Bullneck Ballerina — site hero" />
          <p className="lead">Bullneck Ballerina — Berlin post-punk.</p>
          <p>Designed and developed the band's site.</p>
          <dl className="contact-list">
            <dt>Role</dt><dd>Design + development</dd>
            <dt>Live</dt><dd><a href="https://bullneckballerina.com" target="_blank" rel="noreferrer">bullneckballerina.com ↗</a></dd>
          </dl>
        </article>
      );
    case "work-t3shop":
      return (
        <article>
          <WorkShotHero src="/img/work-t3shop/01.jpg" alt="t3shop.no — product grid" />
          <p className="lead">t3shop.no</p>
          <p>Designed and developed a custom Shopify Liquid theme.</p>
          <dl className="contact-list">
            <dt>Role</dt><dd>Design + development</dd>
            <dt>Stack</dt><dd>Shopify Liquid</dd>
            <dt>Live</dt><dd><a href="https://t3shop.no" target="_blank" rel="noreferrer">t3shop.no ↗</a></dd>
          </dl>
        </article>
      );

    case "work-amalie":
      return (
        <article>
          <WorkShotHero src="/img/work-amalie/01.jpg" alt="Amalie Østensjø-Kristensen, home screen" />
          <p className="lead">Portfolio for a writer and director.</p>
          <p>One screen, no scrolling. Amalie edits the text, films and pictures herself.</p>
          <dl className="contact-list">
            <dt>Role</dt><dd>Design + development</dd>
            <dt>Stack</dt><dd>Next.js · Sanity</dd>
            <dt>Live</dt><dd><a href="https://amalie-ostensjo-kristensen.vercel.app" target="_blank" rel="noreferrer">amalie-ostensjo-kristensen.vercel.app ↗</a></dd>
          </dl>
        </article>
      );
    case "work-claudia":
      return (
        <article>
          <WorkShotHero src="/img/work-claudia/01.jpg" alt="Claudia Galbraith, projects page" />
          <p className="lead">Films and photographs, placed by hand.</p>
          <p>A portfolio Claudia updates herself. Changes show up on the live site within a second.</p>
          <dl className="contact-list">
            <dt>Role</dt><dd>Design + development</dd>
            <dt>Stack</dt><dd>HTML · Sanity</dd>
            <dt>Live</dt><dd><a href="https://claudia-portfolio-ten.vercel.app" target="_blank" rel="noreferrer">claudia-portfolio-ten.vercel.app ↗</a></dd>
          </dl>
        </article>
      );
    default:
      return <article><p>Coming soon.</p></article>;
  }
}

// Card tilt — max rotation in degrees. Keep low; this should read as "the
// card is sitting on a surface" not "the card is on a swivel".
const TILT_MAX = 1.6;

function ContentPanel({ open, item, onClose }) {
  const innerRef = useRef(null);
  const lb = useLightbox();
  // Only run the parallax on devices with a real cursor. Touch devices fire
  // mousemove on tap in some browsers and the tilt looks jarring there.
  const canTilt = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
    []
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (lb?.state) return;  // Lightbox owns input while it's open
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, lb?.state]);

  // Reset tilt whenever the card content changes (key change re-mounts the
  // node and the cpRise animation runs fresh).
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
  }, [item?.id]);

  const onPointerMove = (e) => {
    if (!canTilt) return;
    const el = innerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    // Normalize cursor pos to -1..1 relative to card center, clamped so cursor
    // outside the card doesn't overshoot.
    const nx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
    const ny = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
    const cx = Math.max(-1, Math.min(1, nx));
    const cy = Math.max(-1, Math.min(1, ny));
    // rotateX is inverted: cursor above center → top of card tilts back.
    el.style.setProperty("--tx", `${(-cy * TILT_MAX).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${( cx * TILT_MAX).toFixed(2)}deg`);
  };

  const onPointerLeave = () => {
    if (!canTilt) return;
    const el = innerRef.current;
    if (!el) return;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
  };

  return (
    <div className={`content-panel ${open ? "is-open" : ""}`}
         onMouseMove={onPointerMove}
         onMouseLeave={onPointerLeave}>
      <div ref={innerRef} className="cp-inner" key={item?.id || "empty"}>
        {item && (
          <>
            <header className="cp-head">
              <div className="cp-eyebrow">{CATEGORIES.find(c => c.items.some(i => i.id === item.id))?.label}</div>
              <h1 className="cp-title">{item.title}</h1>
              <div className="cp-sub">{item.subtitle}</div>
            </header>
            <div className="cp-body">
              <ContentBody kind={item.body} item={item} />
            </div>
            <footer className="cp-foot">
              <button className="cp-back" onClick={onClose}>
                <span className="cp-back-glyph">◁</span>
                <span>Back</span>
              </button>
              <div className="cp-hint">esc · ⌫</div>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- HINTS ----------
function Hints({ open }) {
  if (open) return null;
  return (
    <div className="hints">
      <div className="hint"><kbd>◁</kbd><kbd>▷</kbd><span>category</span></div>
      <div className="hint"><kbd>△</kbd><kbd>▽</kbd><span>item</span></div>
      <div className="hint"><kbd>⏎</kbd><span>open</span></div>
    </div>
  );
}

// One-shot pill that appears on touch devices after the splash, then auto-
// dismisses. We persist the dismissal in localStorage so returning visitors
// don't see it again. Coarse-pointer media query keeps it off mouse setups
// even if you're using a small viewport (devtools, etc.).
function TouchHint() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let showT, hideT;
    try {
      if (localStorage.getItem('th-seen')) return undefined;
      if (!matchMedia('(hover: none) and (pointer: coarse)').matches) return undefined;
    } catch (_) { return undefined; }
    // Wait for the boot animation to finish before piling on UI.
    showT = setTimeout(() => setVisible(true), 3400);
    hideT = setTimeout(() => {
      setVisible(false);
      try { localStorage.setItem('th-seen', '1'); } catch (_) {}
    }, 3400 + 4500);
    return () => { clearTimeout(showT); clearTimeout(hideT); };
  }, []);
  if (!visible) return null;
  return (
    <div className="touch-hint" aria-hidden="true">
      <span className="th-arrows">◁ ▷ △ ▽</span>
      <span>swipe to navigate</span>
    </div>
  );
}

// ---------- APP ----------
// Display constants — used to be tweakable via the Tweaks panel; now baked in
// since the panel only ever activated inside the dev host, not the live site.
// Background hue lives in --bg-hue on .bg-grad, moved by useHueDrift.
const WAVE_OPACITY = 0.95;
const PARTICLES_ON = true;

// Minimum touch distance to count as a swipe (px). Below this we treat the
// gesture as a tap and let the button's onClick fire normally.
const SWIPE_THRESHOLD = 40;
const SWIPE_MAX_DURATION = 700; // ms — anything slower than this is a drag, ignore

// Boot sequence:
//   black → bg (waves visible) → menu
// The title fade-in/hold/fade-out is owned by a CSS keyframe animation on
// .splash-title so it runs once from mount and can't double-fire from React.
const BOOT_TIMINGS = {
  bgReveal: 200,   // black overlay starts fading
  menuIn:   3000,  // title animation finished, reveal page
};

// The splash plays once per browser session. A reload, or coming back to the
// tab's history, goes straight to the menu.
const BOOT_SEEN_KEY = "didrik:boot-seen";
function bootSeen() {
  try { return sessionStorage.getItem(BOOT_SEEN_KEY) === "1"; } catch { return false; }
}

function useBootPhase() {
  const [phase, setPhase] = useState(() => (bootSeen() ? "menu" : "black"));
  const timersRef = useRef([]);
  useEffect(() => {
    if (phase !== "menu") return;
    try { sessionStorage.setItem(BOOT_SEEN_KEY, "1"); } catch {}
  }, [phase]);
  useEffect(() => {
    if (bootSeen()) return;
    timersRef.current = [
      setTimeout(() => setPhase("bg"),   BOOT_TIMINGS.bgReveal),
      setTimeout(() => setPhase("menu"), BOOT_TIMINGS.menuIn),
    ];
    return () => timersRef.current.forEach(clearTimeout);
  }, []);
  // Skip — clears pending timers and snaps straight to the menu.
  const skip = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    setPhase("menu");
  }, []);
  return [phase, skip];
}

function Splash({ phase }) {
  if (phase === "menu") return null;
  return (
    <div className={`splash splash-${phase}`} aria-hidden="true">
      <div className="splash-black" />
      <div className="splash-title">
        <span className="splash-title-name">Didrik</span>
        <span className="splash-title-thin">Archive</span>
        <div className="splash-title-rule" />
      </div>
    </div>
  );
}

function App() {
  const [phase, skipBoot] = useBootPhase();
  const menuReady = phase === "menu";

  // Share-link entry point: when arriving via /p/<slug>, the prebuilt HTML
  // stub injects window.__initial = "<itemId>" before the bundle loads.
  // We resolve it to {catIdx, itemIdx} so the SPA boots into that item.
  const initial = useMemo(() => {
    if (typeof window === "undefined" || !window.__initial) return null;
    const target = window.__initial;
    for (let ci = 0; ci < CATEGORIES.length; ci++) {
      const ii = CATEGORIES[ci].items.findIndex((i) => i.id === target);
      if (ii >= 0) return { ci, ii };
    }
    return null;
  }, []);

  const [catIdx, setCatIdx] = useState(initial?.ci ?? 0);
  const [itemIdx, setItemIdx] = useState(initial?.ii ?? 0);
  const [open, setOpen] = useState(false);

  // Skip the splash and open the panel automatically when we landed on a share page.
  useEffect(() => {
    if (initial && menuReady) setOpen(true);
  }, [initial, menuReady]);
  useEffect(() => {
    if (initial && !menuReady) skipBoot();
  }, [initial, menuReady, skipBoot]);

  // Lightbox state (fullscreen image viewer). `null` = closed.
  const [lightbox, setLightbox] = useState(null);
  const openLightbox  = useCallback((images, index = 0) => setLightbox({ images, index }), []);
  const closeLightbox = useCallback(() => setLightbox(null), []);
  const nextLightbox  = useCallback(() => setLightbox(s => s ? { ...s, index: (s.index + 1) % s.images.length } : null), []);
  const prevLightbox  = useCallback(() => setLightbox(s => s ? { ...s, index: (s.index - 1 + s.images.length) % s.images.length } : null), []);
  const lightboxApi   = useMemo(() => ({ state: lightbox, open: openLightbox, close: closeLightbox }), [lightbox, openLightbox, closeLightbox]);

  // Any input during the boot animation skips straight to the menu.
  // Once menu is up, the listener detaches so it doesn't interfere with nav.
  useEffect(() => {
    if (menuReady) return;
    const onAny = () => skipBoot();
    window.addEventListener("keydown", onAny, { once: true });
    window.addEventListener("pointerdown", onAny, { once: true });
    return () => {
      window.removeEventListener("keydown", onAny);
      window.removeEventListener("pointerdown", onAny);
    };
  }, [menuReady, skipBoot]);

  const currentCat = CATEGORIES[catIdx];
  const currentItem = currentCat.items[Math.min(itemIdx, currentCat.items.length - 1)];

  // Shared Spotify state — both the XMB row (live item icon/title/sub) and
  // the content panel use this. One polling timer, one source of truth.
  const nowPlaying = useNowPlaying();

  // Items with `href` open externally; everything else opens the content panel.
  // The optional `itm` arg lets click handlers pass the freshly-clicked item
  // directly, avoiding a stale-closure race with the `currentItem` state.
  // Special case: now-playing opens the Spotify URL when we have one.
  const openItem = useCallback((itm) => {
    const target = itm || currentItem;
    if (target?.id === "now-playing" && nowPlaying?.status === "ok" && nowPlaying.url) {
      window.open(nowPlaying.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (target?.mailto) {
      // Contact: no panel, straight to the visitor's mail app. The address is
      // put together here so it is not sitting in the markup for scrapers.
      const addr = ["didrik2003", "live.no"].join("@");
      window.location.href = `mailto:${addr}?subject=${encodeURIComponent("Hi from didrik.xyz")}`;
      return;
    }
    if (target?.href) {
      window.open(target.href, "_blank", "noopener,noreferrer");
      return;
    }
    setOpen(true);
  }, [currentItem, nowPlaying]);


  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (open || !menuReady) return;
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCatIdx(i => Math.max(0, i - 1));
        setItemIdx(0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCatIdx(i => Math.min(CATEGORIES.length - 1, i + 1));
        setItemIdx(0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setItemIdx(i => Math.max(0, i - 1));
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setItemIdx(i => Math.min(CATEGORIES[catIdx].items.length - 1, i + 1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openItem();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [catIdx, open, menuReady, openItem]);

  // ---------- TOUCH / SWIPE NAV ----------
  // Horizontal swipe → switch category. Vertical swipe → switch item.
  // A tap (movement under SWIPE_THRESHOLD) falls through to the underlying
  // button's onClick, so the existing tap-to-select / tap-again-to-open works.
  const touchRef = useRef({ x: 0, y: 0, t: 0 });
  const onTouchStart = (e) => {
    if (!menuReady || open) return;
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const onTouchEnd = (e) => {
    if (!menuReady || open) return;
    const start = touchRef.current;
    if (!start.t) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const dt = Date.now() - start.t;
    touchRef.current = { x: 0, y: 0, t: 0 };
    if (dt > SWIPE_MAX_DURATION) return;
    const absX = Math.abs(dx), absY = Math.abs(dy);
    if (absX < SWIPE_THRESHOLD && absY < SWIPE_THRESHOLD) return; // tap
    if (absX > absY) {
      // Horizontal: swipe left → next category, swipe right → previous.
      if (dx < 0) setCatIdx(i => Math.min(CATEGORIES.length - 1, i + 1));
      else        setCatIdx(i => Math.max(0, i - 1));
      setItemIdx(0);
    } else {
      // Vertical: swipe up → next item, swipe down → previous.
      if (dy < 0) setItemIdx(i => Math.min(CATEGORIES[catIdx].items.length - 1, i + 1));
      else        setItemIdx(i => Math.max(0, i - 1));
    }
  };

  return (
    <LightboxContext.Provider value={lightboxApi}>
      <div className={`root boot-${phase} ${menuReady ? "is-booted" : ""}`}>
        <WaveBackground wave={WAVE_OPACITY} particles={PARTICLES_ON} />
        <Splash phase={phase} />

        <div className={`xmb-stage ${open ? "is-dim" : ""}`}
             onTouchStart={onTouchStart}
             onTouchEnd={onTouchEnd}>
          <XMB
            catIdx={catIdx}
            itemIdx={itemIdx}
            onSelectCat={(ci) => { setCatIdx(ci); setItemIdx(0); }}
            onSelectItem={(ci, ii) => { setCatIdx(ci); setItemIdx(ii); }}
            onOpen={openItem}
            nowPlaying={nowPlaying}
          />
        </div>

        <StatusBar open={open} />
        <VisitorCount open={open} />
        <Hints open={open} />
        <TouchHint />

        <ContentPanel open={open} item={currentItem} onClose={() => setOpen(false)} />

        {lightbox && (
          <Lightbox
            images={lightbox.images}
            index={lightbox.index}
            onClose={closeLightbox}
            onPrev={prevLightbox}
            onNext={nextLightbox}
          />
        )}
      </div>
    </LightboxContext.Provider>
  );
}

export default App;
