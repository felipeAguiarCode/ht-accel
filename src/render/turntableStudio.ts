import * as THREE from 'three';

export interface TurntableStudio {
  readonly group: THREE.Group;
  update(centre: THREE.Vector3, heading: number, spin: number): void;
  dispose(): void;
}

export const TURNTABLE_RADIUS = 3.4;
const TOP = .012;

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createTurntableStudio(): TurntableStudio {
  const group = new THREE.Group();
  group.name = 'turntable-studio';
  group.visible = false;

  const plate = paint(512, 512, ctx => {
    const wash = ctx.createLinearGradient(30, 480, 460, 0);
    wash.addColorStop(0, '#072b72');
    wash.addColorStop(.50, '#1277bf');
    wash.addColorStop(.71, '#48a7e5');
    wash.addColorStop(.84, '#247dc3');
    wash.addColorStop(1, '#185f9d');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 512);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#8fdbff8a';
    for (const radius of [232, 240]) {
      ctx.beginPath();
      ctx.arc(256, 256, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    for (let index = 0; index < 4; index++) {
      const angle = Math.PI * index / 2;
      ctx.strokeStyle = index === 0 ? '#ffb45d' : '#a1edff';
      ctx.beginPath();
      ctx.arc(256, 256, 227, angle, angle + .17);
      ctx.stroke();
    }
  });

  const backdrop = paint(256, 512, ctx => {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    for (const [position, color] of [[0, '#08182c'], [.35, '#143c5e'], [.48, '#2b6890'], [.51, '#73bbdf'], [.56, '#28577e'], [.75, '#142d49'], [1, '#07152a']] as const) {
      sky.addColorStop(position, color);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 512);
  });

  const contact = paint(256, 256, ctx => {
    const light = ctx.createRadialGradient(128, 128, 5, 128, 128, 128);
    light.addColorStop(0, '#79d8ff3a');
    light.addColorStop(.62, '#2b95ed25');
    light.addColorStop(1, '#139eff00');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 256, 256);
  });

  const add = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `turntable-${name}`;
    group.add(mesh);
    return mesh;
  };
  const basic = (options: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ fog: false, ...options });
  const wall = add('wall', new THREE.CylinderGeometry(16, 16, 13, 64, 1, true), basic({ map: backdrop, side: THREE.BackSide }));
  wall.position.y = 3.3;

  const base = add('stage-base', new THREE.CircleGeometry(16, 64), basic({ color: '#0b2742' }));
  base.rotation.x = -Math.PI / 2;
  base.position.y = -1.5;
  const floor = add('lower-light', new THREE.CircleGeometry(6, 56), basic({ map: contact, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.48;

  const silhouette = [[0, -.42], [2.5, -.42], [3.04, -.33], [3.31, -.16], [3.43, -.045], [3.38, TOP]] as const;
  const edge = add('suspended-body', new THREE.LatheGeometry(silhouette.map(([x, y]) => new THREE.Vector2(x, y)), 104),
    new THREE.MeshStandardMaterial({ color: '#1263af', metalness: .54, roughness: .33, fog: false }));
  edge.material.side = THREE.DoubleSide;
  const top = add('plate', new THREE.CircleGeometry(TURNTABLE_RADIUS, 104), basic({ map: plate }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = TOP;

  const rim = add('rim-light', new THREE.TorusGeometry(3.397, .026, 6, 104), basic({ color: '#61c9f7' }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = -.053;

  return {
    group,
    update(centre, heading, spin) {
      group.position.copy(centre);
      group.rotation.set(0, heading, 0);
      top.rotation.z = spin;
    },
    dispose() {
      group.removeFromParent();
      for (const object of group.children) if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
      for (const texture of [plate, backdrop, contact]) texture.dispose();
    },
  };
}
