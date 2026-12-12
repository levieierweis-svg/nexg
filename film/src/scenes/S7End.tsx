import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT, H, RED, SLOGAN, URL, W } from "../config";
import { big, ci, E, fit, Letter, LETTERS, MARK } from "../lib";

const MARK_W = 900;

/** 27–30 s. The slogan lands word by word, the wordmark assembles, the URL fades up. */
export const S7End: React.FC = () => {
  const frame = useCurrentFrame();
  const words = SLOGAN.toUpperCase().split(" ");
  const logoAt = 37;
  const settle = ci(frame, [logoAt - 7, logoAt + 5], [0, 1], E.inOut);
  const sweep = ci(frame, [logoAt + 4, logoAt + 20], [-0.2, 1.2], E.out);
  const markH = (MARK_W * MARK.h) / MARK.w;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", scale: String(1 + frame * 0.0004) }}>
      {/* Slogan: big and stacked, then it steps up and back to make room for the logo. */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", translate: `0px ${-290 * settle}px`, scale: String(1 - 0.52 * settle) }}>
        {words.map((word, i) => {
          const f = frame - [0, 7, 15][Math.min(i, 2)];
          return (
            <div key={i} style={{ ...big, fontSize: fit(word, 920, 420), scale: String(ci(f, [0, 6], [2.2, 1], E.out)), opacity: f < 0 ? 0 : 1, filter: `blur(${ci(f, [0, 5], [24, 0])}px)` }}>
              {word}
            </div>
          );
        })}
      </AbsoluteFill>

      <svg width={MARK_W} height={markH} viewBox={`${MARK.x} ${MARK.y} ${MARK.w} ${MARK.h}`} style={{ position: "absolute", left: (W - MARK_W) / 2, top: H / 2 + 180, overflow: "visible" }}>
        <defs>
          <clipPath id="end-mark">
            {LETTERS.map((l) => (
              <path key={l.id} d={l.d} />
            ))}
          </clipPath>
        </defs>
        {LETTERS.map((l, i) => {
          const p = ci(frame, [logoAt + i * 2, logoAt + 10 + i * 2], [0, 1], E.out);
          return (
            <g key={l.id} opacity={p} transform={`translate(${(1 - p) * (i < 2 ? -900 : 900)} 0)`} style={{ filter: `blur(${(1 - p) * 20}px)` }}>
              <Letter i={i} />
            </g>
          );
        })}
        {/* A light sweep across the finished mark. */}
        <g clipPath="url(#end-mark)">
          <rect x={MARK.x + MARK.w * sweep - 90} y={MARK.y} width={180} height={MARK.h} fill="#fff" opacity={sweep > 0 && sweep < 1.1 ? 0.75 : 0} transform="skewX(-30)" style={{ transformOrigin: `${MARK.x + MARK.w * sweep}px ${MARK.y + 100}px` }} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: (W - MARK_W) / 2, top: H / 2 + 180 + markH + 34, width: MARK_W, height: 5, backgroundColor: RED, transformOrigin: "0% 50%", scale: `${ci(frame, [logoAt + 8, logoAt + 22], [0, 1], E.out)} 1` }} />

      <div
        style={{
          position: "absolute",
          left: 0,
          width: W,
          top: H / 2 + 180 + markH + 90,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: fit(URL, 900, 84, 0.04),
          letterSpacing: "0.04em",
          color: "#e9e9e4",
          opacity: ci(frame, [logoAt + 14, logoAt + 24], [0, 1]),
          translate: `0px ${ci(frame, [logoAt + 14, logoAt + 26], [30, 0], E.out)}px`,
        }}
      >
        {URL}
      </div>
      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: ci(frame, [logoAt + 3, logoAt + 4, logoAt + 12], [0, 0.35, 0]) }} />
    </AbsoluteFill>
  );
};
