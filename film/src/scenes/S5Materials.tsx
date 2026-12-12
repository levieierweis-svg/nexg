import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BEAT, H, MATERIAL_WORDS, RED, TAP_WORDS, W } from "../config";
import { big, ci, E, fit } from "../lib";

/** CSS paint for text made of each material. */
const MATERIALS: Record<(typeof MATERIAL_WORDS)[number], React.CSSProperties> = {
  CARBON: {
    backgroundImage:
      "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,.55) 50%, rgba(255,255,255,0) 70%), repeating-linear-gradient(45deg, #6a6e75 0 7px, #c9cdd3 7px 9px, #8d9299 9px 14px), repeating-linear-gradient(-45deg, #55595f 0 7px, #b4b8be 7px 14px)",
    backgroundBlendMode: "screen, multiply, normal",
  },
  TITANIUM: {
    backgroundImage: "linear-gradient(100deg, #b9bec6 0%, #eef0f2 14%, #4f7fe0 34%, #8a4fd0 52%, #e07a3c 70%, #f0dc9c 86%, #aab0b8 100%)",
  },
  STEEL: {
    backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,.16) 0 1px, rgba(0,0,0,0) 1px 4px), linear-gradient(180deg, #fafafa 0%, #8f9498 40%, #eef0f1 52%, #6c7175 64%, #d4d7d9 100%)",
  },
};

const TILE = 460;
const GAP = 40;
const tilePos = (i: number) => ({ x: (W - 2 * TILE - GAP) / 2 + (i % 2) * (TILE + GAP), y: (H - 2 * TILE - GAP) / 2 + Math.floor(i / 2) * (TILE + GAP) });

/** 16–19 s. Three words become their materials, then two fingertips tap four tiles on four beats. */
export const S5Materials: React.FC = () => {
  const frame = useCurrentFrame();
  const tilesAt = 2 * BEAT;
  const wordsOut = ci(frame, [tilesAt - 7, tilesAt - 1], [0, 1], E.in);

  // Finger A taps tiles 0 and 2, finger B taps 1 and 3; each rests off-screen first.
  const finger = (which: 0 | 1) => {
    const taps = which === 0 ? [0, 2] : [1, 3];
    const tapF = taps.map((i) => tilesAt + i * BEAT);
    const target = taps.map((i) => ({ x: tilePos(i).x + TILE / 2 + (which ? 40 : -40), y: tilePos(i).y + TILE / 2 + 60 }));
    const rest = { x: which ? W + 200 : -200, y: H + 200 };
    const a = ci(frame, [tapF[0] - 9, tapF[0] - 1], [0, 1], E.out);
    const b = ci(frame, [tapF[0] + 6, tapF[1] - 1], [0, 1], E.inOut);
    const c = ci(frame, [tapF[1] + 5, tapF[1] + 14], [0, 1], E.in);
    const x = rest.x + (target[0].x - rest.x) * a + (target[1].x - target[0].x) * b + (rest.x - target[1].x) * c;
    const y = rest.y + (target[0].y - rest.y) * a + (target[1].y - target[0].y) * b + (rest.y - target[1].y) * c;
    const press = Math.max(...tapF.map((t) => ci(frame, [t - 2, t, t + 5], [0, 1, 0])));
    return (
      <div
        key={which}
        style={{
          position: "absolute",
          left: x - 65,
          top: y - 65,
          width: 130,
          height: 130,
          borderRadius: "50%",
          background: "radial-gradient(circle at 50% 45%, rgba(255,255,255,.95) 0%, rgba(255,255,255,.75) 55%, rgba(255,255,255,0) 72%)",
          scale: String(1.25 - 0.4 * press),
          zIndex: 5,
        }}
      />
    );
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {frame < tilesAt ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 30, scale: String(1 - 0.3 * wordsOut), opacity: 1 - wordsOut, filter: `blur(${wordsOut * 20}px)` }}>
          {MATERIAL_WORDS.map((word, i) => {
            const f = frame - i * 4;
            const x = ci(f, [0, 8], [i % 2 ? 700 : -700, 0], E.out);
            const wipe = ci(f, [5, 17], [0, 100], E.inOut);
            const size = fit(word, 940, 400);
            const base: React.CSSProperties = { ...big, fontSize: size, lineHeight: 0.9 };
            return (
              <div key={word} style={{ position: "relative", translate: `${x}px 0px`, filter: `blur(${ci(f, [0, 7], [24, 0])}px)`, opacity: f < 0 ? 0 : 1 }}>
                <div style={base}>{word}</div>
                <div style={{ ...base, position: "absolute", inset: 0, backgroundColor: "#000", color: "#000", clipPath: `inset(0 ${100 - wipe}% 0 0)` }}>{word}</div>
                <div style={{ ...base, position: "absolute", inset: 0, ...MATERIALS[word], backgroundSize: "100% 100%, auto, auto", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", clipPath: `inset(0 ${100 - wipe}% 0 0)` }}>
                  {word}
                </div>
                {/* The edge of the wipe. */}
                <div style={{ position: "absolute", top: 0, bottom: 0, left: `${wipe}%`, width: 6, backgroundColor: "#fff", boxShadow: "0 0 30px 8px #fff", opacity: wipe > 0 && wipe < 100 ? 1 : 0 }} />
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}

      {frame >= tilesAt - 6 ? (
        <AbsoluteFill style={{ perspective: 1800 }}>
          {TAP_WORDS.map((word, i) => {
            const tap = tilesAt + i * BEAT;
            const flip = ci(frame, [tap, tap + 9], [0, 180], E.out);
            const { x, y } = tilePos(i);
            const enter = ci(frame, [tilesAt - 6 + i, tilesAt + i], [0, 1], E.out);
            const last = i === TAP_WORDS.length - 1;
            const face: React.CSSProperties = { position: "absolute", inset: 0, borderRadius: 36, backfaceVisibility: "hidden", display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" };
            return (
              <div key={word} style={{ position: "absolute", left: x, top: y, width: TILE, height: TILE, transformStyle: "preserve-3d", transform: `scale(${(0.7 + 0.3 * enter) * (1 - ci(frame, [tap - 1, tap, tap + 6], [0, 0.07, 0]))}) rotateX(${flip}deg)`, opacity: enter }}>
                <div style={{ ...face, backgroundColor: "#161917", border: "3px solid #3a403c" }} />
                <div style={{ ...face, backgroundColor: last ? RED : "#fff", transform: "rotateX(180deg)" }}>
                  <div style={{ ...big, fontSize: fit(word, TILE - 80, 190), color: last ? "#fff" : "#000" }}>{word}</div>
                </div>
              </div>
            );
          })}
          {TAP_WORDS.map((_, i) => {
            const tap = tilesAt + i * BEAT;
            const { x, y } = tilePos(i);
            const p = ci(frame, [tap, tap + 12], [0, 1], E.out);
            return frame >= tap ? (
              <div key={i} style={{ position: "absolute", left: x + TILE / 2 - 100, top: y + TILE / 2 - 40, width: 200, height: 200, borderRadius: "50%", border: "6px solid #fff", scale: String(0.3 + p * 3), opacity: 1 - p, zIndex: 4 }} />
            ) : null;
          })}
          {finger(0)}
          {finger(1)}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
