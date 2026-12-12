import React from "react";
import { Easing, Img, interpolate, staticFile } from "remotion";
import { FONT, HERO_FRAMES, RED, WHITE } from "./config";

export const E = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  inOut: Easing.bezier(0.87, 0, 0.13, 1),
  back: Easing.bezier(0.34, 1.56, 0.64, 1),
};

/** Clamped interpolate. */
export const ci = (frame: number, input: number[], output: number[], easing?: (n: number) => number) =>
  interpolate(frame, input, output, { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

/** Deterministic pseudo-random in [0, 1). */
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Motion blur stand-in: blur proportional to how far a value moved this frame. */
export const mblur = (fn: (f: number) => number, frame: number, k = 0.35, max = 40) =>
  `blur(${Math.min(max, Math.abs(fn(frame) - fn(frame - 1)) * k).toFixed(2)}px)`;

let ctx: CanvasRenderingContext2D | null = null;
const widths = new Map<string, number>();
/** Font size at which `text` is `width` px wide, capped at `max`. Needs the font loaded (see FontGate). */
export const fit = (text: string, width: number, max = 9999, letterSpacing = 0) => {
  let w = widths.get(text);
  if (w === undefined) {
    ctx ??= document.createElement("canvas").getContext("2d")!;
    ctx.font = `700 100px "${FONT}"`;
    w = ctx.measureText(text).width;
    widths.set(text, w);
  }
  return Math.min(max, (100 * width) / (w + letterSpacing * text.length * 100));
};

export const heroSrc = (seconds: number) => {
  const i = ((Math.floor(seconds * 15) % HERO_FRAMES) + HERO_FRAMES) % HERO_FRAMES;
  return staticFile(`hero/f_${String(i + 1).padStart(4, "0")}.jpg`);
};

export const HeroFrame: React.FC<{ t: number; style?: React.CSSProperties }> = ({ t, style }) => (
  <Img src={heroSrc(t)} style={{ width: "100%", height: "100%", objectFit: "cover", ...style }} />
);

// ---- Wordmark --------------------------------------------------------------

export const LETTERS = [
  { id: "N", x: 144, w: 543, d: "M144 372 312 183 434 183 528 285 599 185 687 185 552 372 482 372 361 239 248 372Z" },
  { id: "E", x: 579, w: 471, d: "M579 372 714 185 1046 185 1050 190 1011 222Q1007 226 997 226H773L753 253H987L919 295H720L699 324H951L894 372Z" },
  { id: "X", x: 917, w: 565, d: "M917 372 1145 269 1067 185 1175 185 1225 234 1340 180 1482 180 1264 276 1362 373 1235 373 1182 312 1044 372Z" },
  { id: "G", x: 1361, w: 519, d: "M1878 177 1799 227H1557Q1538 227 1530 237L1479 314Q1472 325 1486 325H1669L1692 296 1566 294 1590 261Q1594 255 1603 255H1827L1764 343Q1742 372 1699 374H1423C1383 374 1350 350 1367 322L1440 227Q1481 177 1553 177Z" },
];
export const MARK = { x: 142, y: 175, w: 1738, h: 201 };

/** SVG paint servers for the four letter materials. Ids: m-N, m-E, m-X, m-G plus overlays o-N, o-E. */
export const MaterialDefs: React.FC = () => (
  <defs>
    <linearGradient id="m-N" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fafafa" />
      <stop offset="0.38" stopColor="#8f9498" />
      <stop offset="0.5" stopColor="#eef0f1" />
      <stop offset="0.62" stopColor="#6c7175" />
      <stop offset="1" stopColor="#d4d7d9" />
    </linearGradient>
    <pattern id="o-N" width="3" height="40" patternUnits="userSpaceOnUse">
      <rect width="1" height="40" fill="#000" opacity="0.14" />
    </pattern>
    <pattern id="m-E" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="12" height="12" fill="#111214" />
      <rect width="6" height="6" fill="#4a4e55" />
      <rect x="6" y="6" width="6" height="6" fill="#2e3136" />
      <rect width="6" height="2" fill="#8d9299" />
      <rect x="6" y="6" width="6" height="2" fill="#6a6f76" />
    </pattern>
    <linearGradient id="o-E" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0.25" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.45" />
      <stop offset="0.75" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="m-X" x1="0" y1="0" x2="1" y2="0.35">
      <stop offset="0" stopColor="#b9bec6" />
      <stop offset="0.18" stopColor="#e9ecef" />
      <stop offset="0.36" stopColor="#4f7fe0" />
      <stop offset="0.52" stopColor="#8a4fd0" />
      <stop offset="0.68" stopColor="#e07a3c" />
      <stop offset="0.84" stopColor="#f0dc9c" />
      <stop offset="1" stopColor="#aab0b8" />
    </linearGradient>
    <linearGradient id="m-G" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ff8a7a" />
      <stop offset="0.3" stopColor={RED} />
      <stop offset="0.52" stopColor="#ff4a3d" />
      <stop offset="0.56" stopColor="#c00006" />
      <stop offset="1" stopColor={RED} />
    </linearGradient>
  </defs>
);

/** One wordmark letter. `material` 0 = flat brand colour, 1 = its material. */
export const Letter: React.FC<{ i: number; material?: number }> = ({ i, material = 0 }) => {
  const l = LETTERS[i];
  return (
    <g>
      <path d={l.d} fill={l.id === "G" ? RED : WHITE} />
      {material > 0 ? (
        <g opacity={material}>
          <path d={l.d} fill={`url(#m-${l.id})`} />
          {l.id === "N" || l.id === "E" ? <path d={l.d} fill={`url(#o-${l.id})`} /> : null}
        </g>
      ) : null}
    </g>
  );
};

export const Wordmark: React.FC<{ width: number; style?: React.CSSProperties }> = ({ width, style }) => (
  <svg width={width} height={(width * MARK.h) / MARK.w} viewBox={`${MARK.x} ${MARK.y} ${MARK.w} ${MARK.h}`} style={style}>
    {LETTERS.map((_, i) => (
      <Letter key={i} i={i} />
    ))}
  </svg>
);

export const GMark: React.FC<{ width: number; style?: React.CSSProperties }> = ({ width, style }) => (
  <svg width={width} height={(width * 201) / 519} viewBox="1361 175 519 201" style={style}>
    <path d={LETTERS[3].d} fill={RED} />
  </svg>
);

// ---- Line icons (100×100) --------------------------------------------------

const S = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** The intake's round mouth, in icon units. The camera dives through it. */
export const INTAKE_MOUTH = { cx: 72, cy: 50, r: 17 };

export const ICONS: React.FC[] = [
  // Downpipe: bent tube with a flange and a flex section.
  () => (
    <g {...S}>
      <path d="M22 14v20c0 22 14 30 34 34l24 5" />
      <path d="M38 14v18c0 14 8 20 22 23l24 5" />
      <path d="M14 14h32M80 62l8 22" />
      <path d="M27 40l13-5M31 50l12-8M39 58l9-10" />
    </g>
  ),
  // Intake: cone filter, pipe, round mouth.
  () => (
    <g {...S}>
      <path d="M10 36l28 6v16l-28 6z" />
      <path d="M17 38v24M24 39v22M31 41v18" />
      <path d="M38 44h18M38 56h18" />
      <circle cx={INTAKE_MOUTH.cx} cy={INTAKE_MOUTH.cy} r={INTAKE_MOUTH.r} />
    </g>
  ),
  // Charge pipe: S-bend with couplers.
  () => (
    <g {...S}>
      <path d="M10 24h26c14 0 14 12 14 22s0 22 14 22h26" />
      <path d="M10 40h22c6 0 4 8 4 16 0 14 6 28 24 28h30" />
      <path d="M18 20v24M82 64v24" />
    </g>
  ),
  // Intercooler: core with fins and two end tanks.
  () => (
    <g {...S}>
      <rect x="24" y="28" width="52" height="44" />
      <path d="M24 28l-12 8v28l12 8M76 28l12 8v28l-12 8" />
      <path d="M32 28v44M40 28v44M48 28v44M56 28v44M64 28v44" />
    </g>
  ),
  // Exhaust: silencer with twin tips.
  () => (
    <g {...S}>
      <path d="M8 50h16" />
      <rect x="24" y="32" width="40" height="36" rx="16" />
      <path d="M64 42h26M64 58h26" />
      <ellipse cx="90" cy="42" rx="2.5" ry="5" />
      <ellipse cx="90" cy="58" rx="2.5" ry="5" />
    </g>
  ),
  // Cooling: radiator with a fan.
  () => (
    <g {...S}>
      <rect x="14" y="20" width="72" height="60" rx="4" />
      <circle cx="50" cy="50" r="20" />
      <path d="M50 50c0-12 8-16 12-12M50 50c10 6 10 15 4 18M50 50c-10 6-18 2-18-6" />
      <path d="M30 12h12M58 12h12" />
    </g>
  ),
];

export const Icon: React.FC<{ i: number; size: number; color?: string; style?: React.CSSProperties }> = ({ i, size, color = WHITE, style }) => {
  const C = ICONS[i];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ color, overflow: "visible", ...style }}>
      <C />
    </svg>
  );
};

export const big: React.CSSProperties = { fontFamily: FONT, fontWeight: 700, color: WHITE, lineHeight: 0.86, textTransform: "uppercase", whiteSpace: "nowrap" };
