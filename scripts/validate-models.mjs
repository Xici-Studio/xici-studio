import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });
const manifests = (await readdir("public/models")).filter((name) =>
  name.endsWith(".json"),
);
assert.equal(
  manifests.length,
  5,
  "All five photographed works must have models",
);
for (const filename of manifests) {
  const manifest = JSON.parse(
    await readFile(`public/models/${filename}`, "utf8"),
  );
  const document = await io.read(`public${manifest.model}`);
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  for (const node of document.getRoot().listNodes()) {
    const matrix = node.getWorldMatrix();
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const positions = primitive.getAttribute("POSITION").getArray();
      triangles += primitive.getIndices().getCount() / 3;
      for (let i = 0; i < positions.length; i += 3) {
        for (let axis = 0; axis < 3; axis++) {
          const value =
            matrix[axis] * positions[i] +
            matrix[4 + axis] * positions[i + 1] +
            matrix[8 + axis] * positions[i + 2] +
            matrix[12 + axis];
          assert(Number.isFinite(value));
          minimum[axis] = Math.min(minimum[axis], value);
          maximum[axis] = Math.max(maximum[axis], value);
        }
      }
    }
  }
  const dimensions = maximum.map(
    (value, axis) => (value - minimum[axis]) * 1000,
  );
  dimensions.forEach((value, axis) =>
    assert(
      Math.abs(value - manifest.dimensionsMm[axis]) < 0.15,
      `${manifest.slug}: dimensions changed on axis ${axis}`,
    ),
  );
  assert(dimensions[2] > 1, "Relief must retain depth");
  assert(triangles > 1000 && triangles < manifest.sourceTriangles);
  assert.equal(manifest.compression, "draco");
  console.log(
    `${manifest.slug}: ${dimensions.map((n) => n.toFixed(2)).join(" × ")} mm, ${triangles.toLocaleString()} triangles, decoded successfully`,
  );
}
