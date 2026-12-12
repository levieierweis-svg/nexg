import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

// Use an already-installed Chromium when there is one (cloud sessions cannot download Remotion's).
const browser = process.env.REMOTION_BROWSER ?? "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(browser)) {
  Config.setBrowserExecutable(browser);
}
