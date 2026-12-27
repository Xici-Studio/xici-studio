import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const validator = fileURLToPath(new URL("./validate-models.mjs", import.meta.url));
for (const scenario of ["missing", "orphan", "duplicate", "missing-glb"]) {
  test(`catalog/model correspondence rejects ${scenario}`, async () => {
    const root = await mkdtemp(path.join(tmpdir(), "xici-model-check-"));
    try {
      await mkdir(path.join(root, "lib"));
      await mkdir(path.join(root, "public/models"), { recursive: true });
      const slugs = scenario === "duplicate" ? ["sample", "sample"] : ["sample"];
      await writeFile(path.join(root, "lib/works.ts"), `export const works = [${slugs.map((slug) => `{slug: "${slug}"}`).join(",")}];`);
      const manifests = scenario === "missing" ? [] : scenario === "orphan" ? ["sample", "extra"] : ["sample"];
      for (const slug of manifests) {
        await writeFile(path.join(root, `public/models/${slug}.json`), "{}");
      }
      const result = spawnSync(process.execPath, [validator], { cwd: root, encoding: "utf8", timeout: 30_000 });
      assert.equal(result.error, undefined);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, scenario === "duplicate" ? /Catalog slugs must be unique/ : scenario === "missing-glb" ? /sample\.glb/ : /Every photographed work must have exactly one model manifest/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
}
