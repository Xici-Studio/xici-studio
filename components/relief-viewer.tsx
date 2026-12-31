"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CubeIcon } from "./icons";
import { applyPhotoTexture } from "@/lib/photo-texture";

type ViewerAPI = {
  reset: () => void;
  toggleInterior: () => void;
  zoom: (factor: number) => void;
  rotate: (x: number, y: number) => void;
};

export default function ReliefViewer({
  slug,
  title,
  photo,
  textureMode,
  interiorLidNode,
  object = false,
  onBack,
}: {
  slug: string;
  title: string;
  photo: string;
  textureMode?: "embedded-photo";
  interiorLidNode?: string;
  object?: boolean;
  onBack: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const api = useRef<ViewerAPI | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);
  const [inside, setInside] = useState(false);
  const [hasInterior, setHasInterior] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    let renderer: THREE.WebGLRenderer;
    const abort = new AbortController();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#ecebe5");
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
    setStatus("loading");
    setInside(false);
    setHasInterior(false);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setStatus("error");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.setAttribute(
      "aria-label",
      `3D view of ${title}. Drag to rotate or pinch to zoom. Arrow keys rotate; plus and minus zoom.`,
    );
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.tabIndex = 0;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.08;
    controls.maxPolarAngle = Math.PI * 0.92;

    function render() {
      frame = 0;
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
    }
    function invalidate() {
      if (!disposed && !frame) frame = requestAnimationFrame(render);
    }
    controls.addEventListener("change", invalidate);
    // Soft, neutral light for the plain backing.
    const ambient = new THREE.AmbientLight("#ffffff", 0.85);
    scene.add(ambient);
    const key = new THREE.DirectionalLight("#ffffff", 0.2);
    key.position.set(-3, 4, 6);
    scene.add(key);
    let texture: THREE.Texture | undefined;
    // The photo already includes lighting; keep its colors without relighting it.
    const front = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
    const backing = new THREE.MeshLambertMaterial({ color: "#30302d", side: THREE.DoubleSide });
    let fitDistance = 5.5;
    let objectRadius = 1.8;
    let lid: THREE.Object3D | undefined;
    let interiorVisible = false;
    // Keep replaced glTF resources owned until teardown, including maps that
    // are no longer reachable from the scene after material replacement.
    const ownedMaterials = new Set<THREE.Material>();
    const ownedTextures = new Set<THREE.Texture>();
    const ownedGeometries = new Set<THREE.BufferGeometry>();
    function ownMaterial(material: THREE.Material) {
      ownedMaterials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) ownedTextures.add(value);
      }
    }
    function ownObject(root: THREE.Object3D) {
      root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        ownedGeometries.add(child.geometry);
        (Array.isArray(child.material) ? child.material : [child.material]).forEach(ownMaterial);
      });
    }
    function releaseResources() {
      ownedTextures.forEach((map) => {
        map.dispose();
        // GLTFLoader uses ImageBitmap when supported; Texture.dispose does not close it.
        if (typeof ImageBitmap !== "undefined" && map.image instanceof ImageBitmap) map.image.close();
      });
      ownedMaterials.forEach((material) => material.dispose());
      ownedGeometries.forEach((geometry) => geometry.dispose());
      ownedTextures.clear();
      ownedMaterials.clear();
      ownedGeometries.clear();
    }

    function resetView() {
      const angle = 0.3;
      if (object) {
        camera.position.set(
          interiorVisible ? 0.02 : 0.06,
          interiorVisible ? 0.97 : 0.85,
          interiorVisible ? 0.32 : 0.55,
        ).normalize().multiplyScalar(fitDistance);
      } else {
        camera.position.set(
          Math.sin(angle) * fitDistance,
          0.1 * fitDistance,
          Math.cos(angle) * fitDistance,
        );
      }
      controls.target.set(0, 0, 0);
      controls.update();
      invalidate();
    }

    function resize() {
      const width = host!.clientWidth;
      const height = host!.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      const previousDistance = fitDistance;
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const limitingFov = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect));
      fitDistance = object ? objectRadius / Math.sin(limitingFov) * 1.12 :
        Math.max(
          3 / 2 / Math.tan(THREE.MathUtils.degToRad(19)),
          2.4 / 2 / Math.tan(THREE.MathUtils.degToRad(19)) / camera.aspect,
        ) * 1.16;
      if (object && camera.position.lengthSq() > 0) {
        camera.position.multiplyScalar(fitDistance / previousDistance);
      }
      controls.minDistance = fitDistance * 0.22;
      controls.maxDistance = fitDistance * 2;
      invalidate();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    resetView();

    api.current = {
      reset: resetView,
      toggleInterior: () => {
        if (!lid || disposed) return;
        interiorVisible = !interiorVisible;
        lid.visible = !interiorVisible;
        // A stronger modelling light makes the interior recesses readable;
        // restore the original lighting when returning to the colored lid.
        ambient.intensity = interiorVisible ? 1 : 0.85;
        key.intensity = interiorVisible ? 2.2 : 0.2;
        setInside(interiorVisible);
        resetView();
      },
      zoom: (factor) => {
        const offset = camera.position.clone().sub(controls.target);
        offset.setLength(
          THREE.MathUtils.clamp(
            offset.length() * factor,
            controls.minDistance,
            controls.maxDistance,
          ),
        );
        camera.position.copy(controls.target).add(offset);
        controls.update();
        invalidate();
      },
      rotate: (x, y) => {
        const spherical = new THREE.Spherical().setFromVector3(
          camera.position.clone().sub(controls.target),
        );
        spherical.theta = THREE.MathUtils.clamp(
          spherical.theta + x,
          controls.minAzimuthAngle,
          controls.maxAzimuthAngle,
        );
        spherical.phi = THREE.MathUtils.clamp(
          spherical.phi + y,
          controls.minPolarAngle,
          controls.maxPolarAngle,
        );
        camera.position
          .copy(controls.target)
          .add(new THREE.Vector3().setFromSpherical(spherical));
        controls.update();
        invalidate();
      },
    };

    function keyboard(event: KeyboardEvent) {
      const directions: Record<string, [number, number]> = {
        ArrowLeft: [-0.12, 0],
        ArrowRight: [0.12, 0],
        ArrowUp: [0, -0.12],
        ArrowDown: [0, 0.12],
      };
      if (directions[event.key]) {
        event.preventDefault();
        api.current?.rotate(...directions[event.key]);
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        api.current?.zoom(0.85);
      }
      if (event.key === "-") {
        event.preventDefault();
        api.current?.zoom(1.15);
      }
    }
    function contextLost(event: Event) {
      event.preventDefault();
      setStatus("error");
    }
    renderer.domElement.addEventListener("keydown", keyboard);
    renderer.domElement.addEventListener("webglcontextlost", contextLost);

    const draco = new DRACOLoader();
    draco.setDecoderPath("/draco/");
    draco.setWorkerLimit(2);

    async function load() {
      try {
        const response = await fetch(`/models/${slug}.glb`, {
          signal: abort.signal,
        });
        if (!response.ok) throw new Error("Model unavailable");
        const buffer = await response.arrayBuffer();
        if (disposed) return;
        const gltf = await new GLTFLoader()
          .setDRACOLoader(draco)
          .parseAsync(buffer, "");
        ownObject(gltf.scene);
        if (disposed) {
          releaseResources();
          return;
        }
        // Add immediately so cleanup also owns the geometry during texture loading.
        scene.add(gltf.scene);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        if (object && interiorLidNode) {
          lid = gltf.scene.getObjectByName(interiorLidNode);
          if (!lid) throw new Error("Interior lid node unavailable");
          setHasInterior(true);
        }
        if (textureMode === "embedded-photo") {
          const replacements = new Map<THREE.Material, THREE.Material>();
          gltf.scene.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;
            const preservePhoto = (material: THREE.Material) => {
              if (!(material instanceof THREE.MeshStandardMaterial) || !material.map) return material;
              let replacement = replacements.get(material);
              if (!replacement) {
                replacement = new THREE.MeshBasicMaterial({
                  name: material.name,
                  map: material.map,
                  color: material.color,
                  side: material.side,
                  transparent: material.transparent,
                  opacity: material.opacity,
                  alphaTest: material.alphaTest,
                  alphaMap: material.alphaMap,
                  vertexColors: material.vertexColors,
                  depthWrite: material.depthWrite,
                });
                replacements.set(material, replacement);
                ownMaterial(replacement);
              }
              return replacement;
            };
            child.material = Array.isArray(child.material)
              ? child.material.map(preservePhoto) : preservePhoto(child.material);
          });
        } else {
          texture = await new THREE.TextureLoader().loadAsync(photo);
          if (disposed) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          front.map = texture;
          front.needsUpdate = true;
          applyPhotoTexture(gltf.scene, box, slug, front, backing);
        }
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        gltf.scene.position.sub(center);
        const group = new THREE.Group();
        group.add(gltf.scene);
        group.scale.setScalar(3 / (object ? Math.max(size.x, size.y, size.z) : size.y));
        scene.add(group);
        if (object) {
          objectRadius = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere()).radius;
          resize();
          resetView();
        }
        setStatus("ready");
        invalidate();
      } catch (error) {
        if (
          !disposed &&
          !(error instanceof DOMException && error.name === "AbortError")
        )
          setStatus("error");
      }
    }
    void load();

    return () => {
      disposed = true;
      abort.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("keydown", keyboard);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      releaseResources();
      texture?.dispose();
      front.dispose();
      backing.dispose();
      draco.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [slug, title, photo, textureMode, interiorLidNode, object, attempt]);

  return (
    <div className="relief-viewer">
      <div className="viewer-stage">
        <div className="canvas-mount" ref={mount} />
        {status === "loading" && (
          <div className="viewer-loading" role="status">
            <CubeIcon />
            <p>{object ? "Loading the object…" : "Loading the artwork…"}</p>
          </div>
        )}
        {status === "error" && (
          <div className="viewer-error" role="alert">
            <CubeIcon />
            <h3>The 3D view couldn’t open.</h3>
            <p>
              Your browser may not support 3D, or the model couldn’t load. You
              can still enjoy the photograph.
            </p>
            <div>
              <button
                className="outlined-link"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Try again
              </button>
              <button className="text-link" onClick={onBack}>
                {object ? "Back to the object" : "Back to the print"}
              </button>
            </div>
          </div>
        )}
        {status === "ready" && (
          <>
            {hasInterior && (
              <button
                className="viewer-interior-toggle"
                aria-pressed={inside}
                onClick={() => api.current?.toggleInterior()}
              >
                {inside ? "Show object" : "Show inside"}
              </button>
            )}
            <button className="viewer-reset" onClick={() => api.current?.reset()}>
              Reset view
            </button>
            <span className="viewer-hint">
              Drag to turn · pinch to zoom
            </span>
            <div className="zoom-controls">
              <button
                aria-label="Zoom in"
                onClick={() => api.current?.zoom(0.8)}
              >
                +
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => api.current?.zoom(1.25)}
              >
                −
              </button>
            </div>
          </>
        )}
      </div>
      {status === "ready" && inside && (
        <p className="viewer-interior-caption">Interior layout from the model; tools are not included.</p>
      )}
    </div>
  );
}
