import { defaultTheme } from "./default";
import { himachalTheme } from "./himachal";
import { keralaTheme } from "./kerala";
import { maharashtraTheme } from "./maharashtra";
import { rajasthanTheme } from "./rajasthan";
import type { StateThemeConfig, StateThemeId } from "./types";

export type { StateThemeConfig, StateThemeId };

export const STATE_THEMES: Record<StateThemeId, StateThemeConfig> = {
  default: defaultTheme,
  rajasthan: rajasthanTheme,
  maharashtra: maharashtraTheme,
  kerala: keralaTheme,
  himachal: himachalTheme,
};

export const STATE_THEME_LIST: readonly StateThemeConfig[] = [
  defaultTheme,
  maharashtraTheme,
  rajasthanTheme,
  keralaTheme,
  himachalTheme,
] as const;

export function getStateTheme(id: string | null | undefined): StateThemeConfig {
  if (id && id in STATE_THEMES) {
    return STATE_THEMES[id as StateThemeId];
  }
  return defaultTheme;
}
