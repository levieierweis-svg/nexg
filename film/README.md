# NEXG launch film

A 30-second, 1080×1920 launch film built in code with [Remotion](https://www.remotion.dev). The finished file is `out/nexg-launch-9x16.mp4`.

## Re-render

```bash
npm install
```

```bash
npm run render
```

This copies the assets it needs from `../assets`, generates the soundtrack, and writes `out/nexg-launch-9x16.mp4`. It needs Node 22 and ffmpeg. `npm run dev` opens a live preview instead.

## Change the slogan or URL

Edit `SLOGAN` and `URL` at the top of `src/config.ts`, then render again. The URL is a placeholder until the domain is decided.

## What is where

- `src/config.ts`: all on-screen copy, colours and the beat grid (120 BPM, 15 frames per beat).
- `src/scenes/`: one file per section of the film, in order.
- `scripts/audio.mjs`: the soundtrack and sound effects, synthesised from scratch.
- `scripts/prepare.mjs`: copies storefront assets into `public/` (not committed).

Only homepage-featured products are named and priced. Remotion is free for teams of up to three people; a larger company needs a licence.
