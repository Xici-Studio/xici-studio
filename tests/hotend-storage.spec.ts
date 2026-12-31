import { expect, test } from "@playwright/test";
import { getWork, works } from "../lib/works";

const slug = "bambu-hotend-storage";
const route = `/works/${slug}`;
const title = "Bambu Lab H3C/P3C Hotend Storage";
const description = "Pikachu and Eevee are keeping your hotends company. A little less searching, a little more printing.";

test("hotend storage has its own product route", async ({ page }) => {
  const response = await page.goto(route);
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText(title);
  await expect(page.locator(".product-subject")).toHaveText("Tool Storage");
  await expect(page.locator(".product-description")).toHaveText(description);
  await expect(page.locator(".specifications")).toContainText("3D-printed storage box");
  await expect(page.locator(".specifications")).toContainText("PLA filament");
  await expect(page.locator(".specifications")).toContainText("2.99 × 3.07 × 1.16″ (approximate, model-derived)");
  await expect(page.locator(".product-layout")).not.toContainText(/Print sizes|relief|frame|artwork|\$|in stock|compatible with/i);
  const image = page.locator(".product-photo img");
  await expect(image).toHaveAttribute("src", /bambu-hotend-storage\.jpg/);
  await expect(image).toHaveAttribute("alt", "Orange console-inspired hotend storage box with Pikachu and Eevee on the lid");
  await expect(image).toHaveCSS("object-fit", "contain");
  await expect(page.getByText("Display image of the hotend storage box.", { exact: true })).toBeVisible();
});

test("hotend catalog preserves approved object facts without pricing", () => {
  const work = getWork(slug);
  expect(work).toMatchObject({
    slug, title, description,
    kind: "object",
    textureMode: "embedded-photo",
    interiorLidNode: "Lid",
    subject: "Tool Storage",
    collection: "Playful Objects",
    material: "PLA filament",
    dimensions: "2.99 × 3.07 × 1.16″ (approximate, model-derived)",
    image: "/images/bambu-hotend-storage.jpg",
    photo: { width: 1280, height: 960, crop: [0, 0, 1280, 960], caption: "Display image of the hotend storage box." },
    sizes: [],
  });
  expect(work?.alt).toMatch(/orange.*console.*Pikachu.*Eevee/i);
  expect(work?.pricesUsd).toBeUndefined();
  expect(works.filter((entry) => entry.collection === "Playful Objects")).toHaveLength(2);
  expect(works.filter((entry) => entry.collection === "Pokémon")).not.toContainEqual(work);
});

for (const width of [1440, 390]) {
  test(`hotend photo and both object cards remain whole at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const models: string[] = [];
    page.on("request", (request) => { if (request.url().endsWith(".glb")) models.push(request.url()); });
    await page.goto("/");
    if (width === 390) await page.getByRole("button", { name: "List view", exact: true }).click();
    await page.getByRole("button", { name: "Playful Objects", exact: true }).click();
    await expect(page.locator(".work-card")).toHaveCount(2);
    for (const work of works.filter((entry) => entry.collection === "Playful Objects")) {
      const card = page.locator(".work-card").filter({ has: page.getByRole("heading", { name: work.title, exact: true }) });
      await expect(card.locator("img")).toHaveCSS("object-fit", "contain");
    }
    await page.getByRole("link", { name: `View ${title}`, exact: true }).click();
    const image = page.locator(".product-photo img");
    await expect(image).toHaveCSS("object-fit", "contain");
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const bounds = await page.locator(".product-photo").boundingBox();
    expect(bounds!.width / bounds!.height).toBeCloseTo(4 / 3, 1);
    expect(models).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/");
    await page.getByRole("button", { name: "Pokémon", exact: true }).click();
    await expect(page.getByRole("link", { name: `View ${title}`, exact: true })).toHaveCount(0);
  });

  test(`hotend interior hides the actual yellow lid and restores it at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // Embedded lid colors must not depend on fetching/projecting the display image.
    const externalPhotos: string[] = [];
    await page.route("**/images/bambu-hotend-storage.jpg", (request) => {
      externalPhotos.push(request.request().url());
      return request.fulfill({ status: 503, body: "Embedded textures only" });
    });
    await page.goto(`${route}?view=3d`);
    const toggle = page.getByRole("button", { name: "Show inside", exact: true });
    await expect(toggle).toBeVisible({ timeout: 60_000 });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    const canvas = page.locator("canvas");
    const shot = async () => {
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      return canvas.screenshot();
    };
    const compare = async (first: Buffer, second: Buffer) => page.evaluate(async ([a, b]) => {
      const pixels = async (source: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${source}`;
        await image.decode();
        const surface = document.createElement("canvas");
        surface.width = image.width; surface.height = image.height;
        const context = surface.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, surface.width, surface.height).data;
      };
      const [left, right] = await Promise.all([pixels(a), pixels(b)]);
      let delta = 0, beforeYellow = 0, afterYellow = 0;
      for (let i = 0; i < left.length; i += 4) {
        // Distinguish yellow lid art from the orange body, not just warm pixels.
        if (left[i] > 150 && left[i + 1] > left[i] * 0.75 && left[i + 2] < left[i + 1] * 0.6) beforeYellow++;
        if (right[i] > 150 && right[i + 1] > right[i] * 0.75 && right[i + 2] < right[i + 1] * 0.6) afterYellow++;
        for (let channel = 0; channel < 4; channel++) delta += Math.abs(left[i + channel] - right[i + channel]);
      }
      return { difference: delta / left.length, beforeYellow, afterYellow };
    }, [first.toString("base64"), second.toString("base64")]);
    const closed = await shot();
    await toggle.click();
    const showLid = page.getByRole("button", { name: "Show lid", exact: true });
    await expect(showLid).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Interior layout from the model; tools are not included.", { exact: true })).toBeVisible();
    const inside = await shot();
    const changed = await compare(closed, inside);
    expect(changed.difference).toBeGreaterThan(2);
    expect(changed.beforeYellow).toBeGreaterThan(100);
    expect(changed.afterYellow).toBeLessThan(changed.beforeYellow * 0.1);
    await canvas.focus();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: "Reset view", exact: true }).click();
    await expect(showLid).toHaveAttribute("aria-pressed", "true");
    expect((await compare(inside, await shot())).difference).toBeLessThan(0.5);
    await showLid.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect((await compare(closed, await shot())).difference).toBeLessThan(0.5);
    expect(externalPhotos).toEqual([]);
    await page.unroute("**/images/bambu-hotend-storage.jpg");
    await page.getByRole("tab", { name: "The object", exact: true }).click();
    await page.getByRole("tab", { name: "Explore in 3D", exact: true }).click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false", { timeout: 60_000 });
    expect((await compare(closed, await shot())).difference).toBeLessThan(0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
