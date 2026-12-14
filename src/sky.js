import * as THREE from 'three';

// EvrenGezer Studio v1.0 - Gokyuzu kubbesi: renk gecisi, yildizlar, ay/gunes diski ve bulutlar (GLSL, harici dosya yok)
// Kamerayi takip eder; tema karisimi uniform'larla gelir.

const vert = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const frag = `
precision highp float;
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uMoonCol;
uniform vec3 uMoonDir;
uniform float uMoon;
uniform float uStars;
uniform float uClouds;
uniform float uFlash;
uniform float uTime;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uTop, pow(h, 0.5));
  if (d.y < 0.0) col = uHorizon * (1.0 + d.y * 0.5);

  // Yildizlar
  vec2 uv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0)));
  vec2 g = uv * vec2(150.0, 75.0);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float r = hash21(id);
  float star = step(0.982, r) * smoothstep(0.4, 0.0, length(f)) * (0.4 + 0.6 * hash21(id + 7.0));
  star *= 0.75 + 0.25 * sin(uTime * 2.0 + r * 40.0);
  col += vec3(star) * uStars * smoothstep(0.02, 0.3, d.y);

  // Ay / gunes
  float md = dot(d, normalize(uMoonDir));
  float disc = smoothstep(0.9984, 0.9991, md);
  float glow = pow(max(md, 0.0), 90.0) * 0.7 + pow(max(md, 0.0), 9.0) * 0.14;
  col += uMoonCol * (disc * 1.3 + glow) * uMoon;

  // Bulutlar (yavasca kayar)
  if (uClouds > 0.01 && d.y > -0.05) {
    vec2 cp = d.xz / (d.y + 0.35) * 1.4 + vec2(uTime * 0.012, uTime * 0.006);
    float n = fbm(cp);
    float mask = smoothstep(0.5, 0.78, n) * uClouds * smoothstep(-0.02, 0.28, d.y);
    vec3 cloudCol = mix(uHorizon, uTop, 0.35) * 0.55 + uHorizon * 0.55 + uMoonCol * 0.06 * uMoon;
    col = mix(col, cloudCol, mask * 0.75);
  }

  col += uFlash * vec3(0.55, 0.6, 0.78);
  gl_FragColor = vec4(col, 1.0);
}`;

export class Sky {
  constructor(scene, radius = 200) {
    this.uniforms = {
      uTop: { value: new THREE.Color('#02040a') },
      uHorizon: { value: new THREE.Color('#0d1624') },
      uMoonCol: { value: new THREE.Color('#e8f1ff') },
      uMoonDir: { value: new THREE.Vector3(25, 45, 20) },
      uMoon: { value: 0.85 },
      uStars: { value: 0.9 },
      uClouds: { value: 0.3 },
      uFlash: { value: 0 },
      uTime: { value: 0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    scene.add(this.mesh);
  }

  // th: tema karisimi (themes.js), t: saniye, flash: simsek parlamasi 0..1
  apply(th, t, flash) {
    const u = this.uniforms;
    u.uTop.value.copy(th.skyTop);
    u.uHorizon.value.copy(th.skyHorizon);
    u.uMoonCol.value.copy(th.moonColor);
    u.uMoonDir.value.set(th.sunX, th.sunY, th.sunZ);
    u.uMoon.value = th.moon;
    u.uStars.value = th.stars;
    u.uClouds.value = th.clouds;
    u.uFlash.value = flash;
    u.uTime.value = t;
  }

  follow(cameraPos) {
    this.mesh.position.copy(cameraPos);
  }
}
