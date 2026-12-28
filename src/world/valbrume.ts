import * as THREE from 'three';
import { VALBRUME, VALBRUME_GALLERY, VALBRUME_RESERVOIR, VALBRUME_VILLAGE } from '../tracks/valbrume';
import { getRoadSample, sceneryPoint, SHOULDER_HALF_WIDTH } from '../track';
import { alpineChalet } from '../procedural/alpine/chalet';
import { alpineChapel } from '../procedural/alpine/chapel';
import { alpineDam } from '../procedural/alpine/dam';
import { alpineGroundMaterial } from '../procedural/alpine/ground';
import { alpineSnowBankColor, alpineSnowBankHeight } from '../procedural/alpine/snowBanks';
import { drawSnowGallery, GALLERY_HEADROOM } from '../procedural/alpine/snowGallery';
import { alpineSnowRock } from '../procedural/alpine/snowRock';
import { buildMassif, CELL, massifHeight, type Massif } from '../procedural/massif';
import { createDetailBatch, type DetailGenerator } from '../procedural/stageDetails/batch';
import { plant, plantWidth, winterTree } from '../procedural/vegetation';
import { setWaterAtmosphere, waterMaterial } from '../procedural/water';
import { addInstances, ease, getMatrix, getRoadClearance, getTerrainStrip, hash, isCleared, type Chunk, type WorldTheme } from './common';
import { forestPines, massifMesh } from './touge';

const noColor = new THREE.Color();
const outcropGeometries = [alpineSnowRock(2.4, 2.65, 23), alpineSnowRock(3.4, 2.8, 43)];
const offsets = [.0, .45, 1.15, 2.6, 4.5, 6.7, 8.7, 11.1, 14, 18, 22, 26, 31, 36, 41, 46];
const river = { start: 10180, end: 11980 };
const riverNear = (s: number) => -22 - 3.6 * Math.sin(s / 91);
const riverFar = (s: number) => riverNear(s) - 8 - 2 * Math.sin(s / 61);

function reservoir() {
  const sample = getRoadSample(VALBRUME_RESERVOIR);
  const center = sceneryPoint(sample, 104);
  const forward = sample.forward.clone().setY(0).normalize();
  const across = sample.right.clone().negate();
  const level = sample.position.y - 9.5;
  const damDistance = VALBRUME_RESERVOIR - 115;
  const damRoad = getRoadSample(damDistance);
  const dam = sceneryPoint(damRoad, 87);
  dam.y = level - 9.6;
  const spillway = damRoad.forward.clone().setY(0).normalize();
  const length = 175, width = 76;
  const radius = (x: number, z: number) => {
    const dx = x - center.x, dz = z - center.z;
    return Math.hypot((dx * forward.x + dz * forward.z) / length, (dx * across.x + dz * across.z) / width);
  };
  const distanceFromDam = (x: number, z: number) => (x - dam.x) * spillway.x + (z - dam.z) * spillway.z;
  return {
    level, radius, dam, damDistance, damHeading: damRoad.heading,
    bankHeight(x: number, z: number, terrain: number) {
      const r = radius(x, z);
      if (r >= 1.65) return terrain;
      // The water mesh ends under this bank, including the coarsely sampled far shore.
      const shore = level + 17 * ease(.69, 1.13, r) - 10;
      const rim = THREE.MathUtils.lerp(shore, Math.max(shore, terrain), ease(.91, 1.17, r));
      const bank = r <= .91 ? Math.min(terrain, shore) : THREE.MathUtils.lerp(rim, terrain, ease(1.20, 1.65, r));
      const along = distanceFromDam(x, z);
      const lateral = Math.abs((x - dam.x) * spillway.z - (z - dam.z) * spillway.x);
      const channel = ease(-102, -20, along) * (1 - ease(-3, 5, along)) * (1 - ease(27, 41, lateral));
      return THREE.MathUtils.lerp(bank, Math.min(bank, level - 8.8), channel);
    },
    water() {
      const rim = Array.from({ length: 96 }, (_, i) => {
        const angle = i * Math.PI * 2 / 96;
        return center.clone().addScaledVector(across, 1.16 * width * Math.cos(angle))
          .addScaledVector(forward, 1.16 * length * Math.sin(angle));
      });
      const outline: THREE.Vector2[] = [];
      let from = rim[rim.length - 1];
      let before = distanceFromDam(from.x, from.z) - 2;
      for (const to of rim) {
        const after = distanceFromDam(to.x, to.z) - 2;
        if ((after >= 0) !== (before >= 0)) {
          const intersection = from.clone().lerp(to, before / (before - after));
          outline.push(new THREE.Vector2(intersection.x, -intersection.z));
        }
        if (after >= 0) outline.push(new THREE.Vector2(to.x, -to.z));
        from = to;
        before = after;
      }
      const geometry = new THREE.ShapeGeometry(new THREE.Shape(outline));
      geometry.rotateX(-Math.PI / 2).translate(0, level, 0);
      const mesh = new THREE.Mesh(geometry, waterMaterial('lake'));
      mesh.name = 'Valbrume reservoir';
      return mesh;
    },
  };
}

