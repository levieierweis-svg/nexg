// The two lines most likely to change: edit here and re-render.
export const SLOGAN = "Unlock your engine";
export const URL = "nexgperformance.com";

export const FPS = 30;
export const BEAT = 15; // frames per beat at 120 BPM
export const W = 1080;
export const H = 1920;
export const DURATION = 60 * BEAT;

export const RED = "#FD0B0F";
export const WHITE = "#FFFFFF";
export const BLACK = "#000000";
export const FONT = "Barlow Condensed";
export const UI_FONT = "Helvetica, Arial, sans-serif";

// Headline figures: "Over 100" from the homepage hero; eight makes under "Shop by car".
export const HEADLINES: [string, string][] = [
  ["100+", "PARTS"],
  ["8", "MAKES"],
  ["DIRECT", "FIT"],
];

// Homepage-featured products, named and priced exactly as the homepage shows them.
export const PRODUCTS = [
  { name: "B58 Catted Downpipe", price: "A$699", img: "fymoto-catted.webp" },
  { name: "Audi RS3 Carbon Intake", price: "A$1,199", img: "p-audi-rs3-carbon-intake-1.webp" },
  { name: "B58 Titanium Charge Pipe", price: "A$549", img: "p-b58-titanium-charge-pipe-1.webp" },
  { name: "Civic Type R Intercooler Kit", price: "A$799", img: "p-fk8-type-r-intercooler-kit-1.webp" },
  { name: "S58 Front-Mount Intakes", price: "A$799", img: "p-s58-front-mount-intakes-1.webp" },
];

export const CATEGORIES = ["Downpipes", "Intakes", "Charge pipes", "Intercoolers", "Exhausts", "Cooling"];

export const PICKER_OPTIONS = ["M140i · F20 / F21", "M240i · F22 / F23", "340i · F30 / F31", "M340i · G20", "440i · F32 / F33 / F36"];
export const PICKED = 2;
export const PICKED_SHORT = "340i";

export const MATERIAL_WORDS = ["CARBON", "TITANIUM", "STEEL"] as const;
export const TAP_WORDS = ["MODEL", "CHASSIS", "BUILD DATE", "MATCHED"];

export const FEATURES: { lines: [string, string]; sub?: string }[] = [
  { lines: ["GUARANTEED", "TO FIT"] },
  { lines: ["SAME SPEC.", "LOWER PRICE."], sub: "SS304 · TITANIUM · 200-CELL" },
  { lines: ["1-YEAR", "WARRANTY"] },
  { lines: ["TRACKED", "WORLDWIDE"], sub: "8–10 BUSINESS DAYS" },
];

export const HERO_FRAMES = 289; // public/hero/f_0001.jpg…, 15 per second
