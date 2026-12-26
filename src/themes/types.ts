export type StateThemeId =
  | "default"
  | "rajasthan"
  | "maharashtra"
  | "kerala"
  | "himachal";

export interface StateThemeConfig {
  id: StateThemeId;
  name: string;
  tagline: string;
  artDescription: string;
  animationLabel: string;
  cssVars: {
    "--maroon": string;
    "--maroon-deep": string;
    "--gold": string;
    "--cream": string;
    "--card": string;
    "--green": string;
    "--green-hover": string;
    "--ink": string;
    "--ink-muted": string;
    "--amber": string;
    "--border": string;
    "--border-subtle": string;
  };
}
