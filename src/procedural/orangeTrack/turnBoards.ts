import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Turn boards of the toy track (R402): four arrow heads of light on a dark board, standing on the lip of the wall
 * outside a bend. All of them blink together: the arrows open from their leading edge, hold and close again.
 */
export const TURN_BOARD = { period: .6, arrows: 4, arrow: .56, height: 1.02, foot: 1.12, out: .8 };

/** Share of the arrows that is lit at a time (s), 0 dark … 1 full. */
export function turnBoardLight(time: number): number {
  const phase = (time / TURN_BOARD.period) % 1;
  return THREE.MathUtils.smoothstep(phase, 0, .16) * (1 - THREE.MathUtils.smoothstep(phase, .3, .46));
}

/** How far the tip of a head runs ahead of its ends, and the length of the whole row (m). */
const point = TURN_BOARD.height * .36;
const row = TURN_BOARD.arrows * TURN_BOARD.arrow + point;

/** Outline of `arrows` heads side by side, pointing to +x, grown by `margin`. */
function outline(margin: number): THREE.Shape {
  const width = row, half = TURN_BOARD.height / 2 + margin;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 - margin * 1.6, half);
  shape.lineTo(width / 2 - point + margin * .4, half);
  shape.lineTo(width / 2 + margin * 1.5, 0);
  shape.lineTo(width / 2 - point + margin * .4, -half);
  shape.lineTo(-width / 2 - margin * 1.6, -half);
  shape.lineTo(-width / 2 + point - margin * 1.2, 0);
  shape.closePath();
  return shape;
}

export function createTurnBoards() {
  const clock = { value: 0 };
  const y = TURN_BOARD.foot + TURN_BOARD.height / 2 + .14;
  // The matrix of a bend sign has its origin 1.6 m over the road, 0.65 m outside the rail line, and +x into the bend.
  const place = (geometry: THREE.BufferGeometry) => geometry.translate(-TURN_BOARD.out, y - 1.6, 0);
  const board = new THREE.ExtrudeGeometry(outline(.075), { depth: .11, bevelEnabled: false });
  board.translate(0, 0, -.13);
  const stand = new THREE.BoxGeometry(.5, .5, .13).translate(.42, -TURN_BOARD.height / 2 - .2, -.09);
  const backing = place(mergeGeometries([board, stand.toNonIndexed()]));
  backing.name = 'Turn board';
  const lights = place(new THREE.ShapeGeometry(outline(-.03)));
  lights.name = 'Turn board lights';
  // Board coordinates for the dots: x in arrows, y from -1 to 1.
  const position = lights.getAttribute('position'), uv = lights.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (position.getX(i) + TURN_BOARD.out + row / 2) / TURN_BOARD.arrow, (position.getY(i) - y + 1.6) / (TURN_BOARD.height / 2));
  }
  board.dispose();
  stand.dispose();

  const face = new THREE.MeshBasicMaterial({ color: '#4dffb4', side: THREE.DoubleSide, toneMapped: false });
  face.name = 'Turn board lights';
  face.customProgramCacheKey = () => 'turn-board';
  face.onBeforeCompile = shader => {
    shader.uniforms.boardLight = clock;
    shader.vertexShader = 'varying vec2 vBoard;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBoard = uv;');
    shader.fragmentShader = `varying vec2 vBoard;
      uniform float boardLight;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
      float head = vBoard.x - (1. - abs(vBoard.y)) * ${(point / TURN_BOARD.arrow).toFixed(4)};
      float across = fract(head), pixel = clamp(fwidth(head), .002, .5);
      // The gap between two heads, and the part of a head that is lit now (from its front edge back).
      float arrow = smoothstep(.17 - pixel, .17 + pixel, across) * (1. - smoothstep(.93 - pixel, .93 + pixel, across));
      float lit = arrow * smoothstep(-pixel, pixel, across - .93 + .78 * boardLight) * step(.001, boardLight);
      vec2 dots = abs(fract(vec2(vBoard.x * 9., vBoard.y * 9.)) - .5);
      float spacing = clamp(fwidth(vBoard.x * 9.) * 1.6, 0., 1.);
      float bead = mix(1. - smoothstep(.26, .42, length(dots)), .5, spacing);
      vec3 dark = outgoingLight * (.012 + .075 * arrow * bead);
      vec3 hot = mix(outgoingLight, vec3(1.), .22) * (1.25 + .75 * bead);
      outgoingLight = mix(dark, hot, lit);
      #include <opaque_fragment>
    `);
  };
  const back = new THREE.MeshStandardMaterial({ color: '#141a22', roughness: .7, side: THREE.DoubleSide });
  return {
    backing, lights, back, face,
    /** Radius and offset (toward the outside of the bend) of the footprint of a board. */
    radius: row / 2 + .2,
    update(elapsed: number) { clock.value = turnBoardLight(elapsed); },
  };
}
