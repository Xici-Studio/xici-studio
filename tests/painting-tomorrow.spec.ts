import { expect, test } from "@playwright/test";
import { works, getWork } from "../lib/works";
import * as THREE from "three";
import { applyPhotoTexture } from "../lib/photo-texture";
import { execFileSync } from "node:child_process";

test("Painting Tomorrow projection samples only the inner artwork corners", () => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([
    0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1,
  ], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
  const front = new THREE.MeshBasicMaterial();
  const back = new THREE.MeshBasicMaterial();
  try {
    applyPhotoTexture(mesh, new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1)), "painting-tomorrow", front, back);
    const uv = geometry.getAttribute("uv");
    const corners = [[211, 260], [743, 260], [743, 919], [211, 919]];
    for (const [index, [x, y]] of corners.entries()) {
      expect(uv.getX(index)).toBeCloseTo(x / 955, 6);
      expect(uv.getY(index)).toBeCloseTo(1 - y / 1280, 6);
    }
  } finally {
    geometry.dispose();
    front.dispose();
    back.dispose();
  }
});

test("Painting Tomorrow converter maps to the exact supplied manufacturing filename", () => {
  // Parse only the converter's data literal; never load a manufacturing file or run conversion.
  const output = execFileSync("python3", ["-c", [
    "import ast, json, pathlib",
    "tree = ast.parse(pathlib.Path('scripts/convert-models.py').read_text())",
    "sources = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'SOURCES' for t in n.targets))",
    "print(json.dumps(sources.get('painting-tomorrow')))",
  ].join("\n")], { encoding: "utf8" });
  expect(JSON.parse(output)).toBe("painting-tomorrow.3mf");
});

const paragraphs = [
  "Overlooking San Francisco, an artist and her little companion watch as a monochromatic world comes to life through the strokes of her paintbrush.",
  "Color flows across the sky, breathes life into the city, and transforms the ordinary into something extraordinary. Yet some corners remain untouched, holding space for possibilities still waiting to be discovered.",
  "Painting Tomorrow is a reflection on imagination, creativity, and the quiet beauty of becoming. A reminder that the future is not something we simply wait for, but something we have the freedom to create, one brushstroke at a time.",
];
const frontSource = "/images/painting-tomorrow-display-5e2af66f5b75.jpg";
const frontCaption = "Artwork photographed from the finished print, shown in a display mockup.";
const angleCaption = "45° rendered view from the 3D model, with colors from the photographed print.";

function source(src: string) {
  return new URL(src, "http://localhost:3100").searchParams.get("url") ?? src;
}

test("Painting Tomorrow catalog preserves approved copy, large-only unpriced availability and collection order", () => {
  const work = getWork("painting-tomorrow");
  expect(work).toBeDefined();
  expect(work).toMatchObject({
    title: "Painting Tomorrow", subject: "Making Tomorrow", collection: "Making Tomorrow",
    description: paragraphs.join("\n\n"), image: frontSource,
    photo: { width: 955, height: 1280, crop: [125, 150, 704, 880], caption: frontCaption },
    sizes: ["9.45 × 11.81″"],
  });
  expect(work!.pricesUsd).toBeUndefined();
  expect(work!.kind).toBeUndefined();
  expect([...new Set(works.map((item) => item.collection))]).toEqual([
    "Pokémon", "Making Tomorrow", "Pet Portraits", "Playful Objects",
  ]);
  const index = works.findIndex((item) => item.slug === "painting-tomorrow");
  expect(works[index - 1].slug).toBe("psyduck-office");
  expect(works[index + 1].slug).toBe("boba-by-the-bay");
  expect(work!.photo.additionalViews).toEqual([{
    src: "/images/painting-tomorrow-angle45.jpg", width: 1200, height: 1500,
    label: "45° view", caption: angleCaption,
    alt: "45° rendered view of Painting Tomorrow, with colors from the photographed print",
  }]);
});

test("Painting Tomorrow direct route shows exact approved paragraphs and no invented price or small size", async ({ page }) => {
  const response = await page.goto("/works/painting-tomorrow");
  expect(response!.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Painting Tomorrow");
  await expect(page.locator(".product-subject")).toHaveText("Making Tomorrow");
  await expect(page.locator(".product-copy .eyebrow")).toHaveText("Making Tomorrow");
  await expect(page.locator(".product-description p")).toHaveText(paragraphs);
  const sizes = page.locator(".specifications > div").filter({ has: page.getByText("Print sizes", { exact: true }) }).locator("dd span");
  await expect(sizes).toHaveText(["9.45 × 11.81″"]);
  await expect(page.locator(".specifications")).not.toContainText("6.93");
  await expect(page.locator(".product-copy")).not.toContainText("$");
  await expect(page.locator(".media-caption")).toHaveText(frontCaption);
  expect(source((await page.locator(".product-photo img").getAttribute("src"))!)).toBe(frontSource);
});

for (const width of [1440, 390]) {
  for (const layout of ["grid", "list"] as const) {
    test(`Making Tomorrow is the next peer tab after Pokémon in ${layout} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/");
      if (layout === "list") await page.getByRole("button", { name: "List view", exact: true }).click();
      await expect(page.locator(".filters button")).toHaveText([
        "All works", "Pokémon", "Making Tomorrow", "Pet Portraits", "Playful Objects",
      ]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const tomorrow = page.getByRole("button", { name: "Making Tomorrow", exact: true });
      await tomorrow.click();
      await expect(tomorrow).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".work-card")).toHaveCount(1);
      await expect(page.locator(".work-collection")).toHaveText("Making Tomorrow");
      await expect(page.locator(".work-card .work-image-link")).toHaveAttribute("href", "/works/painting-tomorrow");
      await page.getByRole("button", { name: "Pokémon", exact: true }).click();
      await expect(page.locator(".work-card")).toHaveCount(works.filter((work) => work.collection === "Pokémon").length);
      await expect(page.locator('.work-card a[href="/works/painting-tomorrow"]')).toHaveCount(0);
      await page.getByRole("button", { name: "All works", exact: true }).click();
      await expect(page.locator(".work-card")).toHaveCount(works.filter((work) => work.kind !== "object").length);
      await expect(page.locator('.work-card .work-image-link[href="/works/painting-tomorrow"]')).toBeVisible();
      for (const object of works.filter((work) => work.kind === "object")) {
        await expect(page.locator(`.work-card a[href="/works/${object.slug}"]`)).toHaveCount(0);
      }
    });
  }
}

test("Painting Tomorrow static angle restores the original mockup without loading a model", async ({ page }) => {
  const models: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith(".glb")) models.push(request.url());
  });
  await page.goto("/works/painting-tomorrow");
  const image = page.locator(".product-photo img");
  const originalStyle = await image.getAttribute("style");
  await page.getByRole("button", { name: "45° view", exact: true }).click();
  expect(source((await image.getAttribute("src"))!)).toBe("/images/painting-tomorrow-angle45.jpg");
  await expect(page.locator(".media-caption")).toHaveText(angleCaption);
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  await page.getByRole("button", { name: "Front view", exact: true }).click();
  expect(source((await image.getAttribute("src"))!)).toBe(frontSource);
  expect(await image.getAttribute("style")).toBe(originalStyle);
  await expect(page.locator(".media-caption")).toHaveText(frontCaption);
  expect(models).toEqual([]);
});
