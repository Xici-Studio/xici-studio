import * as THREE from "three";

type Point = readonly [number, number];
type PhotoRegistration = {
  size: Point;
  // Inner artwork corners in the unchanged photograph: TL, TR, BR, BL.
  corners: readonly [Point, Point, Point, Point];
};

const registrations: Record<string, PhotoRegistration> = {
  "painting-tomorrow": {
    size: [955, 1280],
    corners: [[211, 260], [743, 260], [743, 919], [211, 919]],
  },
  "winter-window": {
    size: [955, 1280],
    corners: [[211, 260], [743, 260], [743, 919], [211, 919]],
  },
  "ghost-bakery": {
    size: [955, 1280],
    corners: [[211, 260], [743, 260], [743, 919], [211, 919]],
  },
  "boba-by-the-bay": {
    size: [955, 1280],
    corners: [[289, 352], [664, 352], [664, 847], [289, 847]],
  },
  "psyduck-office": {
    size: [955, 1280],
    corners: [[214, 262], [740, 262], [740, 916], [214, 916]],
  },
  "pikachu-portrait": {
    size: [1752, 2336],
    corners: [[405, 490], [1356, 490], [1356, 1654], [405, 1654]],
  },
  "eevee-portrait": {
    size: [1752, 2336],
    corners: [[405, 490], [1356, 490], [1356, 1654], [405, 1654]],
  },
  "the-little-scream": {
    size: [1752, 2336],
    corners: [[405, 490], [1356, 490], [1356, 1654], [405, 1654]],
  },
  "a-little-kitchen-chaos": {
    size: [1752, 2336],
    corners: [[405, 490], [1356, 490], [1356, 1654], [405, 1654]],
  },
  "a-snow-day": {
    size: [1752, 2336],
    corners: [[405, 490], [1356, 490], [1356, 1654], [405, 1654]],
  },
};

/** Map the unit square to a photograph quadrilateral, correcting perspective.
 * The photograph is sampled directly; no generated imagery or image edits.
 */
function photoProjection({ size: [width, height], corners }: PhotoRegistration) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const dx1 = x1 - x2, dx2 = x3 - x2;
  const dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / determinant;
  const h = (dx1 * sy - sx * dy1) / determinant;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3;
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (x: number, y: number): Point => {
    const w = g * x + h * y + 1;
    return [(a * x + b * y + x0) / w / width,
      1 - (d * x + e * y + y0) / w / height];
  };
}

/** Project the finished print's photograph onto its actual relief geometry.
 * The rear plane uses a separate, plain backing material.
 */
export function applyPhotoTexture(
  root: THREE.Object3D,
  bounds: THREE.Box3,
  slug: string,
  front: THREE.Material,
  backing: THREE.Material,
) {
  const registration = registrations[slug];
  if (!registration) throw new Error(`Missing photo registration: ${slug}`);
  const project = photoProjection(registration);
  const size = bounds.getSize(new THREE.Vector3());
  const point = new THREE.Vector3();
  const oldMaterials = new Set<THREE.Material>();
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const geometry = child.geometry as THREE.BufferGeometry;
    const position = geometry.getAttribute("position");
    const uv = new Float32Array(position.count * 2);
    const depth = new Float32Array(position.count);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(child.matrixWorld);
      const [u, v] = project(
        THREE.MathUtils.clamp((point.x - bounds.min.x) / size.x, 0, 1),
        THREE.MathUtils.clamp((bounds.max.y - point.y) / size.y, 0, 1),
      );
      uv[i * 2] = u;
      uv[i * 2 + 1] = v;
      depth[i] = point.z;
    }
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const index = geometry.getIndex();
    const count = index ? index.count : position.count;
    const indices = new Uint32Array(count);
    let frontCount = 0, backStart = count;
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      // Only the physical back plane is plain; steep relief walls keep color.
      const isFront = Math.max(depth[a], depth[b], depth[c]) > bounds.min.z + 0.000015;
      const offset = isFront ? frontCount : (backStart -= 3);
      indices[offset] = a;
      indices[offset + 1] = b;
      indices[offset + 2] = c;
      if (isFront) frontCount += 3;
    }
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.clearGroups();
    geometry.addGroup(0, frontCount, 0);
    geometry.addGroup(frontCount, count - frontCount, 1);
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      oldMaterials.add(material);
    }
    child.material = [front, backing];
  });
  oldMaterials.forEach((material) => material.dispose());
}
