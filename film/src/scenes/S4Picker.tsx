import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BEAT, FONT, H, PICKED, PICKED_SHORT, PICKER_OPTIONS, RED, UI_FONT, W } from "../config";
import { big, ci, E, GMark, HeroFrame, Icon, rand } from "../lib";

const PANEL = { x: 60, y: 600, w: 960, h: 620 };
const SELECT = { x: PANEL.x + 56, y: PANEL.y + 230, w: PANEL.w - 112, h: 110 };
const BUTTON = { x: PANEL.x + 56, y: PANEL.y + 400, w: PANEL.w - 112, h: 120 };
const OPT_H = 96;
const optY = (i: number) => SELECT.y + SELECT.h + 14 + i * OPT_H;

// Both grids, in one coordinate system so every tile can join the spiral.
const COLS = 10;
const ROWS = 6;
const T = 84;
const PITCH = 96;
const gridTile = (half: 0 | 1, k: number) => ({
  x: (W - COLS * PITCH + (PITCH - T)) / 2 + (k % COLS) * PITCH,
  y: (half ? 1290 : 330) + Math.floor(k / COLS) * PITCH,
});
const FITS = [3, 14, 26, 31, 47, 58]; // which tiles survive on the "fits" side

const Cursor: React.FC<{ x: number; y: number; down: number }> = ({ x, y, down }) => (
  <svg width={90} height={90} viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, scale: String(1 - down * 0.18), transformOrigin: "20% 10%", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.6))" }}>
    <path d="M5 2l14 11h-7.5L8 20z" fill="#fff" stroke="#000" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** 11–16 s. Pick a car, click "Show parts", a red wave reveals every part vs. the parts that fit, then it all spirals into the G. */
