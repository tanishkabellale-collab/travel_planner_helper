import type { StateThemeConfig } from "./types";

export const rajasthanTheme: StateThemeConfig = {
  id: "rajasthan",
  name: "Rajasthan",
  tagline: "Desert dunes, fort silhouette & amber dusk (scene next)",
  artDescription: "Sand dunes and amber sky (enabled after Maharashtra OK)",
  animationLabel: "Queued after Maharashtra OK",
  sceneReady: false,
  cssVars: {
    "--bg": "#110E0C",
    "--surface": "#1C1714",
    "--surface-raised": "#27201C",
    "--text": "#F4EFE6",
    "--muted": "#B5ACA3",
    "--accent": "#DF8F41",
    "--accent-hover": "#E89B4E",
    "--emergency": "#C0392B",
  },
  scene: {
    skyTop: "#1B1218",
    skyBottom: "#6B3A24",
    sunColor: "#F29E52",
    fogColor: "#281B18",
    terrainFar: "#2B1C16",
    terrainNear: "#3A261B",
  },
};
