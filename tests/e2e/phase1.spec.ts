import { expect, test } from "@playwright/test";

test.describe("Travelerly Phase 1 core journeys", () => {
  test("search, filter, report a change, approve in admin, and verify update on explore", async ({
    page,
  }) => {
    // 1. Open Explore Pune
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: "Explore Pune" })
    ).toBeVisible();

    // 2. Search for Deccan Courtyard Cafe and wait for filtered results
    const searchBox = page.getByLabel("Search places in Pune");
    await searchBox.fill("Deccan Courtyard");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("1 place found")).toBeVisible();
    const cafeCard = page
      .locator("article")
      .filter({ hasText: "Deccan Courtyard Cafe (Demo)" })
      .first();
    await expect(cafeCard).toBeVisible();

    // 3. Open Report a change dialog directly from Deccan Courtyard Cafe card
    await cafeCard.getByRole("button", { name: "Report a change" }).click();
    await expect(
      page.getByRole("heading", { name: "Report a change" })
    ).toBeVisible();

    // 4. Submit updated WiFi download speed (18 Mbps)
    await page.getByLabel("Which fact needs updating?").selectOption("download_mbps");
    await page.getByLabel(/New observed value/).fill("18");
    await page
      .getByLabel(/Short note/)
      .fill("E2E verification check — speed measured at 18 Mbps.");
    await page.getByRole("button", { name: "Submit report" }).click();
    await expect(page.getByText("Report sent for review")).toBeVisible();

    // Close dialog
    await page.getByRole("button", { name: "Close" }).click();

    // 5. Public value MUST still show 42 Mbps before approval
    await expect(page.getByText("42 Mbps").first()).toBeVisible();

    // 6. Navigate to Admin Queue and approve the pending report
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Admin verification queue" })
    ).toBeVisible();
    const reportCard = page
      .locator("article")
      .filter({ hasText: "Deccan Courtyard Cafe (Demo)" })
      .first();
    await expect(reportCard).toBeVisible();
    await expect(reportCard.getByText("18 Mbps", { exact: true })).toBeVisible();

    await reportCard.getByRole("button", { name: /Approve & verify/ }).click();
    await expect(page.getByText(/Report approved/)).toBeVisible();

    // 7. Return to Explore and verify the updated fact is now live (18 Mbps)
    await page.goto("/explore?q=Deccan%20Courtyard");
    await expect(page.getByText("18 Mbps").first()).toBeVisible();
  });

  test("emergency page loads directly with tap-to-call links and no horizontal overflow at 360px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/emergency");

    for (const num of ["112", "181", "1363", "139"]) {
      await expect(page.locator(`a[href="tel:${num}"]`)).toBeVisible();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });

  test("explore has no horizontal overflow at 360px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: "Explore Pune" })
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });
});
