import * as THREE from 'three';
import { translucent } from '../../render/subsurface';
import { canvasTexture, hash } from '../../world/common';
import { liveryTexture, type TrackLivery } from './livery';

/**
 * The moulded plastic of the toy track (R402). One shader draws the deck, the walls and the underside from the course
 * coordinates in the UVs (across and along the road, in units of 7 m): the coloured pieces, their joints and pins, the
 * seams, the lit dashes and the warning stripes. No geometry, draw call or image of its own.
 */
export interface MouldedUniforms {
  deckLivery: { value: THREE.Texture };
  /** Piece length, index of the first piece, number of pieces, 1 on a closed lap. */
  deckPieces: { value: THREE.Vector4 };
  /** Half width of the deck and offset of the rail (m). */
  deckEdges: { value: THREE.Vector2 };
  /** The chequered line (m) and how often it comes back: no pins under it. */
  deckLine: { value: THREE.Vector2 };
  deckGlow: { value: number };
}

/**
 * Speed on the deck itself (R409): long light and dark strokes along the road that show up with the speed and run
 * toward the vanishing point, while the scenery stays sharp. `deckRush` is shared by every course.
 */
export const DECK_RUSH = { startKmh: 90, fullKmh: 300, light: .30, dark: .20 };
const deckRush = { value: 0 };
export function setDeckRush(speedKmh: number): void {
  deckRush.value = THREE.MathUtils.smoothstep(speedKmh, DECK_RUSH.startKmh, DECK_RUSH.fullKmh);
}

const moulded = new WeakMap<THREE.Material, MouldedUniforms>();

/** Where things sit on the wall, in metres of its profile past the rail line. */
export const WALL_MARKS = { dash: .60, dashWidth: .115, crease: 1.0, lip: 1.06, lipEnd: 1.60 };
/** Seven dashes in each piece, lit over 24% of their spacing; pins at the joints: a large one between two small ones. */
export const DASHES = { perPiece: 7, share: .24 };
export const PINS = { radius: 1.68, small: .62, gap: 3.5 };
/**
 * The plastic as a PBR surface (R416): roughness of the clean mould, of the lanes the tyres scuff, of the walls, of the
 * glossy pins and of the hull; relief in metres of the pins and of the grooves.
 */
export const PLASTIC = { clean: .30, scuffed: .46, wall: .26, pin: .20, hull: .58, pinRise: .030, groove: .012, grooveHalf: .045 };
/** Lateral offset (added to the rail) from which the UVs belong to the underside. */
export const UNDERSIDE = 6;

export function mouldedUniforms(livery: TrackLivery, roadHalf: number, rail: number, course: { length: number; lapLength?: number }): MouldedUniforms {
  return {
    deckLivery: { value: liveryTexture(livery) },
    deckPieces: { value: new THREE.Vector4(livery.piece, livery.first, livery.finishes.length, course.lapLength ? 1 : 0) },
    deckLine: { value: course.lapLength ? new THREE.Vector2(0, course.lapLength) : new THREE.Vector2(course.length, 1e6) },
    deckEdges: { value: new THREE.Vector2(roadHalf, rail) },
    deckGlow: { value: 1 },
  };
}

/** Satin plastic: fine lines along the mould and a few scuffs, neutral so that the piece gives the colour. */
export function mouldGrain(): THREE.CanvasTexture {
  const size = 256;
  const texture = canvasTexture(size, size, ctx => {
    ctx.fillStyle = '#f1f1f1';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 210; i++) {
      const light = hash(i * 7 + 3) > .52;
      ctx.fillStyle = light ? `rgba(255,255,255,${.10 + hash(i * 11) * .3})` : `rgba(96,96,104,${.02 + hash(i * 11) * .055})`;
      ctx.fillRect(hash(i * 71 + 5) * size, 0, .5 + hash(i * 13) * 1.6, size);
    }
    for (let i = 0; i < 150; i++) {
      ctx.fillStyle = hash(i * 3) > .5 ? 'rgba(255,255,255,.22)' : 'rgba(70,70,80,.07)';
      const y = hash(i * 39 + 17) * size, length = 3 + hash(i * 5 + 1) * 15;
      ctx.fillRect(hash(i * 53 + 9) * size, Math.min(y, size - length), .8, length);
    }
  }, true);
  texture.anisotropy = 8;
  return texture;
}

