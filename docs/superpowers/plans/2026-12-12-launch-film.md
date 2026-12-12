# NEXG Launch Film Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render a 30.0 s, 1080×1920, 30 fps launch film with a code-generated 120 BPM soundtrack to `film/out/nexg-launch-9x16.mp4`.

**Architecture:** A Remotion project in `film/`. One composition, `Film`, sequences seven scene components on a beat grid (1 beat = 15 frames). A prepare script copies storefront assets into `film/public/` and extracts hero-clip frames; an audio script synthesises the soundtrack WAV.

**Tech Stack:** Remotion 4, React, TypeScript, Node scripts, ffmpeg, the pre-installed Chromium.

**Spec:** `docs/superpowers/specs/2026-12-12-launch-film-design.md`

## Global Constraints

- 1080×1920, 30 fps, 900 frames, H.264 + AAC.
- Colours: #000000, #FFFFFF, #FD0B0F, plus greys in material textures.
- Font: Barlow Condensed Bold from `assets/barlow-condensed.ttf`.
- On-screen copy only from the storefront. No `offroad-only` or `price_is_placeholder` product is named or priced, except the homepage-featured cards.
- Car-maker names as text only.
- `SLOGAN` and `URL` are single constants in `film/src/config.ts`.
- The theme, `tools/` and root HTML files are not touched.

## Review Focus

- Hero clip is 19.3 s: no tile or reveal may read past its last frame (wrap the frame index).
- Text must stay inside a 60 px safe margin at 1080 wide; the longest lines are "GUARANTEED" and "LOWER PRICE.".
- Audio must be exactly 30.0 s and must not clip (peak below 0 dBFS).
- Fresh checkout: `npm run prepare-assets` must recreate everything in `public/` from the repo.
- Changing `URL` to a longer domain must not overflow the end card (it scales to fit).

## Files

| File | Responsibility |
| --- | --- |
| `film/scripts/prepare.mjs` | Copy assets to `public/`, extract hero frames to `public/hero/` |
| `film/scripts/audio.mjs` | Synthesise `public/soundtrack.wav` |
| `film/src/config.ts` | Slogan, URL, colours, beat grid, product list |
| `film/src/lib.tsx` | Easing, clamp-interpolate, seeded random, blur helper, shared UI atoms (wordmark, icons, hero frame) |
| `film/src/scenes/S1Wordmark.tsx` … `S7End.tsx` | One scene each, as in the storyboard |
| `film/src/Film.tsx`, `film/src/Root.tsx` | Sequencing and registration |
| `film/README.md` | How to re-render |

## Tasks

### Task 1: Project, assets and audio

- [ ] Scaffold Remotion in `film/`, add `@remotion/fonts`, npm scripts `prepare-assets`, `audio`, `render`.
- [ ] `prepare.mjs`: copy font, logo, build photos, featured product photos; `ffmpeg` hero clip → `public/hero/f_%04d.jpg` at 15 fps, 640 px wide.
- [ ] `audio.mjs`: write a 44.1 kHz stereo WAV. Verify: `ffprobe` duration 30.000 s; `ffmpeg -af volumedetect` max_volume below 0 dB.
- [ ] Commit.

### Task 2: Scenes

- [ ] `config.ts`, `lib.tsx`, then scenes S1–S7 at these frame ranges: 0–90, 90–210, 210–330, 330–480, 480–570, 570–810, 810–900.
- [ ] Verify each scene with `npx remotion render Film <dir> --frames=…` stills and look at them.
- [ ] `npm run lint` passes. Commit.

### Task 3: Render and verify

- [ ] `npm run render`. Verify with `ffprobe`: 1080×1920, 900 frames, 30.0 s, audio stream present.
- [ ] Contact sheet of one frame per beat; fix anything off-brand, clipped or mistimed.
- [ ] Write `film/README.md`, commit the MP4, push.
