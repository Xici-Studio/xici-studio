import { expect, test } from "@playwright/test";

const title = "Bambu Lab H3C/P3C Tool Head";
const route = "/works/bambu-tool-head";

test("tool storage has object specifications and no artwork or price claims", async ({ page }) => {
  await page.goto(route);
  await expect(page.locator("h1")).toHaveText(title);
  await expect(page.locator(".product-subject")).toHaveText("A Little Order · Tool Storage");
  await expect(page.locator(".product-description")).toContainText("Pikachu is ready for battle. Your tool heads are ready for their next print.");
  await expect(page.locator(".specifications")).toContainText("3D-printed storage box");
  await expect(page.locator(".specifications")).toContainText("10.39 × 5.20 × 1.90″");
  await expect(page.locator(".specifications")).toContainText("PLA filament");
  await expect(page.locator(".product-layout")).not.toContainText(/Print sizes|relief|frame|artwork|\$/i);
  await expect(page.getByRole("tab", { name: "The object", exact: true })).toBeVisible();
});

for (const mobile of [false, true]) {
  test(`Playful Objects stays isolated and uncropped in ${mobile ? "mobile list" : "grid"}`, async ({ page }) => {
    if (mobile) await page.setViewportSize({ width: 390, height: 844 });
    const models: string[] = [];
    page.on("request", (request) => { if (request.url().endsWith(".glb")) models.push(request.url()); });
    await page.goto("/");
    if (mobile) await page.getByRole("button", { name: "List view", exact: true }).click();
    await page.getByRole("button", { name: "Playful Objects", exact: true }).click();
    await expect(page.locator(".work-card")).toHaveCount(1);
    await expect(page.locator(".work-collection")).toHaveText("Playful Objects");
    const image = page.locator(".work-card img");
    await expect(image).toHaveCSS("object-fit", "contain");
    await expect(image).toHaveCSS("width", await image.locator("..").evaluate((el) => `${el.clientWidth}px`));
    await page.getByRole("link", { name: `View ${title}`, exact: true }).click();
    await expect(page.locator(".product-photo img")).toHaveCSS("object-fit", "contain");
    const bounds = await page.locator(".product-photo").boundingBox();
    expect(bounds!.width / bounds!.height).toBeCloseTo(4 / 3, 1);
    expect(models).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/");
    await page.getByRole("button", { name: "Pokémon", exact: true }).click();
    await expect(page.getByRole("link", { name: `View ${title}`, exact: true })).toHaveCount(0);
  });
}

test("desktop List view labels object and artwork media correctly", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("button", { name: "List view", exact: true }).click();
  const objectCard = page.locator(".work-card").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  await expect(objectCard.locator(".work-medium")).toBeVisible();
  await expect(objectCard.locator(".work-medium")).toHaveText("3D-printed storage box");
  const artworkCard = page.locator(".work-card").filter({ has: page.getByRole("heading", { name: "Pikachu with Grey Felt Hat", exact: true }) });
  await expect(artworkCard.locator(".work-medium")).toBeVisible();
  await expect(artworkCard.locator(".work-medium")).toHaveText("3D-printed relief");
});

test("object next-work thumbnail preserves the complete render", async ({ page }) => {
  await page.goto("/works/winter-window");
  await expect(page.locator(".next-work-photo")).toHaveAttribute("href", route);
  await expect(page.locator(".next-work-photo img")).toHaveCSS("object-fit", "contain");
});

test("object missing model offers photo fallback and retry", async ({ page }) => {
  await page.route("**/models/bambu-tool-head.glb", (request) => request.fulfill({ status: 503, body: "Unavailable" }));
  await page.goto(`${route}?view=3d`);
  await expect(page.locator(".viewer-error")).toBeVisible();
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.locator(".viewer-error")).toBeVisible();
  await page.getByRole("button", { name: "Back to the object", exact: true }).click();
  await expect(page.locator(".product-photo img")).toBeVisible();
});

test("direct object 3D uses embedded photo colors without external reprojection", async ({ page }) => {
  const externalPhotos: string[] = [];
  await page.route("**/images/bambu-tool-head.jpg", (request) => {
    externalPhotos.push(request.request().url());
    return request.fulfill({ status: 503, body: "Do not reproject the hero" });
  });
  await page.goto(`${route}?view=3d`);
  await expect(page.getByRole("button", { name: "Reset view", exact: true })).toBeVisible({ timeout: 60_000 });
  expect(externalPhotos).toEqual([]);
  const canvas = page.locator("canvas");
  await canvas.focus();
  const initial = await canvas.screenshot();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(150);
  expect((await canvas.screenshot()).equals(initial)).toBe(false);
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await page.waitForTimeout(150);
  const reset = await canvas.screenshot();
  const difference = await page.evaluate(async ([first, second]) => {
    async function pixels(source: string) {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const surface = document.createElement("canvas");
      surface.width = image.width;
      surface.height = image.height;
      const context = surface.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, surface.width, surface.height).data;
    }
    const [a, b] = await Promise.all([pixels(first), pixels(second)]);
    let difference = 0;
    let yellow = 0;
    for (let i = 0; i < a.length; i += 4) {
      // Photographed Pikachu and lettering should stay yellow, not relit white.
      if (a[i] > 150 && a[i + 1] > 100 && a[i + 2] < 100) yellow++;
      for (let channel = 0; channel < 4; channel++) difference += Math.abs(a[i + channel] - b[i + channel]);
    }
    return { average: difference / a.length, yellow };
  }, [initial.toString("base64"), reset.toString("base64")]);
  expect(difference.average).toBeLessThan(0.5);
  expect(difference.yellow).toBeGreaterThan(100);
  // Resizing after load must refit the actual object, not the portrait art bounds.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(canvas).toBeVisible();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.getByRole("tab", { name: "The object", exact: true }).click();
  await expect(canvas).toHaveCount(0);
});
