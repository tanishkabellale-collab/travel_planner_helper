export interface StateThemeConfig {
  id: string;
  name: string;
  label: string;
  surface: string;
  accent: string;
  status: "active" | "phase-2";
}

export const DEFAULT_THEME: StateThemeConfig = {
  id: "default",
  name: "Default Heritage",
  label: "Classic Heritage",
  surface: "#FBF1DC",
  accent: "#E2B04A",
  status: "active",
};

// Phase 2 will add full SVG scenes and motion configs per state.
export const STATE_THEMES: readonly StateThemeConfig[] = [
  DEFAULT_THEME,
  { id: "maharashtra", name: "Maharashtra", label: "Western Ghats", surface: "#FBF1DC", accent: "#E2B04A", status: "phase-2" },
  { id: "rajasthan", name: "Rajasthan", label: "Sand & Dunes", surface: "#FAF0DB", accent: "#D99A3B", status: "phase-2" },
  { id: "kerala", name: "Kerala", label: "Backwaters", surface: "#F4F6EE", accent: "#1F4D3A", status: "phase-2" },
  { id: "himachal", name: "Himachal Pradesh", label: "Snow Peaks", surface: "#F6F5F0", accent: "#4A6170", status: "phase-2" },
] as const;