function vegetation(seed: number, height: number) {
  return height < 2 ? 'snowShrub' : winterTree(seed);
}

export function valbrumeTheme(): WorldTheme {
  let massif: Massif;
  let lake: ReturnType<typeof reservoir>;
  const villageLighting: ReturnType<typeof createDetailBatch>[] = [];
  const baseOffset = () => SHOULDER_HALF_WIDTH - .10;

  function ground(s: number, lateral: number, roadY: number) {
    const edge = Math.abs(lateral) - baseOffset();
    const side = Math.sign(lateral);
    const sample = getRoadSample(s);
    const p = sceneryPoint(sample, lateral);
    const crest = ease(1980, 4200, s) * (1 - ease(9250, 10150, s));
    const rise = -0.19 + crest * (.26 + .43 * Math.sin(s / 283 + .5) * side);
    const roughness = (.45 * Math.sin(s / 33 + lateral * .51) + .24 * Math.cos(s / 17 - lateral)) * ease(.7, 9, edge);
    const villageTerrace = ease(10160, 10285, s) * (1 - ease(10620, 10715, s)) * Number(side > 0);
    const near = roadY - .10 + edge * THREE.MathUtils.lerp(rise, -.055, villageTerrace) +
      roughness * (1 - .85 * villageTerrace) + alpineSnowBankHeight(s, edge, side);
    let y = THREE.MathUtils.lerp(near, massifHeight(massif, p.x, p.z), ease(21, 44, edge) * (1 - .68 * villageTerrace));
    if (s >= river.start && s <= river.end && lateral < 0) {
      const channel = ease(riverFar(s) - 5, riverFar(s) + 1, lateral) * (1 - ease(riverNear(s) - 1, riverNear(s) + 5, lateral));
      y = THREE.MathUtils.lerp(y, roadY - 6.8, channel * ease(river.start, river.start + 22, s) * (1 - ease(river.end - 22, river.end, s)));
    }
    return THREE.MathUtils.lerp(y, lake.bankHeight(p.x, p.z, y), ease(2, 13, edge));
  }

  function addVillage(chunk: Chunk) {
    if (chunk.end <= 10277 || chunk.start > 10620) return;
    const batch = createDetailBatch();
    const sites = [
      [10277, 19, 3], [10320, 22, 1], [10375, 17, 0], [10393, 33, 2],
      [VALBRUME_VILLAGE, 21, -1], [10491, 16, 3], [10519, 33, 2], [10546, 20, 1],
      [10582, 17, 0], [10620, 21, 2],
    ] as const;
    for (const [s, lateral, variant] of sites) {
      if (s < chunk.start || s >= chunk.end) continue;
      const generator: DetailGenerator = variant < 0 ? alpineChapel : alpineChalet;
      const [width, depth] = generator.size;
      const sample = getRoadSample(s), point = sceneryPoint(sample, lateral);
      if (getRoadClearance()?.blocks(point.x, point.z, Math.hypot(width, depth))) continue;
      const heights = [ground(s, lateral, sample.position.y)];
      for (const ds of [-depth, depth]) {
        for (const dx of [-width, width]) heights.push(ground(s + ds, lateral + dx, getRoadSample(s + ds).position.y));
      }
      point.y = Math.max(...heights) + .06;
      batch.draw(generator, point, sample.heading, {
        distance: s, side: 1, stage: 4, variation: Math.max(0, variant),
        accent: VALBRUME.accent, snow: true, foundation: point.y - Math.min(...heights) + .3,
      });
    }
    batch.flush(chunk.group);
    batch.finish();
    villageLighting.push(batch);
  }

  return {
    models: [], kerbs: false,
    mountainDepth: ['massif', 'terrain'],
    lamps: { spacing: 118, layout: 'alternate', lateralExtra: .46 },
    roofAt(distance) {
      return distance >= VALBRUME_GALLERY.start && distance <= VALBRUME_GALLERY.end ? GALLERY_HEADROOM - .24 : null;
    },
    materials: () => {
      const terrain = alpineGroundMaterial();
      const shoulder = terrain.clone();
      shoulder.vertexColors = false;
      shoulder.color.set('#cad7df');
      const road = new THREE.MeshStandardMaterial({ color: '#656b70', roughness: .94, metalness: .02 });
      road.userData.proceduralSurface = shoulder.userData.proceduralSurface = true;
      return {
        road, terrain, shoulder,
        white: new THREE.MeshStandardMaterial({ color: '#7b8e9d', roughness: .91 }),
        massif: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
        slopeRocks: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .98, flatShading: true }),
        gallery: new THREE.MeshStandardMaterial({ color: '#9c9e9a', roughness: .93, side: THREE.DoubleSide }),
        gallerySnow: new THREE.MeshStandardMaterial({ color: '#d0dbde', roughness: .96 }),
        galleryFrame: new THREE.MeshStandardMaterial({ color: '#9b9a90', roughness: .88 }),
      };
    },
    background(root, materials) {
      villageLighting.length = 0;
      lake = reservoir();
      massif = buildMassif({ floor: 1010, ridges: 23, alpine: true });
      for (let j = 0; j < massif.nz; j++) for (let i = 0; i < massif.nx; i++) {
        const k = j * massif.nx + i;
        if (massif.distance[k] < 13) continue;
        const x = massif.minX + i * CELL, z = massif.minZ + j * CELL;
        massif.height[k] = THREE.MathUtils.lerp(massif.height[k], lake.bankHeight(x, z, massif.height[k]),
          ease(14, 24, massif.distance[k]));
      }
      const terrain = massifMesh(massif, materials.massif, true);
      terrain.name = 'Valbrume alpine ridges';
      root.add(terrain);
      const lakeMesh = lake.water();
      root.add(lakeMesh);
      const riverMaterial = waterMaterial('river');
      const channel = getTerrainStrip(river.start + 17, river.end - 17, [riverFar, riverNear],
        (_s, _lateral, _i, roadY) => ({ y: roadY - 5.95, color: noColor }), 4);
      delete channel.userData.vegetationGround;
      const riverMesh = new THREE.Mesh(channel, riverMaterial);
      riverMesh.name = 'Valbrume river';
      root.add(riverMesh);

      const batch = createDetailBatch();
      batch.draw(alpineDam, lake.dam, lake.damHeading, {
        distance: lake.damDistance, side: 1, stage: 1, variation: 0, accent: VALBRUME.accent, snow: true, foundation: 0,
      });
      batch.flush(root);
      batch.finish();

      const clearance = getRoadClearance();
      for (const p of forestPines(massif, clearance)) {
        if (clearance && clearance.distance(p.x, p.z) < 49) continue;
        if (lake.radius(p.x, p.z) < 1.13) continue;
        const seed = p.x * .14 + p.z * .73;
        if (hash(seed) < .26 + .36 * ease(1460, 1550, p.y)) continue;
        plant(root, { ...p, kind: vegetation(seed, p.height), seed, distant: true });
      }
      return {
        update(elapsed) {
          lakeMesh.material.uniforms.time.value = riverMaterial.uniforms.time.value = elapsed;
        },
        setAtmosphere(atmosphere, glitter) {
          setWaterAtmosphere(lakeMesh.material, atmosphere, glitter);
          setWaterAtmosphere(riverMaterial, atmosphere, glitter);
          batch.light(atmosphere.lamps);
          for (const houses of villageLighting) houses.light(atmosphere.lamps);
        },
      };
    },
    chunk(chunk, materials) {
      const clearance = getRoadClearance();
      const tint = new THREE.Color();
      const stones: THREE.Matrix4[][] = [[], []];
      for (const side of [-1, 1]) {
        const crossSection = offsets.map(edge => side * (baseOffset() + edge));
        if (side < 0) crossSection.reverse();
        const geometry = getTerrainStrip(chunk.start, chunk.end, crossSection, (s, lateral, _i, roadY) => {
          const edge = Math.abs(lateral) - baseOffset();
          return { y: ground(s, lateral, roadY), color: alpineSnowBankColor(tint, s, edge, side) };
        }, 4);
        const bank = new THREE.Mesh(geometry, materials.terrain);
        bank.name = 'Valbrume roadside terrain';
        bank.receiveShadow = true;
        chunk.group.add(bank);

        for (let slot = Math.ceil((chunk.start - 5) / 8); slot * 8 < chunk.end; slot++) {
          const seed = slot * 1.7 + side * 83;
          const s = slot * 8 + hash(seed + 8) * 5;
          if (s < chunk.start || s >= chunk.end) continue;
          if (side > 0 && s > 10180 && s < 10710) continue;
          const road = getRoadSample(s);
          const wooded = .19 + .81 * ease(1150, 1850, s) * (1 - ease(5750, 7150, s));
          const crest = ease(6320, 7200, s) * (1 - ease(8650, 9420, s));
          const grove = .5 + .5 * Math.sin(s / 123 + side) * Math.cos(s / 251);
          for (const row of [0, 1]) {
            const plantKey = seed + row * 29;
            const skip = .23 - .18 * wooded * grove + .32 * crest + row * (.60 - .53 * wooded);
            if (hash(plantKey) < skip) continue;
            const lateral = side * (baseOffset() + 3.9 + row * 15 + hash(plantKey + 1) * 15);
            const p = sceneryPoint(road, lateral);
            const y = ground(s, lateral, road.position.y);
            const height = 1.1 + hash(plantKey + 9) ** (1.6 - .67 * wooded) * 14;
            if (side < 0 && s >= river.start && s <= river.end && lateral < riverNear(s) + 2 && lateral > riverFar(s) - 2) continue;
            if (lake.radius(p.x, p.z) < 1.08 || isCleared(s, lateral, y - road.position.y + height)) continue;
            const kind = vegetation(plantKey, height);
            if (clearance?.blocksAtHeight(p.x, p.z, plantWidth(kind, height, plantKey) / 2, y, y + height, SHOULDER_HALF_WIDTH)) continue;
            plant(chunk.detail, { x: p.x, y, z: p.z, kind, height, seed: plantKey });
          }
          if (hash(seed + 42) < .80 - .16 * crest) continue;
          const lateral = side * (baseOffset() + 4 + hash(seed + 85) * 13);
          const p = sceneryPoint(road, lateral);
          const y = ground(s, lateral, road.position.y);
          const scale = .48 + hash(seed + 33) * 1.6;
          if (isCleared(s, lateral, y - road.position.y + scale) || lake.radius(p.x, p.z) < .95 ||
            clearance?.blocksAtHeight(p.x, p.z, 2.3 * scale, y - .5, y + 2.4 * scale, SHOULDER_HALF_WIDTH)) continue;
          stones[slot & 1].push(getMatrix(s, lateral, y - road.position.y - .21 * scale,
            new THREE.Vector3(scale, scale, scale), hash(seed + 53) * Math.PI * 2));
        }
      }
      stones.forEach((placements, index) => {
        const rocks = addInstances(chunk.detail, outcropGeometries[index], materials.slopeRocks, placements, true);
        if (rocks) rocks.name = 'Valbrume slope rocks';
      });
      addVillage(chunk);
      drawSnowGallery(chunk, VALBRUME_GALLERY, materials);
    },
  };
}
