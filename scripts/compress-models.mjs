import {
  readdir,
  readFile,
  writeFile,
  rename,
  stat,
  copyFile,
  mkdir,
} from "node:fs/promises";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { draco } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";

const root = process.cwd();
const directory = path.join(root, "public/models");
const decoder = path.join(root, "public/draco");
const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.encoder": await draco3d.createEncoderModule(),
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });
await mkdir(decoder, { recursive: true });
for (const file of ["draco_decoder.wasm", "draco_wasm_wrapper.js"]) {
  await copyFile(
    path.join(root, "node_modules/three/examples/jsm/libs/draco/gltf", file),
    path.join(decoder, file),
  );
}
for (const file of await readdir(directory)) {
  if (!file.endsWith(".json")) continue;
  const manifestPath = path.join(directory, file);
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (manifest.compression === "draco") continue;
  const input = path.join(directory, `${manifest.slug}.glb`);
  const temporary = path.join(directory, `${manifest.slug}.compressed.glb`);
  const document = await io.read(input);
  await document.transform(
    draco({
      quantizePosition: 16,
      quantizeNormal: 12,
      quantizationVolume: "scene",
    }),
  );
  await io.write(temporary, document);
  await rename(temporary, input);
  manifest.bytes = (await stat(input)).size;
  manifest.compression = "draco";
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`${manifest.slug}: ${(manifest.bytes / 1e6).toFixed(2)} MB`);
}
