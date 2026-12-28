// Scenery props optimised by optimize-props.mjs (R357): models the themes load themselves (wagons on the road, trains
// on the elevated line), not the placements of world.ts. Each entry:
//   id        file name in dist/assets/environment/ (<id>.glb and <id>-lod.glb)
//   src       the downloaded file inside the downloads folder (untrusted data: read, never run)
//   yaw       degrees to turn it so its length runs along +Z
//   length    its length in metres once scaled (uniform scale); with `width`, scaled by the width and stretched
//             along its length to `length`
//   sloppy    [material regex, share of its triangles kept] cut with the topology-blind simplifier (a third in the LOD)
//   blur      { material: [[x, y, w, h], …] } rects of its colour map (fractions) blurred out: third-party marks
//   dropMats  materials whose primitives are left out (an interior nobody sees, posters with third-party art)
//   hiTarget / lodTarget  triangles of the two versions; texSize: the colour maps of the full version
// Sources and licences: docs/credits.md (Sketchfab, CC BY 4.0, via Objaverse 1.0).
export const PROPS = [
  {
    // Innerscene's CC0 killer whale study. Its nose faces +X in the source.
    id: 'cedar_orca', src: 'rosso-orca-source.glb', yaw: -90, length: 7.16,
    hiTarget: 10000, lodTarget: 4600, texSize: 512,
  },
  {
    // "Subway Car (R62A)" by Subin (subink), CC BY 4.0. Silver stainless car body, no line or operator marks; the
    // seats, posters and ceiling of its interior are left out (the windows are drawn lit or dark by the theme).
    id: 'ghost_subway_car', src: 'eeccd33aab144e76937c1ebdbc1faa74.glb', yaw: 90, length: 15.5,
    dropMats: /^(Seats|Seats\.color|poster1|poster2|LongPosters|material|Ceiling|Plastic|Yellow|FrostedGlass)$/,
    sloppy: [[/^(Wheel|Undercarriage|Rubber|DarkMetal|Carbon|GreyBox)$/, 0.18], [/^(metal_rough|Metal_refl)$/, 0.4]],
    hiTarget: 18000, lodTarget: 3200, texSize: 512,
  },
  {
    // "Railroad Car" by Alana G (alanaguidry05), CC BY 4.0: a weathered blue boxcar, short in the source (7 m at a
    // real 3.2 m width), stretched to 10.5 m.
    id: 'ghost_boxcar', src: 'ad43e7cb927c4c2ab9951bae44f5d1f4.glb', yaw: 0, width: 3.2, length: 10.5,
    sloppy: [[/^(wheel|wheel-add-on|wheel-mechanism)$/, 0.2]],
    hiTarget: 9000, lodTarget: 2000, texSize: 1024,
  },
  {
    // "Graffiti Railway Tank" by Yaroslav Dubovikov (yrdoes), CC BY 4.0: a flat car with two tank containers,
    // rusty and covered in graffiti. A real wagon company's logo, a plate with a real company's name and the end label
    // with a real station's name are blurred out of its colour map (the generic graffiti and stencils stay).
    id: 'ghost_tank_car', src: 'dda4e35b3d0444ce837f6db3819bd2a0.glb', yaw: 0, length: 12.05,
    blur: { Cistern: [[0.093, 0.252, 0.042, 0.078], [0.436, 0.01, 0.046, 0.068], [0.133, 0.118, 0.03, 0.045], [0.288, 0.38, 0.115, 0.118]] },
    hiTarget: 14000, lodTarget: 2800, texSize: 1024,
  },
];
