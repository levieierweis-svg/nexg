// Copies the storefront assets the film uses into public/ and extracts hero-clip frames.
import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const assets = join(here, "../../assets");
const pub = join(here, "../public");
mkdirSync(pub, { recursive: true });

const files = [
  "barlow-condensed.ttf",
  "nexg-hero.mp4",
  "build-bmw-front-1920.webp",
  "build-bmw-side-1920.webp",
  "build-bmw-rear-1920.webp",
  "build-bmw-engine-1920.webp",
  "golf-build-front.webp",
  "golf-build-side.webp",
  "golf-build-rear.webp",
  // Homepage-featured products only.
  "fymoto-catted.webp",
  "p-audi-rs3-carbon-intake-1.webp",
  "p-b58-titanium-charge-pipe-1.webp",
  "p-fk8-type-r-intercooler-kit-1.webp",
  "p-s58-front-mount-intakes-1.webp",
];
for (const f of files) cpSync(join(assets, f), join(pub, f));

const hero = join(pub, "hero");
if (existsSync(hero)) rmSync(hero, { recursive: true });
mkdirSync(hero);
execFileSync("ffmpeg", [
  "-v", "error", "-y", "-i", join(assets, "nexg-hero.mp4"),
  "-vf", "fps=15,scale=640:-2", "-q:v", "4", join(hero, "f_%04d.jpg"),
]);
console.log("public/ ready");
