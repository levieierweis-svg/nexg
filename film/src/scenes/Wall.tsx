import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { H, W } from "../config";
import { ci, E, heroSrc, rand } from "../lib";

const COLS = 5;
const ROWS = 9;
const TW = 372;
const TH = 208;
const GAP = 14;
const STILLS = ["build-bmw-front-1920.webp", "build-bmw-side-1920.webp", "build-bmw-rear-1920.webp", "build-bmw-engine-1920.webp", "golf-build-front.webp", "golf-build-rear.webp"];

/** Drifting wall of hero-clip moments and build photos. `t` counts frames since the burst that creates it. */
export const Wall: React.FC<{ t: number }> = ({ t }) => {
  const tiles = [];
  const top = (H - ROWS * (TH + GAP)) / 2;
  for (let r = 0; r < ROWS; r++) {
    const drift = (r % 2 ? -1 : 1) * t * 2.2;
    for (let c = 0; c < COLS; c++) {
      const k = r * COLS + c;
      const gx = (W - COLS * (TW + GAP)) / 2 + c * (TW + GAP) + drift + (r % 2 ? 90 : -90);
      const gy = top + r * (TH + GAP);
      // Fly out from the centre of the frame, staggered by distance.
      const p = ci(t, [rand(k) * 4, 13 + rand(k) * 4], [0, 1], E.out);
      const x = W / 2 - TW / 2 + (gx - (W / 2 - TW / 2)) * p;
      const y = H / 2 - TH / 2 + (gy - (H / 2 - TH / 2)) * p;
      const still = k % 4 === 1;
      tiles.push(
        <div
          key={k}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: TW,
            height: TH,
            borderRadius: 12,
            overflow: "hidden",
            scale: String(0.15 + 0.85 * p),
            rotate: `${(1 - p) * (rand(k + 50) - 0.5) * 120}deg`,
            opacity: ci(t, [0, 3], [0, 1]),
            filter: `blur(${(1 - p) * 10}px)`,
            backgroundColor: "#111",
          }}
        >
          <Img
            src={still ? staticFile(STILLS[k % STILLS.length]) : heroSrc(rand(k + 9) * 19 + t / 30)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>,
      );
    }
  }
  return <AbsoluteFill>{tiles}</AbsoluteFill>;
};
