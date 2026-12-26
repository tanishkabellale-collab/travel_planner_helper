import type { StateThemeConfig } from "./types";

export const himachalTheme: StateThemeConfig = {
  id: "himachal",
  name: "Himachal Pradesh",
  tagline: "Snow peaks & glacier dusk (scene next)",
  artDescription: "Snowy ridges and soft snowfall (enabled after Maharashtra OK)",
  animationLabel: "Queued after Maharashtra OK",
  sceneReady: false,
  cssVars: {
    "--bg": "#0D1117",
    "--surface": "#151C26",
    "--surface-raised": "#1E2734",
    "--text": "#F4EFE6",
    "--muted": "#A6B2C2",
    "--accent": "#79B4D8",
    "--accent-hover": "#8AC2E3",
    "--emergency": "#C0392B",
  },
  scene: {
    skyTop: "#0B1424",
    skyBottom: "#2E4764",
    sunColor: "#D8E7F5",
    fogColor: "#1A2535",
    terrainFar: "#1C2736",
    terrainNear: "#263345",
  },
};
