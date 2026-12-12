import React, { useEffect, useState } from "react";
import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useDelayRender } from "remotion";
import { BEAT, FONT } from "./config";
import { S1Wordmark } from "./scenes/S1Wordmark";
import { S2Zoom } from "./scenes/S2Zoom";
import { S3Demo } from "./scenes/S3Demo";
import { S4Picker } from "./scenes/S4Picker";
import { S5Materials } from "./scenes/S5Materials";
import { S6Features } from "./scenes/S6Features";
import { S7End } from "./scenes/S7End";

/** Text is sized by measuring it, so nothing renders until the brand font is in. */
const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const { delayRender, continueRender } = useDelayRender();
  useEffect(() => {
    const handle = delayRender("font");
    loadFont({ family: FONT, url: staticFile("barlow-condensed.ttf"), weight: "700" }).then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [delayRender, continueRender]);
  return ready ? <>{children}</> : null;
};

// Scene boundaries in beats (0-based): each scene starts on a beat.
const SCENES: [React.FC, number, number][] = [
  [S1Wordmark, 0, 6],
  [S2Zoom, 6, 14],
  [S3Demo, 14, 22],
  [S4Picker, 22, 32],
  [S5Materials, 32, 38],
  [S6Features, 38, 54],
  [S7End, 54, 60],
];

export const Film: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
    <FontGate>
      {SCENES.map(([Scene, from, to]) => (
        <Sequence key={from} from={from * BEAT} durationInFrames={(to - from) * BEAT} name={Scene.name}>
          <Scene />
        </Sequence>
      ))}
    </FontGate>
    <Html5Audio src={staticFile("soundtrack.wav")} />
  </AbsoluteFill>
);
