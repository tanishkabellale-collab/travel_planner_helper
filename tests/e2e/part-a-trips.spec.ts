import { expect, test } from "@playwright/test";

test("Part A #1: created trip persists on /trips page reload", async ({ page }) => {
  const title = `Reload Check Trip ${Date.now()}`;
  await page.goto("/trips");
  await page.getByLabel("Trip title").fill(title);
  await page.getByRole("button", { name: "Add trip" }).click();
  await expect(page.getByText(title)).toBeVisible();

  await page.reload();
  await expect(page.getByText(title)).toBeVisible();
});
