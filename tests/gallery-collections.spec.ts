import { expect, test } from "@playwright/test";
import { works } from "../lib/works";

const objects = works.filter((work) => work.collection === "Playful Objects");
const artworks = works.filter((work) => work.collection !== "Playful Objects");

for (const width of [1440, 390]) {
  for (const layout of ["grid", "list"] as const) {
    test(`All works excludes boxes and Playful Objects restores both in ${layout} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      const models: string[] = [];
      page.on("request", (request) => {
        if (new URL(request.url()).pathname.endsWith(".glb")) models.push(request.url());
      });
      await page.addInitScript(() => { Math.random = () => 0; });
      await page.goto("/");
      if (layout === "list") await page.getByRole("button", { name: "List view", exact: true }).click();
      const links = page.locator(".work-card .work-image-link");
      const order = () => links.evaluateAll((elements) => elements.map((element) => element.getAttribute("href")));
      const heading = page.getByRole("heading", { name: /^Selected works/ });
      await expect(links).toHaveCount(artworks.length);
      await expect(heading).toHaveText(`Selected works (${artworks.length})`);
      expect((await order()).slice().sort()).toEqual(artworks.map((work) => `/works/${work.slug}`).sort());
      for (const work of objects) await expect(page.locator(`.work-card a[href="/works/${work.slug}"]`)).toHaveCount(0);
      const shuffled = [...works.slice(1), works[0]].filter((work) => work.collection !== "Playful Objects");
      await expect.poll(order).toEqual(shuffled.map((work) => `/works/${work.slug}`));
      const initialOrder = await order();
      await page.getByRole("button", { name: "Playful Objects", exact: true }).click();
      await expect(links).toHaveCount(2);
      await expect(heading).toHaveText("Selected works (2)");
      expect((await order()).slice().sort()).toEqual(objects.map((work) => `/works/${work.slug}`).sort());
      const objectOrder = await order();
      await page.getByRole("button", { name: layout === "grid" ? "List view" : "Grid view", exact: true }).click();
      expect(await order()).toEqual(objectOrder);
      await page.getByRole("button", { name: "All works", exact: true }).click();
      await expect(links).toHaveCount(artworks.length);
      await expect(heading).toHaveText(`Selected works (${artworks.length})`);
      expect(await order()).toEqual(initialOrder);
      for (const work of objects) await expect(page.locator(`.work-card a[href="/works/${work.slug}"]`)).toHaveCount(0);
      expect(models).toEqual([]);
    });
  }
}
