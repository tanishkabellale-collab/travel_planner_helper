export type MenuLensStateSlug =
  "maharashtra" | "assam" | "uttar-pradesh" | "rajasthan" | "himachal-pradesh" | "kerala";

export type MenuLensStateFilter = "all" | MenuLensStateSlug;

export interface MenuLensOfficialSource {
  id: number;
  slug: string;
  name: string;
  directoryKind: "food_safety_regulator" | "national_tourism_portal" | "state_cuisine_portal";
  statesCovered: MenuLensStateSlug[];
  sourceUrl: string;
  sourceType: "government" | "state-tourism";
  sourceSpecificity: "cuisine_page" | "root_portal";
  cuisineNotes: string;
  traditionalDishes: string[];
  isRestaurantMenu: false;
  menuPricesAvailable: false;
  allergenCertificationAvailable: false;
  nutritionDataAvailable: false;
  verifiedAt: string | null;
  dataStatus: "verified" | "unverified";
}

export const MENULENS_OFFICIAL_STATES: readonly {
  id: MenuLensStateFilter;
  label: string;
}[] = [
  { id: "all", label: "All States" },
  { id: "maharashtra", label: "Maharashtra" },
  { id: "assam", label: "Assam" },
  { id: "uttar-pradesh", label: "Uttar Pradesh" },
  { id: "rajasthan", label: "Rajasthan" },
  { id: "himachal-pradesh", label: "Himachal Pradesh" },
  { id: "kerala", label: "Kerala" },
];

export function filterVerifiedMenuLensSources(
  sources: readonly MenuLensOfficialSource[],
  state: MenuLensStateFilter = "all",
): MenuLensOfficialSource[] {
  return sources.filter((src) => {
    if (src.dataStatus !== "verified") return false;
    if (state === "all") return true;
    return src.statesCovered.includes(state);
  });
}
