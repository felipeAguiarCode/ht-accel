import * as T from 'three'
import { PI, clamp, smooth } from './geometry'

// A virtual photo bay. Intersect light directions with flat panels, keeping the
// long reflections straight when they cross a bonnet or a window.
export function softboxes(scene: T.Scene, renderer: T.WebGLRenderer) {
  const w = 1024,
    h = 512,
    data = new Uint16Array(w * h * 4),
    half = T.DataUtils.toHalfFloat
  const card = (x: number, y: number, width: number, height: number, roll = 0.065) => {
    return smooth(1, 1 - roll, Math.abs(x) / width) * smooth(1, 1 - roll, Math.abs(y) / height)
  }
  for (let j = 0; j < h; j++) {
    const v = ((j + 0.5) / h - 0.5) * PI,
      y = Math.sin(v),
      cos = Math.cos(v)
    for (let i = 0; i < w; i++) {
      const u = ((i + 0.5) / w - 0.5) * PI * 2,
        x = cos * Math.cos(u),
        z = cos * Math.sin(u)
      const k = (i + j * w) * 4
      const px = x / Math.abs(z),
        py = y / Math.abs(z),
        ux = x / y,
        uz = z / y
      const back = y > 0 ? 0.04 + 0.085 * y : 0.044 + 0.126 * Math.sin(-v * 1.74)
      let soft = 0,
        cool = 0,
        warm = 0
      if (y > 0) {
        soft += 2.01 * card(ux + 0.23, uz + 0.12, 1.23, 0.62, 0.48)
        soft += 3.2 * card(ux + 0.28, uz - 0.41, 0.94, 0.115, 0.32)
        cool += 3.6 * card(ux - 0.28, uz + 0.72, 0.91, 0.068, 0.27)
      }
      if (z > 0) {
        warm += 0.55 * card(px + 0.58, py - 0.68, 1.36, 0.68, 0.77)
        soft += 3.35 * card(px + 0.66, py - 0.92, 1.38, 0.113, 0.36)
        soft += 1.67 * card(px - 0.04, py - 0.195, 1.67, 0.032, 0.14)
        soft += 0.91 * card(px - 0.2, py + 0.588, 1.68, 0.27, 0.8)
        cool += 3.04 * card(px - 1.34, py - 0.32, 0.16, 0.53, 0.29)
      } else {
        const div = Math.abs(px * 2.5 - Math.round(px * 2.5))
        cool += 1.97 * card(px + 0.16, py - 0.55, 1.56, 0.38, 0.16) * smooth(0.01, 0.056, div)
        soft += 2.97 * card(px - 0.24, py - 1.27, 1.22, 0.056, 0.2)
        cool += 0.8 * card(px, py + 0.33, 2.4, 0.24, 0.86)
      }
      const wx = z / Math.abs(x),
        wy = y / Math.abs(x)
      if (x < 0) {
        warm += 2.79 * card(wx + 0.64, wy - 0.5, 0.18, 0.62, 0.48)
        soft += 1.25 * card(wx - 0.16, wy - 0.825, 0.99, 0.142, 0.49)
        soft += 0.92 * card(wx, wy + 0.31, 1.35, 0.109, 0.7)
        cool += 1.43 * card(wx - 0.55, wy - 0.29, 0.22, 0.025, 0.23)
      } else {
        warm += 2.51 * card(wx - 0.52, wy - 0.465, 0.37, 0.41, 0.55)
        soft += 3.8 * card(wx, wy - 0.964, 1.01, 0.114, 0.23)
        cool += 2.9 * card(wx + 0.81, wy - 0.24, 0.265, 0.031)
      }
      soft += back
      data[k] = half(soft + cool * 0.81 + warm * 1.04)
      data[k + 1] = half(soft + cool * 0.91 + warm * 0.972)
      data[k + 2] = half(soft + cool * 1.04 + warm * 0.881)
      data[k + 3] = half(1)
    }
  }
  const hdr = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  hdr.mapping = T.EquirectangularReflectionMapping
  hdr.needsUpdate = true
  const pm = new T.PMREMGenerator(renderer)
  scene.environment = pm.fromEquirectangular(hdr).texture
  hdr.dispose()
  pm.dispose()
  const bounce = new T.HemisphereLight(0xfff8f1, 0xb0a899, 0.21)
  scene.add(bounce)
  function sun(x: number, y: number, z: number, color: number) {
    const source = new T.DirectionalLight(color, 1)
    source.position.set(x, y, z)
    scene.add(source)
    return source
  }
  const key = sun(-3.1, 5, 3.18, 0xfff8f0)
  const rim = sun(0.68, 2.21, -4.61, 0xe8f2ff)
  const strip = sun(-2.1, 1, -3.6, 0xdde9fc)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  const map = key.shadow
  map.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048)
  Object.assign(map.camera, {
    near: 2.7,
    far: 10,
    left: -2.53,
    right: 2.53,
    bottom: -1.92,
    top: 2.74,
  })
  map.camera.updateProjectionMatrix()
  map.normalBias = 0.004
  map.bias = -0.00028
  map.radius = 3
  return (studio: boolean) => {
    key.intensity = studio ? 1.354 : 1.27
    rim.intensity = studio ? 0.83 : 1.37
    strip.intensity = studio ? 0.54 : 0.73
    bounce.intensity = studio ? 0.5 : 0.305
    scene.environmentIntensity = clamp(studio ? 1.04 : 0.832, 0, 1.25)
  }
}
