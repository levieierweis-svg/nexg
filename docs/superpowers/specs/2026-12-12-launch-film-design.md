# NEXG launch film: design

## Intent

A 30-second vertical launch film for NEXG Performance, built entirely in code and rendered to MP4, to announce the store on Reels, TikTok and Shorts. It should feel premium and fast: black, bold white type, one red accent, cut to a 120 BPM beat.

## Goals

- One 1080×1920, 30 fps, 30.0 s MP4 (H.264 + AAC) with its own soundtrack.
- Every visual comes from the storefront: logo, colours, font, product photos, build photos, the hero clip, the car picker and product cards.
- Every cut and hit lands on the beat grid (120 BPM = one beat every 15 frames, 60 beats in total).
- Re-rendering with a different slogan or URL is a one-line change.

## Non-goals

- No landscape cut (may follow later as a separate job).
- No changes to the storefront, the theme or the build tools.
- No voiceover, no licensed music, no AI-generated imagery or video.

## Anti-goals

- Claims the site doesn't make. Copy on screen is taken from the storefront ("Why buy from us", the hero) and nothing is invented: no power figures, no fake before/after, no reviews.
- Products tagged `offroad-only` appearing anywhere in the film.
- Car-maker logos used as if NEXG were affiliated. Maker names appear as plain text only.
- Off-brand colour. Only black #000000, white #FFFFFF and Performance Red #FD0B0F, plus the greys of the material textures. Red is an accent, not a fill.

## Constraints

- Brand guide (`brand/Brand guide.md`): dark-background wordmark on black, clear space of half the G's height, original proportions, Barlow Condensed for headings.
- Only one video exists: `assets/nexg-hero.mp4` (1920×812, 19.3 s). It is wide, so in a vertical frame it is used cropped, in tiles, or inside type, never as a full-screen letterboxed strip.
- The cloud build machine has Node 22, ffmpeg and a pre-installed Chromium; npm is reachable.
- AGENTS.md: keep visible copy minimal.

## Approaches

1. **Remotion project (picked).** A small React project in `film/` where each scene is a component driven by the frame number, rendered to MP4 by Remotion using the pre-installed Chromium. Frame-accurate video, built-in sequencing, easing and motion-blur helpers, and a live preview. Costs an npm install and a `node_modules` folder (git-ignored). Remotion is free for individuals and companies of up to three people; a larger company needs a paid licence.
2. **Hand-rolled canvas page captured with Playwright.** No dependencies, but video frames must be pre-extracted, and sequencing, blur and audio muxing would all be written from scratch. More code to get the same result.
3. **CSS/GSAP page screen-recorded.** Quickest to sketch, but real-time capture drops frames, so beat sync and motion blur are unreliable.

Picked: 1, by the builder (the owner left the how open). It gives exact beat sync and a re-renderable source for the least custom code.

## Decisions made by the owner

- Format: 9:16 vertical.
- 16–19 s: the text becomes carbon fibre, titanium and stainless steel (not flowers, water and stone).
- Slogan: "Unlock your engine".
- End URL: a placeholder, `nexgperformance.com`, defined once so it can be swapped.

## Storyboard

Beats are numbered 1–60; beat n starts at (n−1)×0.5 s.

| Time | Beats | What happens |
| --- | --- | --- |
| 0–3 s | 1–6 | Black. N, E, X, G slam in one per beat, each in its own material: brushed steel N, carbon-weave E, heat-blued titanium X, gloss red G. Beat 5: they lock into the real wordmark and flash to flat white and red. Beat 6: the wordmark bursts into tiles that become a drifting video wall (hero-clip moments, BMW and Golf build photos, product shots). |
| 3–7 s | 7–14 | Camera punches through the wall in three fast zooms, one headline each: "100+ PARTS", "8 MAKES", "DIRECT FIT". Six category icons bounce in on the beat (downpipe, intake, charge pipe, intercooler, exhaust, cooling), drawn as simple white line icons. The camera dives through the round mouth of the intake icon. |
| 7–11 s | 15–22 | Product demo: product cards flick past with real names and prices (e.g. B58 Catted Downpipe A$699), then the car viewer turns the BMW build front → side → rear. The word "UNLOCK" fills the frame, splits top and bottom, and the hero footage shows through the gap. |
| 11–16 s | 23–32 | Key interaction: the "Find parts for your car" picker. A cursor picks "M340i · G20" and clicks "Show parts". A glowing red wave sweeps from the click. Behind it the frame is split in two halves (stacked, since the frame is tall): "EVERY PART" with a dense grid on one side, "FITS YOUR M340i" with only the matching parts on the other. The cards then spiral inward and collapse into the red G. |
| 16–19 s | 33–38 | "CARBON", "TITANIUM", "STEEL": white text that turns into the material it names. Then four dark tiles; two fingertips tap them on four consecutive beats (35–38), each tap flipping a tile to reveal a word: "MODEL", "CHASSIS", "BUILD DATE", "MATCHED". |
| 19–27 s | 39–54 | Four feature hits, four beats each, each with a different transition and a supporting visual: "GUARANTEED TO FIT" (shutter wipe), "SAME SPEC. LOWER PRICE." (slice), "1-YEAR WARRANTY" (spin zoom), "TRACKED WORLDWIDE" with "8–10 business days" (streak wipe). |
| 27–30 s | 55–60 | Black. "UNLOCK YOUR ENGINE" lands word by word, the wordmark assembles with a red sweep through the G, the URL fades up beneath. Hold on the last beat. |

Motion: ease-out-expo and spring easing throughout, motion blur on fast moves, whip and burst transitions between sections.

## Audio

Generated by a script in the project (no samples, no downloads) into one WAV that Remotion muxes in:

- 120 BPM groove: kick on every beat, clap on 2 and 4, off-beat hats, a sub bass line, building in layers across the sections and dropping out for the last bar.
- SFX tied to picture: whooshes on zooms and wipes, impacts on letter slams, a riser into the wave, a click and a "bloom" for the interaction, four tap ticks, a final hit and tail.

## Where it lives

- `film/`: the Remotion project (sources, audio script, README with the one render command).
- `film/out/nexg-launch-9x16.mp4`: the rendered film, committed.
- Assets are read from the repo's `assets/` and `brand/` rather than copied by hand (a small prepare step copies what the film needs into `film/public/`, git-ignored).
- `tools/build.py` and the theme are untouched; `film/` is not part of the storefront.

## Calls made by the builder (owner to check)

- **Which products appear.** Named products with prices are limited to the ones already featured on the homepage. Other product photos appear only as unlabelled tiles, and only from products that are neither `offroad-only` nor `price_is_placeholder`. The "EVERY PART" grid is a dense field of small abstract tiles, not individual product photos, so it does not depend on the unconfirmed batch.
- **Headline figures.** "100+ PARTS" restates the homepage's "Over 100"; "8 MAKES" counts the eight makes listed under "Shop by car". Both are in one constants file.
- **Fingertips** at beats 35–38 are drawn as two soft touch marks, not a photographed or generated hand.
- **Remotion licence.** Assumed the business is three people or fewer (free tier). If not, a company licence is needed or the build switches to approach 2.

## Left to the builder

- Exact timing inside each section, which hero-clip moments and which products appear (any that are not `offroad-only`), how the material textures and icons are drawn, the precise sound design, and the transition details.
- Verification: check frame count and duration with ffprobe, and review still frames from every section before calling it done.
