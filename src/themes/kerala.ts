import type { StateThemeConfig } from "./types";

export const keralaTheme: StateThemeConfig = {
  id: "kerala",
  name: "Kerala",
  tagline: "Backwaters, palms & twilight sage (scene next)",
  artDescription: "Calm backwaters and houseboat (enabled after Maharashtra OK)",
  animationLabel: "Queued after Maharashtra OK",
  sceneReady: false,
  cssVars: {
    "--bg": "#0B1110",
    "--surface": "#141D1B",
    "--surface-raised": "#1C2825",
    "--text": "#F4EFE6",
    "--muted": "#A3B4AF",
    "--accent": "#58B992",
    "--accent-hover": "#67C7A1",
    "--emergency": "#C0392B",
  },
  scene: {
    skyTop: "#0B191B",
    skyBottom: "#284B47",
    sunColor: "#E8C57B",
    fogColor: "#142423",
    terrainFar: "#14221F",
    terrainNear: "#1A2E29",
  },
};