export const S4Picker: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const openAt = BEAT; // click the select
  const pickAt = 2 * BEAT; // click the option
  const goAt = 4 * BEAT; // click "Show parts"
  const spiralAt = 7 * BEAT;
  const gAt = 9 * BEAT;

  const open = frame >= openAt && frame < pickAt + 2;
  const picked = frame >= pickAt;

  // Cursor path: start → select → option → button.
  const pts = [
    { f: 0, x: 820, y: 1500 },
    { f: openAt - 2, x: SELECT.x + 620, y: SELECT.y + 40 },
    { f: openAt + 3, x: SELECT.x + 620, y: SELECT.y + 40 },
    { f: pickAt - 2, x: SELECT.x + 300, y: optY(PICKED) + 30 },
    { f: pickAt + 4, x: SELECT.x + 300, y: optY(PICKED) + 30 },
    { f: goAt - 3, x: BUTTON.x + 470, y: BUTTON.y + 50 },
  ];
  let cx = pts[0].x;
  let cy = pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const p = ci(frame, [pts[i - 1].f, pts[i].f], [0, 1], E.inOut);
    if (frame >= pts[i - 1].f) {
      cx = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * p;
      cy = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * p;
    }
  }
  const down = Math.max(...[openAt, pickAt, goAt].map((c) => ci(frame, [c - 1, c, c + 4], [0, 1, 0])));

  const waveR = ci(frame, [goAt, goAt + 20], [0, 2300], (t) => 1 - (1 - t) ** 2);
  const origin = { x: BUTTON.x + BUTTON.w / 2, y: BUTTON.y + BUTTON.h / 2 };
  const spiral = (k: number) => ci(frame, [spiralAt + rand(k) * 6, gAt - 2 + rand(k) * 4], [0, 1], E.in);
  const chrome = ci(frame, [spiralAt, spiralAt + 7], [1, 0]);
  const gPop = spring({ frame: frame - gAt, fps, config: { damping: 11, stiffness: 160 } });

  const tile = (half: 0 | 1, k: number) => {
    const key = half * 100 + k;
    const g = gridTile(half, k);
    const fitIdx = half ? FITS.indexOf(k) : -1;
    const lit = fitIdx >= 0;
    const p = spiral(key);
    // Polar spiral into the centre.
    const dx = g.x + T / 2 - W / 2;
    const dy = g.y + T / 2 - H / 2;
    const r = Math.hypot(dx, dy) * (1 - p) ** 1.6;
    const a = Math.atan2(dy, dx) + p * p * 5.5;
    const appear = lit ? ci(frame, [goAt + 14 + fitIdx * 2, goAt + 22 + fitIdx * 2], [0, 1], E.back) : 1;
    return (
      <div
        key={key}
        style={{
          position: "absolute",
          left: W / 2 + Math.cos(a) * r - T / 2,
          top: H / 2 + Math.sin(a) * r - T / 2,
          width: T,
          height: T,
          borderRadius: 12,
          backgroundColor: half ? (lit ? "#fff" : "#151816") : "#3a403c",
          opacity: (half && !lit ? ci(frame, [spiralAt, spiralAt + 5], [0.55, 1]) : 1) * (1 - ci(p, [0.8, 1], [0, 1])),
          scale: String((lit ? 0.6 + 0.55 * appear : 1) * (1 - 0.7 * p)),
          rotate: `${p * 300}deg`,
          boxShadow: lit ? `0 0 ${30 * appear}px rgba(253,11,15,${0.8 * appear * (1 - p)})` : undefined,
          zIndex: lit ? 2 : 1,
        }}
      >
        {lit ? <Icon i={fitIdx} size={T} color="#000" style={{ scale: "0.8" }} /> : null}
      </div>
    );
  };

  const label = (text: React.ReactNode, y: number) => (
    <div style={{ ...big, position: "absolute", left: 60, top: y, fontSize: 150, opacity: chrome }}>{text}</div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* The footage from the previous beat carries on, dimmed, behind the picker. */}
      <AbsoluteFill style={{ opacity: 0.28, filter: "blur(14px)", scale: "1.1" }}>
        <HeroFrame t={9.2 + frame / 30} />
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          left: PANEL.x,
          top: PANEL.y,
          width: PANEL.w,
          height: PANEL.h,
          borderRadius: 44,
          backgroundColor: "#181c19",
          border: "2px solid #2c302d",
          scale: String(ci(frame, [0, 9], [0.8, 1], E.out)),
          opacity: ci(frame, [0, 5], [0, 1]),
          transformOrigin: "50% 50%",
        }}
      />
      <AbsoluteFill style={{ opacity: ci(frame, [2, 8], [0, 1]) }}>
        <div style={{ position: "absolute", left: PANEL.x + 56, top: PANEL.y + 52, fontFamily: FONT, fontWeight: 700, fontSize: 92, color: "#ecebe5" }}>Find parts for your car</div>
        <div style={{ position: "absolute", left: SELECT.x, top: SELECT.y - 56, fontFamily: UI_FONT, fontWeight: 700, fontSize: 36, color: "#d6d9d4" }}>Car model</div>
        <div style={{ position: "absolute", left: SELECT.x, top: SELECT.y, width: SELECT.w, height: SELECT.h, boxSizing: "border-box", borderRadius: 22, backgroundColor: "#0e100f", border: `2px solid ${open ? "#fff" : "#3a403c"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", fontFamily: UI_FONT, fontSize: 44, color: picked ? "#fff" : "#b9bdb6" }}>
          {picked ? PICKER_OPTIONS[PICKED] : "Select your car"}
          <svg width={44} height={44} viewBox="0 0 24 24">
            <path d="M6 9l6 6 6-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ position: "absolute", left: BUTTON.x, top: BUTTON.y, width: BUTTON.w, height: BUTTON.h, borderRadius: 22, backgroundColor: "#f3f3f0", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: UI_FONT, fontWeight: 700, fontSize: 46, color: "#0e100f", scale: String(1 - ci(frame, [goAt - 1, goAt, goAt + 4], [0, 0.05, 0])) }}>
          Show parts
        </div>
        {open ? (
          <div style={{ position: "absolute", left: SELECT.x, top: optY(0) - 8, width: SELECT.w, borderRadius: 22, backgroundColor: "#0e100f", border: "2px solid #3a403c", overflow: "hidden", padding: "8px 0", boxShadow: "0 30px 80px rgba(0,0,0,.8)", opacity: ci(frame, [openAt, openAt + 3], [0, 1]), translate: `0px ${ci(frame, [openAt, openAt + 5], [-20, 0], E.out)}px` }}>
            {PICKER_OPTIONS.map((o, i) => {
              const hover = i === PICKED && frame >= pickAt - 5;
              return (
                <div key={o} style={{ height: OPT_H, display: "flex", alignItems: "center", padding: "0 40px", fontFamily: UI_FONT, fontSize: 42, color: hover ? "#000" : "#e9e9e4", backgroundColor: hover ? "#fff" : "transparent" }}>
                  {o}
                </div>
              );
            })}
          </div>
        ) : null}
      </AbsoluteFill>
      {frame < goAt + 6 ? <Cursor x={cx} y={cy} down={down} /> : null}

      {/* The wave: everything it passes becomes the comparison. */}
      {frame >= goAt ? (
        <AbsoluteFill style={{ backgroundColor: "#000", clipPath: `circle(${waveR}px at ${origin.x}px ${origin.y}px)` }}>
          {label("Every part", 130)}
          {label(
            <>
              Fits your <span style={{ color: RED, textTransform: "none" }}>{PICKED_SHORT}</span>
            </>,
            1090,
          )}
          <div style={{ position: "absolute", left: 0, top: H / 2 - 2, width: W, height: 4, backgroundColor: RED, boxShadow: `0 0 40px 6px ${RED}`, opacity: chrome, scale: `${ci(frame, [goAt + 6, goAt + 20], [0, 1], E.out)} 1` }} />
          {Array.from({ length: COLS * ROWS }, (_, k) => tile(0, k))}
          {Array.from({ length: COLS * ROWS }, (_, k) => tile(1, k))}
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", border: `10px solid ${RED}`, scale: String(ci(frame, [gAt, gAt + 14], [0.2, 2.6], E.out)), opacity: frame >= gAt ? ci(frame, [gAt, gAt + 14], [1, 0]) : 0 }} />
            <GMark width={620} style={{ scale: String(gPop), opacity: frame >= gAt ? 1 : 0, filter: `drop-shadow(0 0 ${60 - 30 * gPop}px ${RED})` }} />
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      {frame >= goAt && waveR < 2200 ? (
        <div style={{ position: "absolute", left: origin.x - waveR, top: origin.y - waveR, width: waveR * 2, height: waveR * 2, boxSizing: "border-box", borderRadius: "50%", border: `16px solid ${RED}`, boxShadow: `0 0 120px 50px ${RED}, inset 0 0 120px 40px ${RED}`, opacity: ci(frame, [goAt, goAt + 20], [1, 0.3]) }} />
      ) : null}
      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: ci(frame, [gAt, gAt + 1, gAt + 8], [0, 0.6, 0]) }} />
    </AbsoluteFill>
  );
};
