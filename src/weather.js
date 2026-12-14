import * as THREE from 'three';

// EvrenGezer Studio v1.0 - Hava parcaciklari: yagmur, kar, kul/kor.
// Konumlar GPU'da (t, tohum)'dan hesaplanir => deterministik; kamera hareket ederken parcaciklar kamera etrafinda sarilir.

const BOX = new THREE.Vector3(56, 32, 56);

const commonVert = `
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uBox;
uniform float uIntensity;
attribute vec4 aSeed; // x,y,z: konum (0..1), w: rastgele hiz/boyut
varying float vAlpha;

vec3 wrapPos(vec3 p, float fall, float sway) {
  vec3 q = p - uCam / uBox;
  q.y -= fall / uBox.y;
  q.x += sway / uBox.x;
  return uCam + (fract(q + 0.5) - 0.5) * uBox;
}
`;

function makeMaterial(kind) {
  const uniforms = {
    uTime: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uBox: { value: BOX.clone() },
    uIntensity: { value: 0.6 },
    uScale: { value: 400 },
    uColor: { value: new THREE.Color('#ffffff') }
  };

  if (kind === 'rain') {
    return new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `${commonVert}
        attribute float aEnd;
        void main() {
          float speed = 22.0 + aSeed.w * 8.0;
          vec3 w = wrapPos(aSeed.xyz, uTime * speed, 0.0);
          w.y += aEnd * 1.1;
          w.x += aEnd * 0.18;
          vAlpha = step(aSeed.w, uIntensity) * 0.38;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.01) discard;
          gl_FragColor = vec4(uColor, vAlpha);
        }`
    });
  }

  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: kind === 'ash' ? THREE.AdditiveBlending : THREE.NormalBlending,
    fog: false,
    vertexShader: `${commonVert}
      uniform float uScale;
      void main() {
        float rise = ${kind === 'ash' ? '-1.0' : '1.0'};
        float speed = ${kind === 'ash' ? '0.7' : '1.1'} * (0.5 + aSeed.w);
        float sway = sin(uTime * 0.8 + aSeed.w * 40.0) * ${kind === 'ash' ? '0.9' : '0.6'};
        vec3 w = wrapPos(aSeed.xyz, uTime * speed * rise, sway);
        vec4 mv = viewMatrix * vec4(w, 1.0);
        float size = ${kind === 'ash' ? '0.07' : '0.09'} * (0.6 + aSeed.w);
        gl_PointSize = clamp(size * uScale / max(0.1, -mv.z), 1.0, 14.0);
        vAlpha = step(aSeed.w, uIntensity) * ${kind === 'ash' ? '0.9' : '0.85'};
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        if (vAlpha < 0.01) discard;
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.15, d) * vAlpha;
        gl_FragColor = vec4(uColor, a);
      }`
  });
}

function seeds(count, withEnd) {
  const pos = new Float32Array(count * (withEnd ? 2 : 1) * 4);
  const end = withEnd ? new Float32Array(count * 2) : null;
  for (let i = 0; i < count; i++) {
    const a = Math.random();
    const b = Math.random();
    const c = Math.random();
    const d = Math.random();
    const reps = withEnd ? 2 : 1;
    for (let k = 0; k < reps; k++) {
      const o = (i * reps + k) * 4;
      pos[o] = a;
      pos[o + 1] = b;
      pos[o + 2] = c;
      pos[o + 3] = d;
      if (withEnd) end[i * 2 + k] = k;
    }
  }
  return { pos, end };
}

export class Weather {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);

    const rainSeeds = seeds(2600, true);
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rainSeeds.pos.length / 4 * 3), 3));
    rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(rainSeeds.pos, 4));
    rainGeo.setAttribute('aEnd', new THREE.BufferAttribute(rainSeeds.end, 1));
    this.rain = new THREE.LineSegments(rainGeo, makeMaterial('rain'));
    this.rain.material.uniforms.uColor.value.set('#a9bdd1');

    const mkPoints = (kind, n, color) => {
      const sd = seeds(n, false);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute('aSeed', new THREE.BufferAttribute(sd.pos, 4));
      const pts = new THREE.Points(geo, makeMaterial(kind));
      pts.material.uniforms.uColor.value.set(color);
      return pts;
    };
    this.snow = mkPoints('snow', 2200, '#f1f5f9');
    this.ash = mkPoints('ash', 900, '#ff8a3d');

    [this.rain, this.snow, this.ash].forEach((o) => {
      o.frustumCulled = false;
      o.visible = false;
      this.group.add(o);
    });
  }

  // weather: { type, intensity }; viewHeight: canvas piksel yuksekligi (nokta boyutu olcegi icin)
  update(camera, t, weather, viewHeight) {
    const active = { rain: this.rain, snow: this.snow, ash: this.ash }[weather.type] || null;
    [this.rain, this.snow, this.ash].forEach((o) => {
      o.visible = o === active;
    });
    if (!active) return;
    const u = active.material.uniforms;
    u.uTime.value = t;
    u.uCam.value.copy(camera.position);
    u.uIntensity.value = weather.intensity;
    if (u.uScale) u.uScale.value = viewHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
}
