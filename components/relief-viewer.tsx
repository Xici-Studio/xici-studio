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
  zoom: (factor: number) => void;
  rotate: (x: number, y: number) => void;
};

export default function ReliefViewer({
  slug,
  title,
  photo,
  onBack,
}: {
  slug: string;
  title: string;
  photo: string;
  onBack: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const api = useRef<ViewerAPI | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);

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
    scene.add(new THREE.AmbientLight("#ffffff", 0.85));
    const key = new THREE.DirectionalLight("#ffffff", 0.2);
    key.position.set(-3, 4, 6);
    scene.add(key);
    let texture: THREE.Texture | undefined;
    // The photo already includes lighting; keep its colors without relighting it.
    const front = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
    const backing = new THREE.MeshLambertMaterial({ color: "#30302d", side: THREE.DoubleSide });
    let fitDistance = 5.5;

    function resetView() {
      const angle = 0.3;
      camera.position.set(
        Math.sin(angle) * fitDistance,
        0.1 * fitDistance,
        Math.cos(angle) * fitDistance,
      );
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
      fitDistance =
        Math.max(
          3 / 2 / Math.tan(THREE.MathUtils.degToRad(19)),
          2.4 / 2 / Math.tan(THREE.MathUtils.degToRad(19)) / camera.aspect,
        ) * 1.16;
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

    function disposeObject(object: THREE.Object3D) {
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.geometry.dispose();
        const materials = child.material;
        (Array.isArray(materials) ? materials : [materials]).forEach(
          (material) => material.dispose(),
        );
      });
    }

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
        if (disposed) {
          disposeObject(gltf.scene);
          return;
        }
        // Add immediately so cleanup also owns the geometry during texture loading.
        scene.add(gltf.scene);
        texture = await new THREE.TextureLoader().loadAsync(photo);
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        front.map = texture;
        front.needsUpdate = true;
        const box = new THREE.Box3().setFromObject(gltf.scene);
        applyPhotoTexture(gltf.scene, box, slug, front, backing);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        gltf.scene.position.sub(center);
        const group = new THREE.Group();
        group.add(gltf.scene);
        group.scale.setScalar(3 / size.y);
        scene.add(group);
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
      disposeObject(scene);
      texture?.dispose();
      front.dispose();
      backing.dispose();
      draco.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [slug, title, photo, attempt]);

  return (
    <div className="relief-viewer">
      <div className="viewer-stage">
        <div className="canvas-mount" ref={mount} />
        {status === "loading" && (
          <div className="viewer-loading" role="status">
            <CubeIcon />
            <p>Loading the artwork…</p>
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
                Back to the print
              </button>
            </div>
          </div>
        )}
        {status === "ready" && (
          <>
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
    </div>
  );
}
