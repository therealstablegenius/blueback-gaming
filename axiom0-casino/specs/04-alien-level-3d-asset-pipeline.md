# Unit 04: "Alien-Level" 3D AI Asset Pipeline (SpaceX-Grade Spec)

Status: Queued (not active — Unit 03 remains active)
Source: Howard-supplied spec, 2026-12-18 03:21 CST.
**TRUNCATED AS RECEIVED** — paste cut off mid-section at emissive.
Missing sections are NOT invented here; Howard completes the spec
before this unit activates.

## Invariants (as received)

- Right-handed Y-up, 1 unit = 1m, pivot bottom-center origin.
- Watertight manifold; no inverted normals, no Z-fighting, no
  degenerate triangles (area < 1e-6).
- PBR metal/roughness only; power-of-two textures: 2048 hero,
  1024 secondary.
- BaseColor + Emissive sRGB; Normal/Rough/Metal/AO linear;
  OpenGL +Y normals.
- 3 LODs: LOD0 35–65k tris, UV0 ≥72% efficiency, 10.24px/cm;
  LOD1 12–18k; LOD2 2.5–4.5k; shared atlas.
- Packed ORM: R=AO, G=Roughness 0.08–0.92, B=Metallic binary.
- Albedo luminance cap 30–243.
- Emissive: [TRUNCATED AS RECEIVED]

## In this build

- Invariants applied to casino 3D where assets exist (walkthrough
  uses meters, Y-up, bottom-center placement).
- `tools/validate-gltf.mjs` checks machine-checkable invariants
  (units/pivot declarations, texture POT + color space, LOD naming,
  tri budgets) and labels what it cannot verify (manifold/normals
  need geometry analysis).
- No AI asset generation/retopo/bake pipeline attempted here.
