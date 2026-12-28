import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI, tex } from './geometry'

function randomSource(start: number) {
  let n = start
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
function landscape() {
  const rand = randomSource(67018),
    W = 8192,
    H = 1024
  const t = tex(W, H, (c) => {
    const bg = c.createLinearGradient(0, 0, 0, H)
    for (const [k, col] of [
      [0, '#030813'],
      [0.38, '#080f1a'],
      [0.64, '#102037'],
      [0.8, '#2b4768'],
      [0.918, '#7b98ac'],
      [0.97, '#efac75'],
      [1, '#273349'],
    ] as const)
      bg.addColorStop(k, col)
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 4700; i++) {
      const x = rand() * W,
        y = rand() * 890
      c.fillStyle = 'rgba(218,229,255,' + rand() * 0.57 + ')'
      c.fillRect(x, y, rand() * 1.7, rand() * 1.8)
    }
    const wave = (x: number, n: number, phase: number) => Math.sin((x / W) * 2 * PI * n + phase)
    for (let j = 0; j < 13; j++) {
      const y = 700 + rand() * 215
      c.beginPath()
      for (let i = 0; i <= W; i += 2) {
        const h =
          wave(i, 7, j * 35) * 17 +
          wave(i, 19, j * 45) * 8 +
          wave(i, 33, j) * 3 +
          wave(i, 92, j) * 1.6 +
          rand() * 0.65
        c.lineTo(i, y + h)
      }
      c.lineTo(W, H)
      c.lineTo(0, H)
      c.closePath()
      const cloud = c.createLinearGradient(0, y - 12, 0, y + 39)
      cloud.addColorStop(0, 'rgba(116,153,193,.052)')
      cloud.addColorStop(1, 'rgba(36,52,85,0)')
      c.fillStyle = cloud
      c.fill()
    }
    for (let j = 0; j < 5; j++) {
      const y = 868 + j * 30,
        skyline: number[] = []
      const grad = c.createLinearGradient(0, y - 15, 0, H)
      grad.addColorStop(0, ['#445e79', '#324863', '#203852', '#172841', '#0c1727'][j])
      grad.addColorStop(1, ['#9eaabc', '#778eaa', '#557084', '#395069', '#142133'][j])
      c.fillStyle = grad
      c.beginPath()
      for (let i = 0; i <= W; i++) {
        let h = 0
        for (let n = 0; n < 8; n++)
          h +=
            wave(i, Math.floor((3.73 + j * 1.15) * 2.31 ** n), j * 9 + n * n + 2) *
            Math.pow(0.48, n)
        skyline[i] = y + h * (39 - j * 5) + rand() * (0.8 + j * 0.42)
        c.lineTo(i, skyline[i])
      }
      c.lineTo(W, H)
      c.lineTo(0, H)
      c.closePath()
      c.fill()
      if (j < 2) continue
      for (let i = 0; i < 140; i++) {
        const x = rand() * W,
          at = y + rand() * 21
        for (let n = 0; n < 16; n++) {
          if (skyline[Math.floor(x + 50)] > at - 6) continue
          c.fillStyle = rand() > 0.48 ? 'rgba(252,168,96,.46)' : 'rgba(162,211,255,.44)'
          c.fillRect(x + rand() * 101, at + rand() * 8, rand() * 2 + 0.75, 1.05)
        }
      }
    }
    for (let i = 0; i < 2100; i++) {
      const x = rand() * W,
        h = rand() ** 3 * 20 + 4
      c.fillStyle = '#0d1925'
      c.fillRect(x, H - h, 3 + rand() * 8, h)
      for (let n = 0; n < 4; n++) {
        c.fillStyle = rand() > 0.6 ? '#ffe4a1' : '#7fa7c8'
        c.fillRect(x + rand() * 4, H - rand() * h, rand() * 1.65, 1)
      }
    }
    for (let i = 0; i < 355; i++) {
      const x = rand() * W,
        y = 1002 + rand() * 20,
        r = rand() ** 2 * 10 + 2
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#fff3c9')
      g.addColorStop(0.083, '#ffbf69')
      g.addColorStop(0.24, '#ff9a3c60')
      g.addColorStop(1, '#ee812200')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })
  t.wrapS = T.RepeatWrapping
  return t
}
function asphalt() {
  const rand = randomSource(19592),
    n = 512
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = rand() * 255
    data[i * 4 + 1] = rand() * 255
    data[i * 4 + 2] = Math.pow(rand(), 4) * 255
    data[i * 4 + 3] = 255
  }
  const a = new T.DataTexture(data, n, n)
  a.wrapS = a.wrapT = T.RepeatWrapping
  a.minFilter = T.LinearMipmapLinearFilter
  a.magFilter = T.LinearFilter
  a.generateMipmaps = true
  a.needsUpdate = true
  return a
}
export function createRoad(scene: T.Scene) {
  const background = landscape()
  const sky = new T.Mesh(
    new T.CylinderGeometry(33, 33, 25, 128, 1, true),
    new T.MeshBasicMaterial({ side: T.BackSide, map: background, toneMapped: false }),
  )
  sky.position.y = 12.38
  scene.add(sky)
  const small = matchMedia('(pointer:coarse)').matches
  const floor = new Reflector(new T.PlaneGeometry(120, 120), {
    textureWidth: small ? 576 : 960,
    textureHeight: small ? 384 : 552,
    multisample: 0,
    shader: {
      uniforms: {
        tDiffuse: { value: null },
        color: { value: null },
        textureMatrix: { value: null },
        lit: { value: 1 },
        stop: { value: 0 },
        night: { value: 1 },
        noiseMap: { value: null },
      },
      vertexShader: `
       uniform mat4 textureMatrix;
       varying vec4 projection;
       varying vec3 wp;
       void main(){
         projection=textureMatrix*vec4(position,1.);
         wp=(modelMatrix*vec4(position,1.)).xyz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
      fragmentShader: `
       uniform sampler2D tDiffuse,noiseMap;
       uniform float lit,stop,night;
       varying vec4 projection;
       varying vec3 wp;
       float sat(float x){return clamp(x,0.,1.);}
       float square(float x){return x*x;}
       void main(){
         vec2 p=wp.xz;
         vec2 auv=p*vec2(.39,.6);
         vec3 grit=texture2D(noiseMap,auv).rgb;
         vec2 large=texture2D(noiseMap,p*.005).rg;
         float pool=smoothstep(.235,.78,large.r*.54+texture2D(noiseMap,p*.016).g*.46);
         float grain=.65*grit.r+.26*grit.b+.19*grit.g;
         vec2 uv=projection.xy/projection.w;
         float dist=length(p);
         float fuzz=mix(.087,.004+.015*sat(dist*.39),night);
         vec2 offset=(grit.rg-.5)*vec2(.64,2.23)+(.5-large)*.33;
         vec2 samplePos=uv+offset*fuzz*mix(.12,.46+.97*(1.-pool),night);
         vec3 mirror=texture2D(tDiffuse,samplePos).rgb*.34;
         for(int j=1;j<=3;j++){
           vec2 d=vec2(float(j)*.00054,float(j)*fuzz*.265);
           mirror+=.11*(texture2D(tDiffuse,samplePos+d).rgb+texture2D(tDiffuse,samplePos-d).rgb);
         }
         vec2 box=max(abs(p)-vec2(1.764,.546),0.);
         float ao=1.-.965*exp(-dot(box,box)*5.2);
         ao*=1.-.8*exp(-square((abs(p.x+.0095)-1.4685)/.25)-square((abs(p.y)-.926)/.23));
         float fog=smoothstep(7.,34.,dist);
         float strip=1.-smoothstep(.034,.04,abs(abs(p.y)-3.2));
         float base=.022+.052*exp(-.12*dist*dist);
         vec3 ground=vec3(.46,.62,.83)*(base*(.52+grain*1.02)*(.75+large.g*.49)+.042*strip);
         vec3 col=ground+mirror*(.115+.155*pool+.06*grit.g);
         float tail=exp(-square((p.x-2.31)/.89)-square((abs(p.y)-.68)/.204));
         float beam=exp(-square((p.x+4.46)/2.35)-square((abs(p.y)-.637)/.804))*smoothstep(2.,2.84,-p.x);
         float bulb=exp(-square((p.x+2.49)/.71)-square((abs(p.y)-.591)/.19));
         vec3 local=vec3(.85,.7,.48)*(.197*beam+.22*bulb)*lit+vec3(.97,.014,.005)*tail*(lit*.19+.48*stop);
         col+=local*(grain+.46*pool);
         col=mix(col,vec3(.011,.019,.034),fog);
         vec3 studio=vec3(.052,.06,.075)*(.33+exp(-.067*dist*dist)*1.95)+mirror*.107+local*.25;
         studio=mix(studio,vec3(.0251,.032,.0409),smoothstep(7.,23.,dist));
         gl_FragColor=vec4(mix(studio,col,night)*ao,1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
         if(night<.5){
           vec2 delta=p-cameraPosition.xz;
           vec2 toCamera=normalize(cameraPosition.xz+vec2(.000001));
           float behind=dot(-p,toCamera);
           float across=dot(p,vec2(toCamera.y,-toCamera.x));
           float sweep=smoothstep(1.35,13.,behind+dist*.15);
           float ratio=sat(.89-.036*dist+.10*across);
           float level=.505+.114*exp(-square((dist-1.3)*.367))-.179*sweep+.069*ratio;
           level+=.041*exp(-square((across+1.82)*.85)-square((behind+.86)*.38));
           level+=.02*(large.x-.5)+.048*(grain-.50);
           vec3 vinyl=vec3(.995,.998,1.)*level;
           vinyl=mix(vinyl,vec3(.247,.259,.275),smoothstep(7.,24.,dist));
           vec2 edge=max(abs(p+vec2(.018,0.))-vec2(1.662,.572),0.);
           float occlusion=1.-.75*exp(-dot(edge,edge)*3.05);
           vec2 shadowEdge=max(abs(p-vec2(.196,-.196))-vec2(1.852,.704),0.);
           occlusion*=1.-.49*exp(-dot(shadowEdge,shadowEdge)*1.91);
           float tx=min(abs(p.x+1.478),abs(p.x-1.459));
           vec2 toe=max(vec2(tx,abs(abs(p.y)-.927))-vec2(.076,.104),0.);
           occlusion*=1.-.973*exp(-dot(toe,toe)*340.);
           occlusion*=1.-.64*exp(-square(tx/.254)-square((abs(p.y)-.927)/.178));
           vec3 finished=(vinyl+.053*clamp(mirror,vec3(0.),vec3(.85))+local*.362)*occlusion;
           gl_FragColor.rgb=mix(finished,vec3(.247,.259,.275),smoothstep(19.,33.,dist));
         }
       }`,
    },
  })
  floor.rotation.x = -PI / 2
  floor.position.y = -0.002
  const uniforms = (floor.material as T.ShaderMaterial).uniforms
  uniforms.noiseMap.value = asphalt()
  scene.add(floor)
  return (studio: boolean, on: boolean, brake: boolean) => {
    uniforms.lit.value = +on
    uniforms.stop.value = +brake
    uniforms.night.value = studio ? 0 : 1
    sky.visible = !studio
    scene.background = new T.Color(studio ? 0x3f4246 : 0x040812)
  }
}
