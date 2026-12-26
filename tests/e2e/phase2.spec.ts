import { expect, test } from "@playwright/test";

test.describe("Travelerly Phase 2 checks", () => {
  test("home scroll journey renders 6 stops, switches state theme, and toggles animations off", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Six stops to travel with confidence" })
    ).toBeVisible();
    await expect(page.getByText("Stop 1 of 6")).toBeVisible();
    await expect(page.getByText("Stop 6 of 6")).toBeVisible();

    // Switch to Rajasthan theme
    await page.getByRole("button", { name: /Rajasthan/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "rajasthan");

    // Toggle animations off
    await page.getByRole("button", { name: /Animations: On/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-animations", "off");
  });

  test("reduced motion disables animated theme art", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-animations", "off");
  });

  test("accessibility explorer excludes unknown door width entries", async ({
    page,
  }) => {
    await page.goto("/accessibility");
    await expect(
      page.getByRole("heading", { name: "Accessibility Explorer" })
    ).toBeVisible();

    await page.getByLabel(/Minimum door width/).selectOption("90");
    await expect(page.getByText("Wada Heritage Library (Demo)")).toBeVisible();
    await expect(
      page.getByText("Aundh Step-Free Community Hall (Demo)")
    ).toBeVisible();
    await expect(page.getByText("Deccan Courtyard Cafe (Demo)")).toHaveCount(0);
  });

  test("save and remove place persists in profile", async ({ page }) => {
    await page.goto("/explore?q=Banyan%20Care");
    await expect(page.getByText("1 place found")).toBeVisible();
    const card = page
      .locator("article")
      .filter({ hasText: "Banyan Care Clinic (Demo)" })
      .first();

    await card.getByRole("button", { name: /Save Banyan Care Clinic/ }).click();
    await expect(
      card.getByRole("button", { name: /Remove Banyan Care Clinic.*from saved/ })
    ).toBeVisible();

    await page.goto("/profile");
    await expect(page.getByText("Banyan Care Clinic (Demo)").first()).toBeVisible();

    await page.goto("/explore?q=Banyan%20Care");
    await expect(page.getByText("1 place found")).toBeVisible();
    const cardAgain = page
      .locator("article")
      .filter({ hasText: "Banyan Care Clinic (Demo)" })
      .first();
    await cardAgain
      .getByRole("button", { name: /Remove Banyan Care Clinic.*from saved/ })
      .click();
    await expect(
      cardAgain.getByRole("button", { name: /Save Banyan Care Clinic/ })
    ).toBeVisible();
  });

  test("layout has no horizontal overflow at 360px, 768px, and 1440px", async ({
    page,
  }) => {
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const overflowHome = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflowHome, `home overflow at ${width}px`).toBe(false);

      await page.goto("/accessibility");
      const overflowAccess = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflowAccess, `accessibility overflow at ${width}px`).toBe(false);
    }
  });
});
