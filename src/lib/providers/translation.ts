/**
 * Translation adapter with a clearly labelled demo dictionary fallback.
 * Bhashini API is NOT configured in Phase 4 (requires API approval & key).
 */
export interface DishInfo {
  dish: string;
  translation: string;
  explanation: string;
  veg: "Yes" | "No" | "Unknown";
  jainOption: "Usually possible — ask" | "No" | "Unknown";
  halal: "Unknown";
  spice: "Mild" | "Medium" | "Spicy" | "Unknown";
  allergens: string;
}

const DEMO_DISHES: Record<string, Omit<DishInfo, "dish">> = {
  "misal pav": {
    translation: "Spicy sprouted-bean curry with bread rolls",
    explanation: "Classic Pune breakfast/lunch made with moth-bean sprouts, spicy gravy (tarri), crunchy farsan, and soft pav.",
    veg: "Yes",
    jainOption: "Unknown",
    halal: "Unknown",
    spice: "Spicy",
    allergens: "Gluten (pav), possible peanuts/farsan nuts — confirm with restaurant.",
  },
  poha: {
    translation: "Flattened rice breakfast dish",
    explanation: "Steamed flattened rice tempered with mustard seeds, turmeric, onions, green chilli, and lemon.",
    veg: "Yes",
    jainOption: "Usually possible — ask",
    halal: "Unknown",
    spice: "Mild",
    allergens: "Often topped with peanuts — confirm with restaurant.",
  },
  "puran poli": {
    translation: "Sweet stuffed flatbread",
    explanation: "Traditional Maharashtrian wheat flatbread stuffed with sweet chana dal and jaggery filling, often served with ghee.",
    veg: "Yes",
    jainOption: "Usually possible — ask",
    halal: "Unknown",
    spice: "Mild",
    allergens: "Gluten (wheat), dairy (ghee) — confirm with restaurant.",
  },
  "sabudana khichdi": {
    translation: "Tapioca pearl stir-fry",
    explanation: "Soaked tapioca pearls cooked with crushed peanuts, potatoes, and cumin.",
    veg: "Yes",
    jainOption: "Unknown",
    halal: "Unknown",
    spice: "Mild",
    allergens: "Contains peanuts — confirm with restaurant.",
  },
  "masala dosa": {
    translation: "Crisp fermented crepe with spiced potato",
    explanation: "Rice-and-lentil crepe filled with turmeric potato mash, served with coconut chutney and sambar.",
    veg: "Yes",
    jainOption: "Unknown",
    halal: "Unknown",
    spice: "Medium",
    allergens: "Check chutney/ghee/dairy and lentil cross-contact with restaurant.",
  },
  "paneer tikka": {
    translation: "Grilled spiced cottage cheese cubes",
    explanation: "Cubes of Indian cottage cheese marinated in spiced yogurt and roasted in a tandoor.",
    veg: "Yes",
    jainOption: "Usually possible — ask",
    halal: "Unknown",
    spice: "Medium",
    allergens: "Dairy (paneer, yogurt) — confirm with restaurant.",
  },
  "dal khichdi": {
    translation: "Comforting lentil and rice porridge",
    explanation: "Soft-cooked rice and yellow lentils with mild cumin tempering; gentle for sensitive stomachs.",
    veg: "Yes",
    jainOption: "Usually possible — ask",
    halal: "Unknown",
    spice: "Mild",
    allergens: "Check for ghee (dairy) and asafoetida (often mixed with wheat flour).",
  },
};

export interface MenuTranslationResponse {
  provider: "demo_dictionary" | "bhashini";
  disclaimer: string;
  items: DishInfo[];
}

export function translateMenuText(rawText: string): MenuTranslationResponse {
  const lines = rawText
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  const items: DishInfo[] = lines.map((line) => {
    const key = line.toLowerCase();
    const exact = DEMO_DISHES[key];
    const partial =
      exact ??
      Object.entries(DEMO_DISHES).find(([k]) => key.includes(k))?.[1];

    if (partial) {
      return { dish: line, ...partial };
    }

    return {
      dish: line,
      translation: "Translation unavailable in demo dictionary",
      explanation:
        "No verified entry found offline. Connect Bhashini (Phase 4+ config) or ask restaurant staff directly.",
      veg: "Unknown",
      jainOption: "Unknown",
      halal: "Unknown",
      spice: "Unknown",
      allergens: "Unknown — always confirm ingredients and allergies with the restaurant.",
    };
  });

  return {
    provider: "demo_dictionary",
    disclaimer:
      "Demo dictionary fallback — always confirm veg/Jain/halal status, spice level, and allergens directly with the restaurant.",
    items,
  };
}
