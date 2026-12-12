import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BEAT, CATEGORIES, FONT, H, HEADLINES, RED, W } from "../config";
import { big, ci, E, fit, Icon, INTAKE_MOUTH } from "../lib";
import { Wall } from "./Wall";

const ICON = 360;
const cell = (i: number) => ({ x: 285 + (i % 2) * 510, y: 440 + Math.floor(i / 2) * 500 });

/** 3–7 s. Three zoom punches with headlines, six bouncing icons, a dive through the intake. */
export const S2Zoom: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const iconsAt = 3 * BEAT;
  const diveAt = 6 * BEAT;

  const zoom = (f: number) => 1.5 ** [0, 1, 2].reduce((a, k) => a + ci(f, [k * BEAT, k * BEAT + 7], [0, 1], E.out), 0);
  const wallOut = ci(frame, [iconsAt - 2, iconsAt + 5], [1, 0]);

  // Dive: scale the icon layer around the intake mouth while bringing the mouth to the centre.
  const mouth = { x: cell(1).x - ICON / 2 + (INTAKE_MOUTH.cx / 100) * ICON, y: cell(1).y - ICON / 2 + (INTAKE_MOUTH.cy / 100) * ICON };
  const dive = ci(frame, [diveAt, diveAt + 27], [0, 1], E.in);
  const diveScale = Math.exp(dive * Math.log(60));

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {wallOut > 0 ? (
        <AbsoluteFill style={{ scale: String(zoom(frame)), opacity: wallOut * 0.42, filter: `blur(${Math.min(30, (zoom(frame) - zoom(frame - 1)) * 60)}px)` }}>
          <Wall t={BEAT + frame} />
        </AbsoluteFill>
      ) : null}

      {HEADLINES.map(([a, b], k) => {
        const f = frame - k * BEAT;
        if (f < 0 || f >= BEAT) return null;
        const s = ci(f, [0, 6], [2.4, 1], E.out) * ci(f, [BEAT - 3, BEAT], [1, 0.7], E.in);
        return (
          <AbsoluteFill
            key={k}
            style={{ alignItems: "center", justifyContent: "center", scale: String(s), opacity: ci(f, [0, 2, BEAT - 2, BEAT], [0, 1, 1, 0]), filter: `blur(${ci(f, [0, 5], [22, 0])}px)` }}
          >
            <div style={{ ...big, fontSize: fit(a, 900, 620)}}>
              {k === 0 ? (
                <>
                  100<span style={{ color: RED }}>+</span>
                </>
              ) : (
                a
              )}
            </div>
            <div style={{ ...big, fontSize: fit(b, 900, 330) }}>{b}</div>
          </AbsoluteFill>
        );
      })}

      {frame >= iconsAt ? (
        <AbsoluteFill
          style={{
            transformOrigin: `${mouth.x}px ${mouth.y}px`,
            translate: `${(W / 2 - mouth.x) * dive}px ${(H / 2 - mouth.y) * dive}px`,
            scale: String(diveScale),
            filter: `blur(${dive * 6}px)`,
          }}
        >
          {CATEGORIES.map((label, i) => {
            const f = frame - iconsAt - i * (BEAT / 2);
            const s = spring({ frame: f, fps, config: { damping: 9, stiffness: 190, mass: 0.7 } });
            const { x, y } = cell(i);
            const others = i === 1 ? 1 : ci(frame, [diveAt, diveAt + 8], [1, 0]);
            return (
              <div key={label} style={{ position: "absolute", left: x - ICON / 2, top: y - ICON / 2 + (1 - s) * 260, width: ICON, opacity: (f < 0 ? 0 : 1) * others }}>
                <Icon i={i} size={ICON} style={{ scale: String(s), display: "block" }} />
                <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 46, letterSpacing: 3, color: "#b9bdb6", textAlign: "center", textTransform: "uppercase", marginTop: 6, opacity: ci(f, [4, 10], [0, 1]) * ci(frame, [diveAt, diveAt + 5], [1, 0]) }}>
                  {label}
                </div>
              </div>
            );
          })}
          {/* Light inside the mouth: what the camera flies into. */}
          <div
            style={{
              position: "absolute",
              left: mouth.x - 58,
              top: mouth.y - 58,
              width: 116,
              height: 116,
              borderRadius: "50%",
              background: `radial-gradient(circle, #fff 0%, #fff 35%, ${RED} 70%, rgba(253,11,15,0) 100%)`,
              opacity: ci(frame, [diveAt - 4, diveAt + 10], [0, 1]),
            }}
          />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: ci(frame, [diveAt + 22, diveAt + 29], [0, 1]) }} />
    </AbsoluteFill>
  );
};