export function mouldedMaterial(uniforms: MouldedUniforms, options: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: .36, ...options });
  material.userData.proceduralSurface = material.userData.mouldedTrack = true;
  translucent(material, 'plastic');
  moulded.set(material, uniforms);
  return material;
}

const VERTEX = /* glsl */ `
  varying vec2 vDeck;
`;

const number = (value: number) => value.toFixed(4);

const FRAGMENT = /* glsl */ `
  varying vec2 vDeck;
  uniform sampler2D deckLivery;
  uniform vec4 deckPieces;
  uniform vec2 deckEdges;
  uniform vec2 deckLine;
  uniform float deckGlow;
  uniform float deckRush;
  // What the PBR light reads of the surface at this pixel (R416).
  float deckRough = 1.;
  vec2 deckSlope = vec2(0.);

  // Slope of a rounded groove at this distance from its middle; it fades out before it gets thinner than the pixel.
  float grooveSlope(float offset, float pixel) {
    float x = min(abs(offset) / ${number(PLASTIC.grooveHalf)}, 1.);
    return sign(offset) * 6. * x * (1. - x) * ${number(PLASTIC.groove / PLASTIC.grooveHalf)} * (1. - smoothstep(.3, 1., pixel / ${number(PLASTIC.grooveHalf)}));
  }

  // One set of strokes: lanes lane m wide, each cut into runs of run m of its own brightness. A lane narrower than
  // the pixel fades out. x: light strokes, y: dark ones.
  vec2 deckStrokes(vec2 at, float lane, float run, float pixel) {
    float x = at.x / lane, column = floor(x), shift = fract(sin(column * 127.1) * 43758.5453);
    float y = at.y / run + shift * 7., piece = floor(y), pick = fract(sin(column * 311.7 + piece * 74.7) * 43758.5453);
    float along = y - piece, body = smoothstep(0., .22, along) * (1. - smoothstep(.5, 1., along));
    float across = 1. - smoothstep(.35, 1., abs(fract(x) - .5) * 2.);
    return vec2(smoothstep(.70, 1., pick), smoothstep(.30, 0., pick)) * body * across * (1. - smoothstep(.35, 1.1, pixel / lane));
  }

  // Share of a pixel covered by a band: a line thinner than the pixel fades with the distance instead of flickering.
  float deckBand(float offset, float width, float pixel) {
    return clamp((width + pixel) * .5 - abs(offset), 0., min(width, pixel)) / pixel;
  }

  // Distance to the nearest side of a hexagon, 0 on it and .5 in the middle.
  float hexagon(vec2 p) {
    vec2 grid = vec2(1., 1.7320508), a = mod(p, grid) - grid * .5, b = mod(p - grid * .5, grid) - grid * .5;
    vec2 q = abs(dot(a, a) < dot(b, b) ? a : b);
    return .5 - max(dot(q, grid * .5), q.x);
  }

  vec3 mouldedTrack(vec3 grain, out vec3 light) {
    float side = abs(vDeck.x), along = vDeck.y;
    vec2 pixel = max(fwidth(vDeck), vec2(.0005));
    float piece = along / deckPieces.x, index = floor(piece);
    float joint = (piece - floor(piece + .5)) * deckPieces.x;
    float column = index - deckPieces.y;
    column = deckPieces.w > .5 ? mod(column, deckPieces.z) : clamp(column, 0., deckPieces.z - 1.);
    float u = (column + .5) / deckPieces.z;
    vec4 deck = texture2D(deckLivery, vec2(u, .1666));
    vec4 stripe = texture2D(deckLivery, vec2(u, .5));
    vec4 wall = texture2D(deckLivery, vec2(u, .8333));
    light = vec3(0.);

    float edge = deckEdges.x, rise = side - deckEdges.y;
    // The walls are a thin skin; the deck lets a little of the sky through to its underside (R405).
    subsurfaceThin = rise > ${number(UNDERSIDE)} ? .42 : mix(.16, 1., smoothstep(-.3, .25, rise));
    if (rise > ${number(UNDERSIDE)}) { deckRough = ${number(PLASTIC.hull)}; return wall.rgb * grain * .5; }
    // Tyres scuff the two lanes most cars take; the walls keep the shine of the mould.
    float driven = (1. - smoothstep(.5, 2.1, abs(side - edge * .42))) * step(side, edge);
    float scuff = clamp((1. - grain.g) * 2.6, 0., 1.);
    deckRough = mix(${number(PLASTIC.clean)}, ${number(PLASTIC.scuffed)}, clamp(.62 * driven + scuff, 0., 1.));
    deckRough = mix(deckRough, ${number(PLASTIC.wall)} + .12 * scuff, smoothstep(-.1, .1, side - edge));

    float middle = clamp((edge * stripe.a - side) / pixel.x + .5, 0., 1.) * step(.01, stripe.a);
    float floorLights = step(.5, deck.a) * step(deck.a, 1.5), hexagons = step(1.5, deck.a);
    vec3 colour = mix(deck.rgb, stripe.rgb, middle);
    colour = mix(colour, wall.rgb, clamp((side - edge) / pixel.x + .5, 0., 1.));

    float comb = 0.;
    if (hexagons > 0.) {
      float cell = 1.9, size = max(pixel.x, pixel.y) / cell, sides = hexagon(vDeck / cell);
      comb = (1. - smoothstep(.035, .035 + max(.03, size), sides)) * (1. - smoothstep(.18, .75, size)) * clamp((edge - side) / pixel.x + .5, 0., 1.);
      colour *= 1. + .16 * smoothstep(.08, .42, sides) * (1. - smoothstep(.18, .75, size));
    }

    if (deckRush > .01 && side < edge) {
      vec2 strokes = deckStrokes(vDeck, .11, 9., pixel.x) + deckStrokes(vDeck + 31.7, .27, 17., pixel.x) + deckStrokes(vDeck + 77.3, .62, 31., pixel.x);
      strokes = min(strokes, 1.) * deckRush;
      colour = colour * (1. - ${number(DECK_RUSH.dark)} * strokes.y) + (colour * .55 + .45 * max(colour.r, max(colour.g, colour.b))) * ${number(DECK_RUSH.light)} * strokes.x;
    }

    // Joints across the track, the two seams of the mould and the crease where the wall starts.
    float groove = .50 * deckBand(joint, .055, pixel.y) + .30 * deckBand(side - edge * .56, .034, pixel.x)
      + .42 * deckBand(side - edge, .045, pixel.x) + .38 * deckBand(rise - ${number(WALL_MARKS.crease)}, .05, pixel.x);
    colour *= 1. - groove;
    float outward = sign(vDeck.x);
    deckSlope = vec2(outward * (grooveSlope(side - edge * .56, pixel.x) + grooveSlope(side - edge, pixel.x) + grooveSlope(rise - ${number(WALL_MARKS.crease)}, pixel.x)), grooveSlope(joint, pixel.y));
    deckRough = mix(deckRough, .75, clamp(groove, 0., 1.));
    colour += .10 * deckBand(joint - .06, .05, pixel.y) + .07 * deckBand(side - edge * .56 - .04, .035, pixel.x);

    // The pins that lock two pieces together.
    float pin = max(${number(PINS.radius)} - length(vec2(vDeck.x, joint)), ${number(PINS.small)} - length(vec2(vDeck.x, abs(joint) - ${number(PINS.gap)})));
    float pinEdge = max(fwidth(pin), .001);
    float line = along - deckLine.x;
    pin -= 100. * step(abs(line - floor(line / deckLine.y + .5) * deckLine.y), 8.);
    vec3 face = mix(vec3(.055, .235, .73), vec3(.135, .45, .93), smoothstep(.05, .26, pin));
    float onPin = clamp(pin / pinEdge + .5, 0., 1.);
    colour = mix(colour, face, onPin);
    deckRough = mix(deckRough, ${number(PLASTIC.pin)}, onPin);
    // A chamfer around the pin and a shallow dish in the middle of it.
    vec2 fromPin = length(vec2(vDeck.x, joint)) < ${number(PINS.radius)} + .3 ? vec2(vDeck.x, joint) : vec2(vDeck.x, joint - sign(joint) * ${number(PINS.gap)});
    float rim = clamp(pin / .10, 0., 1.), dish = clamp((pin - .22) / .40, 0., 1.);
    deckSlope = mix(deckSlope, -fromPin / max(length(fromPin), .001) * ${number(PLASTIC.pinRise)} * 6. * (rim * (1. - rim) / .10 - .35 * dish * (1. - dish) / .40) * (1. - smoothstep(.03, .12, max(pixel.x, pixel.y))), onPin);

    // Yellow and black along the top of the walls of a tight bend.
    float lip = clamp((rise - ${number(WALL_MARKS.lip)}) / pixel.x + .5, 0., 1.) * clamp((${number(WALL_MARKS.lipEnd)} - rise) / pixel.x + .5, 0., 1.);
    float slant = fract((along + rise * 1.1) / 2.4), blur = clamp((pixel.y + pixel.x) / 2.4, .001, 1.);
    float bars = mix(smoothstep(.5 - blur, .5 + blur, abs(slant - .5) * 2.), .5, clamp(blur * 1.4 - .4, 0., 1.));
    colour = mix(colour, mix(vec3(.018, .018, .024), vec3(.98, .66, .02), bars), lip * wall.a);

    // Lights set into the wall and, on the graphite pieces, into the floor.
    float pitch = deckPieces.x / ${number(DASHES.perPiece)};
    float run = mod(along, pitch) - pitch * .5, dash = pitch * ${number(DASHES.share)};
    float mark = rise - ${number(WALL_MARKS.dash)};
    colour *= 1. - .6 * deckBand(mark, ${number(WALL_MARKS.dashWidth * 1.75)}, pixel.x) * deckBand(run, dash + .12, pixel.y);
    float lit = deckBand(mark, ${number(WALL_MARKS.dashWidth)}, pixel.x) * deckBand(run, dash, pixel.y);
    float stride = deckPieces.x / 20.;
    float floorLit = floorLights * deckBand(side - edge + .27, .11, pixel.x) * deckBand(mod(along, stride) - stride * .5, stride * .78, pixel.y);
    // Each lamp lights the plastic it is set in: a halo in the colour of the piece that fades within half a metre.
    float halo = exp(-max(abs(mark) - ${number(WALL_MARKS.dashWidth * .5)}, 0.) * 6.5 - max(abs(run) - dash * .5, 0.) * 2.6) * step(-.45, rise);
    float floorHalo = floorLights * exp(-abs(side - edge + .27) * 5.5) * step(side, edge + .1);
    light = vec3(.16, .52, .85) * comb * .55 * deckGlow + (vec3(1., .985, .95) * lit + vec3(.72, .9, 1.) * floorLit) * deckGlow
      + colour * mix(vec3(1.), colour / max(max(colour.r, max(colour.g, colour.b)), .05), .35) * (.62 * halo * (1. - lit) + .34 * floorHalo) * deckGlow;
    return colour * mix(grain, vec3(1.), .25);
  }
`;

/** Adds the moulded surface to the material that draws one made by `mouldedMaterial`. */
export function applyMouldedTrack(source: THREE.Material, material: THREE.Material): void {
  const uniforms = moulded.get(source);
  if (!uniforms) return;
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '-moulded-track';
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, uniforms, { deckRush });
    shader.vertexShader = VERTEX + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDeck = uv * 7.0;');
    shader.fragmentShader = FRAGMENT + shader.fragmentShader
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n vec3 deckLight;\n diffuseColor.rgb = mouldedTrack(diffuseColor.rgb, deckLight);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = deckRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = leanAlong(normal, vDeck, deckSlope);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += deckLight;');
  };
}
