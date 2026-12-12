import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { BEAT, FONT, H, PRODUCTS, UI_FONT, W } from "../config";
import { big, ci, E, fit, mblur } from "../lib";

const CARD_H = 560;
const STEP = 620;
const VIEWS = ["build-bmw-front-1920.webp", "build-bmw-side-1920.webp", "build-bmw-rear-1920.webp"];

/** 7–11 s. Product cards, the car viewer, then "UNLOCK" splits open on the hero footage. */
export const S3Demo: React.FC = () => {
  const frame = useCurrentFrame();
  const viewerAt = 3 * BEAT;
  const unlockAt = 6 * BEAT;

  // Cards: the column steps one card per beat.
  const cardPos = (f: number) => 1 + ci(f, [BEAT, BEAT + 7], [0, 1], E.out) + ci(f, [2 * BEAT, 2 * BEAT + 7], [0, 1], E.out) + ci(f, [viewerAt - 2, viewerAt + 5], [0, 3], E.in);
  const cardsIn = ci(frame, [0, 8], [1, 0], E.out);

  // Viewer: three stops, whip-panned.
  const viewPos = (f: number) => ci(f, [viewerAt, viewerAt + 7], [-1, 0], E.out) + ci(f, [viewerAt + BEAT, viewerAt + BEAT + 7], [0, 1], E.out) + ci(f, [viewerAt + 2 * BEAT, viewerAt + 2 * BEAT + 7], [0, 1], E.out);

  // UNLOCK split.
  const u = frame - unlockAt;
  const gap = ci(u, [8, 20], [0, 330], E.out) + ci(u, [25, 30], [0, 800], E.in);
  const word = "UNLOCK";
  const size = fit(word, 1000);
  const half = (top: boolean) => (
    <div style={{ position: "absolute", left: 0, width: W, top: top ? H / 2 - size - gap : H / 2 + gap, height: size, overflow: "hidden" }}>
      <div style={{ ...big, fontSize: size, lineHeight: 1, textAlign: "center", position: "absolute", width: W, top: top ? size * 0.5 : -size * 0.5 }}>{word}</div>
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {frame < viewerAt + 6 ? (
        <AbsoluteFill style={{ filter: mblur((f) => cardPos(f) * STEP, frame, 0.12, 26), translate: `0px ${cardsIn * 500}px` }}>
          {PRODUCTS.map((p, i) => {
            const d = i - cardPos(frame);
            const focus = Math.max(0, 1 - Math.abs(d));
            return (
              <div
                key={p.name}
                style={{
                  position: "absolute",
                  left: 60,
                  top: H / 2 - CARD_H / 2 + d * STEP,
                  width: W - 120,
                  height: CARD_H,
                  borderRadius: 44,
                  backgroundColor: "#151816",
                  border: "2px solid #2c302d",
                  display: "flex",
                  alignItems: "center",
                  gap: 36,
                  padding: 44,
                  boxSizing: "border-box",
                  scale: String(0.88 + 0.12 * focus),
                  opacity: 0.35 + 0.65 * focus,
                }}
              >
                <Img src={staticFile(p.img)} style={{ width: 420, height: 420, objectFit: "contain", flexShrink: 0 }} />
                <div>
                  <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 82, lineHeight: 0.98, color: "#fff" }}>{p.name}</div>
                  <div style={{ fontFamily: UI_FONT, fontSize: 52, color: "#cfd1ca", marginTop: 22 }}>{p.price}</div>
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}

      {frame >= viewerAt && frame < unlockAt + 6 ? (
        <AbsoluteFill style={{ opacity: ci(frame, [unlockAt, unlockAt + 4], [1, 0]) }}>
          <div style={{ position: "absolute", inset: 0, filter: mblur((f) => viewPos(f) * W, frame, 0.1, 30) }}>
            {VIEWS.map((src, i) => (
              <Img
                key={src}
                src={staticFile(src)}
                style={{
                  position: "absolute",
                  width: 1480,
                  height: 740,
                  left: (W - 1480) / 2 + (i - viewPos(frame)) * W * 1.1,
                  top: 520,
                  maskImage: "radial-gradient(ellipse 50% 50% at 50% 50%, #000 62%, transparent 100%)",
                  scale: String(1 + 0.02 * Math.sin(frame / 9)),
                }}
              />
            ))}
          </div>
          {/* The viewer's controls: arrows alone. The right arrow presses on each beat. */}
          {[-1, 1].map((dir) => {
            const press = dir === 1 ? Math.max(ci((frame - viewerAt) % BEAT, [0, 2, 7], [0, 1, 0]) * (frame >= viewerAt + BEAT ? 1 : 0), 0) : 0;
            return (
              <div
                key={dir}
                style={{
                  position: "absolute",
                  left: W / 2 + dir * 110 - 70,
                  top: 1360,
                  width: 140,
                  height: 140,
                  borderRadius: "50%",
                  border: "3px solid #fff",
                  backgroundColor: `rgba(255,255,255,${press})`,
                  scale: String(1 - press * 0.1),
                  opacity: ci(frame, [viewerAt + 2, viewerAt + 8], [0, 1]),
                }}
              >
                <svg viewBox="0 0 24 24" width={140} height={140} style={{ scale: `${dir} 1` }}>
                  <path d="M10 7l5 5-5 5" fill="none" stroke={press > 0.5 ? "#000" : "#fff"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}

      {u >= 0 ? (
        <AbsoluteFill style={{ scale: String(ci(u, [0, 6], [2.6, 1], E.out)), filter: `blur(${ci(u, [0, 5], [26, 0])}px)` }}>
          <div style={{ position: "absolute", left: 0, top: H / 2 - gap, width: W, height: gap * 2, overflow: "hidden" }}>
            <OffthreadVideo
              src={staticFile("nexg-hero.mp4")}
              trimBefore={Math.round(8.2 * 30)}
              muted
              style={{ position: "absolute", left: (W - 2600) / 2, top: gap - 550, width: 2600, height: 1100, objectFit: "cover", scale: String(1 + u * 0.004) }}
            />
          </div>
          {half(true)}
          {half(false)}
        </AbsoluteFill>
      ) : null}

      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: ci(frame, [0, 7], [1, 0]) }} />
    </AbsoluteFill>
  );
};
