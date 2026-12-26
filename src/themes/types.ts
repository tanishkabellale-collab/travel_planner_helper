export type StateThemeId =
  | "maharashtra"
  | "rajasthan"
  | "kerala"
  | "himachal"
  | "default";

export interface StateThemeConfig {
  id: StateThemeId;
  name: string;
  tagline: string;
  artDescription: string;
  animationLabel: string;
  sceneReady: boolean;
  cssVars: {
    "--bg": string;
    "--surface": string;
    "--surface-raised": string;
    "--text": string;
    "--muted": string;
    "--accent": string;
    "--accent-hover": string;
    "--emergency": string;
  };
  scene: {
    skyTop: string;
    skyBottom: string;
    sunColor: string;
    fogColor: string;
    terrainFar: string;
    terrainNear: string;
  };
}
