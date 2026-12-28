import { expect, test } from "@playwright/test";
import { works } from "../lib/works";

for (const width of [1440, 390]) {
  test(`Pokémon prices match available sizes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    for (const work of works.filter((work) => work.collection === "Pokémon")) {
      await page.goto(`/works/${work.slug}`);
      const row = page.locator(".specifications > div").filter({ has: page.getByText("Print sizes", { exact: true }) });
      const expected = work.sizes.map((size) => {
        if (size === "9.45 × 11.81″") return `${size} — $40`;
        expect(size).toBe("6.93 × 8.66″");
        return `${size} — $25`;
      });
      await expect(row.locator("dd span")).toHaveText(expected);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.goto("/works/boba-by-the-bay");
    await expect(page.locator(".specifications")).not.toContainText("$");
    await expect(page.locator(".specifications")).toContainText("5 × 7″");
  });
}
