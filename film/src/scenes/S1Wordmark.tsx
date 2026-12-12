import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BEAT, H, W } from "../config";
import { ci, E, Letter, LETTERS, MARK, MaterialDefs } from "../lib";
import { Wall } from "./Wall";

const MARK_W = 940;
const K = MARK_W / MARK.w; // px per wordmark unit at rest

/** 0–3 s. Four letter slams in four materials, the lock into the wordmark, the burst into the wall. */
export const S1Wordmark: React.FC = () => {
  const frame = useCurrentFrame();
  const lock = 4 * BEAT;
  const burst = 5 * BEAT;

  // After the lock, every letter sits in the wordmark. Before it, each one fills the frame alone.
  const assembled = ci(frame, [lock, lock + 9], [0, 1], E.out);
  const material = ci(frame, [lock + 5, lock + 11], [1, 0]);
  const out = ci(frame, [burst, burst + 10], [0, 1], E.in);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {frame >= burst ? <Wall t={frame - burst} /> : null}
      <AbsoluteFill style={{ scale: String(1 + out * 9), opacity: 1 - out, filter: `blur(${out * 30}px)` }}>
        {LETTERS.map((l, i) => {
          const start = i * BEAT;
          if (frame < start || (frame >= start + BEAT && frame < lock)) return null;
          // Solo slam: letter 1000 px wide, centred.
          const soloK = 1000 / l.w;
          const slam = ci(frame, [start, start + 7], [0, 1], E.out);
          const soloScale = soloK * (3.2 - 2.2 * slam) * (1 + 0.004 * (frame - start));
          const k = soloK + (K - soloK) * assembled;
          const scale = frame < lock ? soloScale : k;
          // Centre of this letter in screen space.
          const restCx = W / 2 + (l.x + l.w / 2 - (MARK.x + MARK.w / 2)) * K;
          const fromCx = W / 2 + [-1, 0, 0, 1][i] * 900;
          const fromCy = H / 2 + [0, -1, 1, 0][i] * 900;
          const cx = frame < lock ? W / 2 : fromCx + (restCx - fromCx) * assembled;
          const cy = frame < lock ? H / 2 : fromCy + (H / 2 - fromCy) * assembled;
          const w = l.w * scale;
          const h = MARK.h * scale;
          const blur = frame < lock ? (1 - slam) * 28 : (1 - assembled) * 24;
          // Sheen sweeping across the solo letter.
          const sheen = ci(frame, [start + 2, start + 13], [-0.4, 1.4]);
          return (
            <svg
              key={l.id}
              width={w}
              height={h}
              viewBox={`${l.x} ${MARK.y} ${l.w} ${MARK.h}`}
              style={{ position: "absolute", left: cx - w / 2, top: cy - h / 2, overflow: "visible", filter: `blur(${blur}px)` }}
            >
              <MaterialDefs />
              <defs>
                <clipPath id={`c-${l.id}`}>
                  <path d={l.d} />
                </clipPath>
              </defs>
              <Letter i={i} material={frame < lock ? 1 : material} />
              {frame < lock ? (
                <g clipPath={`url(#c-${l.id})`}>
                  <rect x={l.x + l.w * sheen - 40} y={MARK.y} width={80} height={MARK.h} fill="#fff" opacity={0.55} transform={`skewX(-30)`} style={{ transformOrigin: `${l.x + l.w * sheen}px ${MARK.y + 100}px` }} />
                </g>
              ) : null}
            </svg>
          );
        })}
      </AbsoluteFill>
      {/* Flash on each slam and on the lock. */}
      <AbsoluteFill
        style={{
          backgroundColor: "#fff",
          opacity: Math.max(...[0, 1, 2, 3].map((i) => (frame >= i * BEAT ? ci(frame, [i * BEAT, i * BEAT + 4], [0.35, 0]) : 0)), ci(frame, [lock + 7, lock + 8, lock + 14], [0, 0.8, 0])),
        }}
      />
    </AbsoluteFill>
  );
};
