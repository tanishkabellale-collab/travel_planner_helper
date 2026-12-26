import { describe, expect, it } from "vitest";
import { translateMenuText } from "@/lib/providers/translation";

describe("Phase 4: Menu Lens demo dictionary fallback", () => {
  it("translates known dishes with allergen reminders and keeps halal unknown", () => {
    const res = translateMenuText("Misal Pav\nUnknown Mystery Dish");
    expect(res.provider).toBe("demo_dictionary");
    expect(res.disclaimer.toLowerCase()).toContain("confirm");

    const misal = res.items[0]!;
    expect(misal.veg).toBe("Yes");
    expect(misal.halal).toBe("Unknown");
    expect(misal.allergens.toLowerCase()).toContain("gluten");

    const unknown = res.items[1]!;
    expect(unknown.veg).toBe("Unknown");
    expect(unknown.spice).toBe("Unknown");
    expect(unknown.allergens.toLowerCase()).toContain("unknown");
  });
});
