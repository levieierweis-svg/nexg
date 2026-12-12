import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BEAT, FEATURES, FONT, RED, W } from "../config";
import { big, ci, E, fit, HeroFrame } from "../lib";

const LEN = 4 * BEAT;

/** How each feature wipes in over the one before it. */
const reveal = (i: number, f: number): React.CSSProperties => {
  const p = ci(f, [0, 9], [0, 1], E.out);
  if (p >= 1) return {};
  switch (i) {
    case 0: // shutter
      return { maskImage: `repeating-linear-gradient(180deg, #000 0px, #000 ${p * 240}px, transparent ${p * 240}px, transparent 240px)` };
    case 1: // diagonal slice
      return { clipPath: `polygon(0 0, ${p * 190}% 0, ${p * 190 - 60}% 100%, 0 100%)` };
    case 2: // spin zoom
      return { scale: String(3 - 2 * p), rotate: `${(1 - p) * -28}deg`, opacity: p, filter: `blur(${(1 - p) * 30}px)` };
    default: // streak wipe
      return { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
  }
};

const Backdrop: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  if (i === 0) {
    return (
      <AbsoluteFill style={{ opacity: 0.6 }}>
        <Img src={staticFile("build-bmw-engine-1920.webp")} style={{ width: "100%", height: "100%", objectFit: "cover", scale: String(1.1 + f * 0.002) }} />
      </AbsoluteFill>
    );
  }
  if (i === 1) {
    return (
      <Img
        src={staticFile("fymoto-catted.webp")}
        style={{ position: "absolute", left: 90, top: 150, width: 900, height: 900, objectFit: "contain", rotate: `${-10 + f * 0.25}deg`, scale: String(ci(f, [0, 12], [0.7, 1], E.out) + f * 0.001), filter: "drop-shadow(0 40px 60px rgba(255,255,255,.12))" }}
      />
    );
  }
  if (i === 2) {
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <svg width={1000} height={1000} viewBox="0 0 1000 1000" style={{ position: "absolute", top: 180, rotate: `${f * 1.2}deg` }}>
          <circle cx="500" cy="500" r="470" fill="none" stroke="#3a403c" strokeWidth="6" strokeDasharray="6 26" />
          <circle cx="500" cy="500" r="420" fill="none" stroke={RED} strokeWidth="10" strokeDasharray={`${ci(f, [4, 40], [0, 2640], E.out)} 2640`} strokeLinecap="round" transform="rotate(-90 500 500)" />
        </svg>
        <div style={{ ...big, position: "absolute", top: 300, fontSize: 760, color: "transparent", WebkitTextStroke: "8px #b9bdb6", scale: String(ci(f, [0, 10], [1.6, 1], E.out)) }}>1</div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: 0.45 }}>
        <HeroFrame t={15.2 + f / 30} style={{ scale: "1.05" }} />
      </AbsoluteFill>
      {/* A tracked route: a dashed line with the parcel moving along it. */}
      <svg width={W} height={500} viewBox="0 0 1080 500" style={{ position: "absolute", top: 300 }}>
        <path id="route" d="M80 400 C 300 60, 780 60, 1000 400" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="4 22" strokeLinecap="round" opacity={0.8} />
        <circle cx="80" cy="400" r="14" fill="#fff" />
        <circle cx="1000" cy="400" r="14" fill="none" stroke="#fff" strokeWidth="5" />
        {(() => {
          const t = ci(f, [6, 52], [0, 1], E.inOut);
          const b = (p0: number, p1: number, p2: number, p3: number) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
          return <circle cx={b(80, 300, 780, 1000)} cy={b(400, 60, 60, 400)} r="24" fill={RED} style={{ filter: `drop-shadow(0 0 18px ${RED})` }} />;
        })()}
      </svg>
    </AbsoluteFill>
  );
};

const Feature: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  const { lines, sub } = FEATURES[i];
  const pulse = 1 + 0.035 * Math.max(...[1, 2, 3].map((b) => ci(f, [b * BEAT, b * BEAT + 6], [1, 0], E.out)));
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", ...reveal(i, f) }}>
      <Backdrop i={i} f={f} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.85) 62%)" }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 1130, scale: String(pulse), transformOrigin: "0% 50%" }}>
        {i === 0 ? (
          <svg width={150} height={150} viewBox="0 0 24 24" style={{ display: "block", marginBottom: 30, scale: String(ci(f, [6, 14], [0, 1], E.back)) }}>
            <circle cx="12" cy="12" r="11" fill={RED} />
            <path d="M7 12.5l3.4 3.4L17.2 8.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
        {lines.map((line, k) => {
          const g = f - 2 - k * 4;
          return (
            <div key={line} style={{ overflow: "hidden", paddingTop: 10 }}>
              <div style={{ ...big, fontSize: fit(line, 960, 300), translate: `0px ${ci(g, [0, 9], [110, 0], E.out)}%`, color: i === 1 && k === 1 ? RED : "#fff" }}>{line}</div>
            </div>
          );
        })}
        {sub ? (
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 70, letterSpacing: 5, color: "#cfd1ca", marginTop: 34, opacity: ci(f, [12, 20], [0, 1]), translate: `${ci(f, [12, 22], [-40, 0], E.out)}px 0px` }}>{sub}</div>
        ) : null}
      </div>
      {i === 3 ? (
        // Streaks riding the leading edge of the wipe.
        <AbsoluteFill style={{ opacity: ci(f, [0, 10], [1, 0]) }}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <div key={k} style={{ position: "absolute", left: 0, top: 200 + k * 290, width: W, height: 8, backgroundColor: k % 2 ? RED : "#fff", translate: `${ci(f, [0, 9], [-W, W], E.out)}px 0px` }} />
          ))}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/** 19–27 s. Four feature hits, four beats each. */
export const S6Features: React.FC = () => {
  const frame = useCurrentFrame();
  const i = Math.min(FEATURES.length - 1, Math.floor(frame / LEN));
  const f = frame - i * LEN;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* Keep the previous feature underneath while the next one wipes in. */}
      {i > 0 && f < 10 ? <Feature i={i - 1} f={f + LEN} /> : null}
      <Feature i={i} f={f} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: ci(frame, [4 * LEN - 5, 4 * LEN], [0, 1], E.in) }} />
    </AbsoluteFill>
  );
};
