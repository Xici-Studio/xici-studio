"""Convert the supplied Bambu 3MF reliefs into simplified, colored GLB previews.

Usage: .venv/bin/python scripts/convert-models.py /path/to/3mf [--slug pikachu-portrait]
Original files are read only. Geometry retains its real proportions, in meters.
Colors are filament assignments, not a simulation of translucent filament mixing.
"""
from __future__ import annotations

import argparse
from array import array
import json
from pathlib import Path
import time
import xml.etree.ElementTree as ET
from xml.parsers import expat
import zipfile

import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "pikachu-portrait": "Pikachu-van-gogh-240x300mm.3mf",
    "eevee-portrait": "Eevee-van-gogh-240x300mm.3mf",
    "the-little-scream": "Pikachu-The-Scream-240x300.3mf",
    "a-little-kitchen-chaos": "Psyduck-Kitchen-240x300.3mf",
    "a-snow-day": "Pokemon-Snowy-Onsen-240*300.3mf",
    "psyduck-office": "psyduck-office.3mf",
    "boba-by-the-bay": "boba-by-the-bay.3mf",
    "ghost-bakery": "ghost-bakery.3mf",
    "winter-window": "winter-window.3mf",
    "painting-tomorrow": "painting-tomorrow.3mf",
}
NS = {"c": "http://schemas.microsoft.com/3dmanufacturing/core/2015/02"}
PROD = "{http://schemas.microsoft.com/3dmanufacturing/production/2015/06}"


def transform(value: str | None) -> np.ndarray:
    matrix = np.eye(4)
    if value:
        matrix[:3, :] = np.array([float(v) for v in value.split()]).reshape(4, 3).T
    return matrix


def convert(source: Path, slug: str, faces_per_part: int) -> dict:
    started = time.time()
    scene = trimesh.Scene()
    original_faces = 0
    original_bounds = []
    materials = {}
    with zipfile.ZipFile(source) as archive:
        settings = json.loads(archive.read("Metadata/project_settings.config"))
        palette = settings["filament_colour"]
        config = ET.fromstring(archive.read("Metadata/model_settings.config"))
        for part in config.findall(".//part"):
            meta = {m.get("key"): m.get("value") for m in part.findall("metadata")}
            index = int(meta.get("extruder", "1")) - 1
            materials[part.get("id")] = (meta.get("name", "Filament"), palette[index])
        main = ET.fromstring(archive.read("3D/3dmodel.model"))
        build = main.find("c:build/c:item", NS)
        assert build is not None
        build_transform = transform(build.get("transform"))
        components = {}
        for comp in main.findall(".//c:component", NS):
            path = comp.get(PROD + "path", "3D/3dmodel.model").lstrip("/")
            components[(path, comp.get("objectid"))] = build_transform @ transform(comp.get("transform"))

        for path in sorted({key[0] for key in components}):
            vertices = array("f")
            faces = array("I")
            object_id = None
            enabled = False

            def start(name, attrs):
                nonlocal vertices, faces, object_id, enabled
                name = name.split(":")[-1]
                if name == "object":
                    object_id = attrs["id"]
                    enabled = (path, object_id) in components
                    vertices = array("f")
                    faces = array("I")
                elif enabled and name == "vertex":
                    vertices.extend((float(attrs["x"]), float(attrs["y"]), float(attrs["z"])))
                elif enabled and name == "triangle":
                    faces.extend((int(attrs["v1"]), int(attrs["v2"]), int(attrs["v3"])))

            def end(name):
                nonlocal original_faces, vertices, faces, enabled
                if name.split(":")[-1] != "object" or not enabled or not faces:
                    return
                v = np.frombuffer(vertices, dtype=np.float32).reshape(-1, 3)
                f = np.frombuffer(faces, dtype=np.uint32).reshape(-1, 3)
                mesh = trimesh.Trimesh(vertices=v, faces=f, process=True)
                before = len(mesh.faces)
                original_faces += before
                mesh.apply_transform(components[(path, object_id)])
                original_bounds.append(mesh.bounds.copy())
                if before > faces_per_part:
                    mesh = mesh.simplify_quadric_decimation(face_count=faces_per_part, aggression=5)
                label, color = materials.get(object_id, ("Filament", "#D9CDBA"))
                rgba = [int(color.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)] + [255]
                mesh.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(
                    name=label, baseColorFactor=rgba, metallicFactor=0.0,
                    roughnessFactor=0.88, doubleSided=True,
                ))
                scene.add_geometry(mesh, node_name=f"filament-{object_id}", geom_name=f"filament-{object_id}")
                print(f"{slug}: {label}: {before:,} → {len(mesh.faces):,} triangles", flush=True)
                enabled = False
                vertices = array("f")
                faces = array("I")

            parser = expat.ParserCreate()
            parser.StartElementHandler = start
            parser.EndElementHandler = end
            with archive.open(path) as stream:
                while chunk := stream.read(4 * 1024 * 1024):
                    parser.Parse(chunk, False)
                parser.Parse(b"", True)

    assert scene.geometry, f"No geometry extracted from {source.name}"
    bounds = np.array(original_bounds)
    lower, upper = bounds[:, 0, :].min(axis=0), bounds[:, 1, :].max(axis=0)
    dimensions = upper - lower
    center = (lower + upper) / 2
    scene.apply_translation(-center)
    scene.apply_scale(0.001)
    output = ROOT / "public" / "models" / f"{slug}.glb"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(scene.export(file_type="glb"))
    record = {
        "slug": slug, "source": source.name,
        "model": f"/models/{slug}.glb", "dimensionsMm": dimensions.round(3).tolist(),
        "sourceTriangles": original_faces,
        "previewTriangles": sum(len(m.faces) for m in scene.geometry.values()),
        "bytes": output.stat().st_size,
        "colorNote": "Filament palette approximation; photographs show the finished print.",
    }
    (output.parent / f"{slug}.json").write_text(json.dumps(record, indent=2) + "\n")
    print(f"{slug}: DONE {record['bytes']/1e6:.1f} MB, {time.time()-started:.0f}s; dimensions {dimensions.round(3)} mm", flush=True)
    return record


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("--slug", choices=list(SOURCES))
    parser.add_argument("--faces-per-part", type=int, default=35000)
    args = parser.parse_args()
    for slug, filename in SOURCES.items():
        if not args.slug or slug == args.slug:
            convert(args.source_dir / filename, slug, args.faces_per_part)
