import { expect, test, type Page } from "@playwright/test";
import { works } from "../lib/works";

const allWorks = works.filter((work) => work.collection !== "Playful Objects");

test("gallery shuffles fresh visits but stays stable while browsing", async ({ page }) => {
  // Vercel serves this analytics endpoint only in deployment, not next start.
  await page.route("**/_vercel/insights/script.js", (route) => route.fulfill({
    contentType: "application/javascript",
    body: "",
  }));
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${message.text()} (${message.location().url})`);
  });
  await page.addInitScript(() => {
    const random = new URL(location.href).searchParams.get("testRandom");
    if (random !== null) Math.random = () => Number(random);
  });
  const links = page.locator(".work-card .work-image-link");
  const order = () => links.evaluateAll((elements) => elements.map((element) => element.getAttribute("href")));
  const urls = works.map((work) => `/works/${work.slug}`);
  // Shuffle the complete catalog first, then apply the default collection filter.
  const shuffled = [...urls.slice(1), urls[0]];
  const eligible = (url: string) => allWorks.some((work) => `/works/${work.slug}` === url);
  const shuffledAllWorks = shuffled.filter(eligible);
  await page.goto("/?testRandom=0");
  await expect.poll(order).toEqual(shuffledAllWorks);
  await page.getByRole("button", { name: "List view", exact: true }).click();
  expect(await order()).toEqual(shuffledAllWorks);
  await page.getByRole("button", { name: "Pokémon", exact: true }).click();
  const pokemon = shuffled.filter((url) => works.find((work) => `/works/${work.slug}` === url)?.collection === "Pokémon");
  await expect.poll(order).toEqual(pokemon);
  await page.getByRole("button", { name: "Pet Portraits", exact: true }).click();
  await expect.poll(order).toEqual(["/works/boba-by-the-bay"]);
  await expect(page.locator("#work-heading")).toHaveText("Selected works (1)");
  await page.getByRole("button", { name: "Playful Objects", exact: true }).click();
  const objects = shuffled.filter((url) => !eligible(url));
  await expect.poll(order).toEqual(objects);
  await page.getByRole("button", { name: "Grid view", exact: true }).click();
  expect(await order()).toEqual(objects);
  await page.getByRole("button", { name: "List view", exact: true }).click();
  expect(await order()).toEqual(objects);
  await page.getByRole("button", { name: "All works", exact: true }).click();
  await expect.poll(order).toEqual(shuffledAllWorks);
  await page.getByRole("button", { name: "Grid view", exact: true }).click();
  expect(await order()).toEqual(shuffledAllWorks);
  await page.goto("/?testRandom=0.999999");
  await expect.poll(order).toEqual(urls.filter(eligible));
  await page.getByRole("button", { name: "Pokémon", exact: true }).click();
  await expect.poll(order).toEqual(works.filter((work) => work.collection === "Pokémon").map((work) => `/works/${work.slug}`));
  expect(errors).toEqual([]);
});

test("all print sizes use inches without changing available dimensions", async ({ page }) => {
  const large = "9.45 × 11.81″";
  const small = "6.93 × 8.66″";
  const expected: Record<string, string[]> = {
    "pikachu-portrait": [large, small],
    "eevee-portrait": [large, small],
    "the-little-scream": [large, small],
    "a-little-kitchen-chaos": [large, small],
    "a-snow-day": [large, small],
    "psyduck-office": [large, small],
    "ghost-bakery": [large, small],
    "winter-window": [large, small],
    "painting-tomorrow": [large],
    "boba-by-the-bay": ["5 × 7″"],
  };
  for (const work of works.filter((work) => work.kind !== "object")) {
    await page.goto(`/works/${work.slug}`);
    const sizes = page.locator(".specifications > div").filter({ has: page.getByText("Print sizes", { exact: true }) }).locator("dd span");
    await expect(sizes).toHaveText(expected[work.slug].map((size) =>
      work.collection === "Pokémon" ? `${size} — $${size === large ? 40 : 25}` : size,
    ));
    expect(work.sizes).toEqual(expected[work.slug]);
  }
});

test("gallery note keeps the space across its line break", async ({ page }) => {
  await page.goto("/");
  expect(await page.locator(".gallery-note h3").textContent()).toBe("There’s more to the surface.");
});

test("office copy preserves the supplied title and line breaks", async ({ page }) => {
  await page.goto("/works/psyduck-office");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("But It Worked On My Machine…");
  const paragraphs = page.locator(".product-description p");
  await expect(paragraphs).toHaveCount(2);
  expect(await paragraphs.first().innerText()).toBe("It’s 3 AM. Production is down.\nSlowpoke found the bug.\nPsyduck ran git blame.\nApparently, it was Psyduck. 🫠");
  await expect(paragraphs.last()).toHaveText("At least the rubber duck is listening.");
  await expect(paragraphs.first()).toHaveCSS("white-space", "pre-line");
});

for (const layout of ["grid", "list"] as const) {
  test(`Pet Portraits is a peer collection in ${layout} view`, async ({ page }) => {
    await page.goto("/");
    if (layout === "list") {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "List view", exact: true }).click();
    }
    const pets = page.getByRole("button", { name: "Pet Portraits", exact: true });
    await expect(pets).toBeVisible();
    await pets.click();
    await expect(pets).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".work-card")).toHaveCount(1);
    await expect(page.locator(".work-collection")).toHaveText("Pet Portraits");
    await page.getByRole("link", { name: "View Boba by the Bay", exact: true }).click();
    await expect(page.locator("h1")).toHaveText("Boba by the Bay");
    await expect(page.locator(".product-description")).toHaveText("A little gift I made for a friend, featuring Boba against the iconic Golden Gate Bridge. This piece turns a favorite memory into a one-of-a-kind keepsake.");
    await expect(page.locator(".specifications")).toContainText("5 × 7″");
    await expect(page.locator(".product-photo img")).toBeVisible();
    await page.goto("/");
    await page.getByRole("button", { name: "Pokémon", exact: true }).click();
    await expect(page.locator(".work-card")).toHaveCount(works.filter((work) => work.collection === "Pokémon").length);
    await expect(page.getByRole("link", { name: "View Boba by the Bay", exact: true })).toHaveCount(0);
  });
}

async function imageDifference(page: Page, first: Buffer, second: Buffer) {
  return page.evaluate(async ([a, b]) => {
    async function pixels(base64: string) {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    }
    const [left, right] = await Promise.all([pixels(a), pixels(b)]);
    if (left.length !== right.length) return Infinity;
    let difference = 0;
    for (let i = 0; i < left.length; i++) difference += Math.abs(left[i] - right[i]);
    return difference / left.length;
  }, [first.toString("base64"), second.toString("base64")]);
}


test("visitors can filter, change layout, open a print, and meet Xici", async ({
  page,
}) => {
  const models: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".glb")) models.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator(".work-card")).toHaveCount(allWorks.length);
  await page
    .getByRole("button", { name: "Pokémon", exact: true })
    .click();
  const pokemonWorks = works.filter((work) => work.collection === "Pokémon");
  await expect(page.locator(".work-card")).toHaveCount(pokemonWorks.length);
  await expect(page.locator(".work-collection")).toHaveText(pokemonWorks.map((work) => work.collection));
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator(".gallery-list")).toBeVisible();
  await page.getByRole("button", { name: "All works", exact: true }).click();
  await expect(page.locator(".work-card")).toHaveCount(allWorks.length);
  await page
    .getByRole("link", { name: "View Pikachu with Grey Felt Hat", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pikachu with Grey Felt Hat",
  );
  expect(models).toEqual([]); // The photograph and gallery do not load 3D assets.
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "About Xici" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Xici");
  await expect(page.locator(".about-portrait img")).toBeVisible();
  const socials = page.getByRole("navigation", { name: "Connect with Xici" });
  for (const [name, url] of [
    ["Instagram", "https://www.instagram.com/xici.art.studio/"],
    ["TikTok", "https://www.tiktok.com/@xici.art.studio"],
    ["YouTube", "https://www.youtube.com/@xici.art.studio"],
  ]) {
    await expect(socials.getByRole("link", { name, exact: true })).toHaveAttribute("href", url);
  }

});

for (const layout of ["grid", "list"] as const) {
  test(`gallery ${layout} 3D links open the viewer directly and survive refresh`, async ({ page }) => {
    if (layout === "list") await page.setViewportSize({ width: 320, height: 844 });
    const models: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(".glb")) models.push(request.url());
    });
    await page.goto("/");
    if (layout === "list") await page.getByRole("button", { name: "List view" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(models).toHaveLength(0);
    await page.getByRole("link", { name: "Explore Pikachu with Grey Felt Hat in 3D", exact: true }).click();
    await expect(page).toHaveURL(/\/works\/pikachu-portrait\?view=3d#artwork$/);
    const modelTab = page.getByRole("tab", { name: "Explore in 3D" });
    await expect(modelTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "Reset view", exact: true })).toBeVisible({ timeout: 60_000 });
    expect(models.some((url) => url.endsWith("/pikachu-portrait.glb"))).toBe(true);
    await page.reload();
    await expect(modelTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "Reset view", exact: true })).toBeVisible({ timeout: 60_000 });
    await page.getByRole("tab", { name: "The print", exact: true }).click();
    await expect(page).not.toHaveURL(/view=3d/);
    await expect(page.locator(".product-photo img")).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL("/");
  });
}

for (const work of works) {
  test(`the photo-textured print loads and rotates: ${work.slug}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/works/${work.slug}`);
    await page.getByRole("tab", { name: "Explore in 3D" }).click();
    await expect(page.getByRole("button", { name: "Reset view", exact: true })).toBeVisible({
      timeout: 60_000,
    });
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Surface", exact: true })).toHaveCount(0);
    await expect(page.getByRole("slider")).toHaveCount(0);
    await page.waitForTimeout(400);
    const initial = await canvas.screenshot();
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Canvas has no bounds");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2 + 20, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(600);
    const rotated = await canvas.screenshot();
    expect(await imageDifference(page, initial, rotated)).toBeGreaterThan(2);
    await page.getByRole("button", { name: "Reset view", exact: true }).click();
    await page.waitForTimeout(600);
    const reset = await canvas.screenshot();
    // Reset must return to the same camera, not just change the button state.
    expect(await imageDifference(page, initial, reset)).toBeLessThan(0.5);
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    await canvas.focus();
    await page.keyboard.press("ArrowLeft");
    await page.getByRole("tab", { name: work.kind === "object" ? "The object" : "The print", exact: true }).click();
    await expect(canvas).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("mobile gallery, artist page, and viewer controls fit the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/", "/about", "/works/pikachu-portrait"]) {
    await page.goto(route);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.getByRole("tab", { name: "Explore in 3D" }).click();
  await expect(page.getByRole("button", { name: "Reset view", exact: true })).toBeVisible({
    timeout: 60_000,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
});

test("a missing model offers a usable photo fallback", async ({ page }) => {
  await page.route("**/models/*.glb", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/works/pikachu-portrait");
  await page.getByRole("tab", { name: "Explore in 3D" }).click();
  await expect(page.locator(".viewer-error")).toContainText(
    "The 3D view couldn’t open",
  );
  await page
    .getByRole("button", { name: "Back to the print", exact: true })
    .click();
  await expect(page.locator(".product-photo img")).toBeVisible();
});

test("a missing color texture offers retry instead of an uncolored model", async ({ page }) => {
  await page.route("**/images/pikachu-portrait.jpg", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/works/pikachu-portrait");
  await page.getByRole("tab", { name: "Explore in 3D" }).click();
  await expect(page.locator(".viewer-error")).toBeVisible({ timeout: 60_000 });
  await page.unroute("**/images/pikachu-portrait.jpg");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reset view", exact: true }))
    .toBeVisible({ timeout: 60_000 });
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("unknown artwork has a real not-found response", async ({ page }) => {
  const response = await page.goto("/works/not-a-print");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("link", { name: "Back to the gallery" }),
  ).toBeVisible();
});
