import type { StateThemeConfig } from "./types";

export const maharashtraTheme: StateThemeConfig = {
  id: "maharashtra",
  name: "Maharashtra",
  tagline: "Western Ghats basalt ridges, hill fort & monsoon dusk",
  artDescription: "Layered 3D Sahyadri terrain, hill fort, clouds, and warm low sun",
  animationLabel: "3D WebGL scene live",
  sceneReady: true,
  cssVars: {
    "--bg": "#0E1116",
    "--surface": "#171C24",
    "--surface-raised": "#1F2631",
    "--text": "#F4EFE6",
    "--muted": "#A8B0BC",
    "--accent": "#E2A83B",
    "--accent-hover": "#ECA92D",
    "--emergency": "#C0392B",
  },
  scene: {
    skyTop: "#0C1220",
    skyBottom: "#5A3628",
    sunColor: "#F2B65A",
    fogColor: "#1D202B",
    terrainFar: "#1A1E28",
    terrainNear: "#262221",
  },
};
