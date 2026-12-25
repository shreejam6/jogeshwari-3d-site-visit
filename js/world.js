import * as THREE from '../vendor/three.module.min.js';
import { M, X, Z, H, FLOOR, STILT, buildFlat, buildSite, atlas, FLATMAP, SITEMAP } from './plan.js';

export const QUAD = { 1: [1, -1], 2: [-1, -1], 3: [-1, 1], 4: [1, 1] }; // flat 01..04: mirror of the traced flat (04)
export const floorY = n => STILT + .2 + (n - 1) * FLOOR;
const rnd = (s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296)))(7);

// ---------- painted textures
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c }
function tex(c, sx = 1, sy = sx, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / sx, 1 / sy); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
function speck(g, w, h, n, a, cols) { for (let i = 0; i < n; i++) { g.globalAlpha = rnd() * a; g.fillStyle = cols[rnd() * cols.length | 0]; const s = .6 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, s, s) } g.globalAlpha = 1 }
function veins(g, x, y, w, h, n, col, a) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = col;
  for (let i = 0; i < n; i++) { let px = x + rnd() * w, py = y + rnd() * h, d = .6 + rnd() * .5; g.globalAlpha = a * (.3 + rnd()); g.lineWidth = .6 + rnd() * 2.4; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 14; k++) { d += (rnd() - .5) * .9; px += Math.cos(d) * w * .06; py += Math.sin(d) * w * .06; g.lineTo(px, py) } g.stroke() }
  g.restore();
}
function wood(c0, cols, a = .22) { return canvas(512, 512, (g, w, h) => { g.fillStyle = c0; g.fillRect(0, 0, w, h); for (let i = 0; i < 620; i++) { g.globalAlpha = rnd() * a; g.strokeStyle = cols[rnd() * cols.length | 0]; g.lineWidth = .5 + rnd() * 2.6; const x = rnd() * w, b = (rnd() - .5) * 14; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + b, h * .33, x - b, h * .66, x, h); g.stroke() } }) }
const T = {
  tile: () => tex(canvas(1024, 1024, (g, w, h) => { for (let i = 0; i < 2; i++) { g.fillStyle = i ? '#ebe7df' : '#eeeae3'; g.fillRect(i * w / 2, 0, w / 2, h); veins(g, i * w / 2, 0, w / 2, h, 9, '#b9ad9c', .16) } g.fillStyle = '#c3bbae'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 3, h); g.fillRect(0, 0, w, 3) }), 1.22),
  marble: () => tex(canvas(1024, 1024, (g, w, h) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { g.fillStyle = ['#dcdde0', '#e3e3e5', '#d6d8dc'][rnd() * 3 | 0]; g.fillRect(c * w / 2, r * h / 4, w / 2, h / 4); veins(g, c * w / 2, r * h / 4, w / 2, h / 4, 12, '#868c98', .22) } g.fillStyle = '#b8bac0'; for (let r = 0; r < 4; r++) g.fillRect(0, r * h / 4, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h) }), 1.2),
  bathfloor: () => tex(canvas(512, 512, (g, w, h) => { for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { g.fillStyle = ['#8f867c', '#968d83', '#887f76'][rnd() * 3 | 0]; g.fillRect(c * w / 2, r * h / 2, w / 2, h / 2) } speck(g, w, h, 5000, .2, ['#6b635b', '#b3aaa0']); g.fillStyle = '#6f675f'; g.fillRect(0, 0, w, 4); g.fillRect(0, h / 2, w, 4); g.fillRect(0, 0, 4, h); g.fillRect(w / 2, 0, 4, h) }), .6),
  brick: () => tex(canvas(1024, 768, (g, w, h) => { g.fillStyle = '#b39484'; g.fillRect(0, 0, w, h); const c = ['#a65a45', '#b0634c', '#9f5441', '#b56a52', '#aa5f4a']; for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { g.fillStyle = c[rnd() * 5 | 0]; g.fillRect(k * 256 + (r % 2 ? 128 : 0) + 3, r * 96 + 3, 250, 90) } speck(g, w, h, 9000, .16, ['#7d3f2f', '#d08a72']) }), .92, .64),
  oak: () => tex(wood('#cdab7e', ['#a67f50', '#e2c79f', '#b98f5f']), .7), walnut: () => tex(wood('#6b4a34', ['#432b1c', '#8a6447', '#5a3b28'], .35), .8),
  door: () => tex(wood('#3f2a20', ['#23150e', '#5a3f31'], .35), .7), fin: () => tex(wood('#8a6a50', ['#6d503a', '#a5836a'], .25), .8),
  deck: () => tex(canvas(512, 512, (g, w, h) => { g.drawImage(wood('#a9713f', ['#7f4f27', '#c78f5a'], .3), 0, 0); g.fillStyle = '#5b3719'; for (let i = 0; i < 6; i++) g.fillRect(i * w / 6, 0, 3, h) }), .72),
  granite: () => tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); speck(g, w, h, 7000, .5, ['#3b3e42', '#0a0a0b', '#5d6167']) }), .5),
  rug: () => { const c = canvas(1024, 1536, (g, w, h) => { const n = 8, s = w / n, t = h / 14, co = ['#1f5b82', '#8fc0d6', '#e8e4dd', '#b4aaa2', '#2f86ab', '#17344d', '#d9d5ce']; for (let r = 0; r < 14; r++) for (let k = -1; k <= n * 2; k++) { g.fillStyle = co[rnd() * 7 | 0]; const x = k * s / 2, u = (k + r) % 2 === 0; g.beginPath(); if (u) { g.moveTo(x, (r + 1) * t); g.lineTo(x + s, (r + 1) * t); g.lineTo(x + s / 2, r * t) } else { g.moveTo(x, r * t); g.lineTo(x + s, r * t); g.lineTo(x + s / 2, (r + 1) * t) } g.fill() } speck(g, w, h, 40000, .14, ['#fff', '#000']) }); return tex(c) },
  art: () => tex(canvas(512, 384, (g, w, h) => { g.fillStyle = '#f3efe8'; g.fillRect(0, 0, w, h); for (const [x, y, r, a, c] of [[210, 190, 105, .5, '#1d6578'], [295, 150, 90, -.5, '#f0ad62'], [330, 240, 85, .9, '#36a781'], [175, 270, 70, -.9, '#e76b6b']]) { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = .88; g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r * .45, r, 0, 0, 7); g.fill(); g.restore() } })),
  throw: () => tex(canvas(256, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e9ece4' : '#7d9a80'; g.fillRect(i * 16, 0, 16, h) } }), .9),
  fabric: () => tex(canvas(256, 256, (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 3) { g.globalAlpha = .12 + rnd() * .1; g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(0, i, w, 1.4); g.fillRect(i, 0, 1.4, h) } }), .16),
  paver: () => tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#7c7872'; g.fillRect(0, 0, w, h); const c = ['#b4aea5', '#a9a39a', '#bdb7ae', '#a39c93']; for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { g.fillStyle = c[rnd() * 4 | 0]; g.fillRect(k * 128 + (r % 2 ? 64 : 0) + 2, r * 64 + 2, 124, 60) } speck(g, w, h, 9000, .2, ['#6b665f', '#ddd']) }), .8),
  stone: () => tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#b9b2a8'; g.fillRect(0, 0, w, h); speck(g, w, h, 16000, .4, ['#8f877c', '#dcd6cd', '#6f685f']) }), .7),
  road: () => tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#55565a'; g.fillRect(0, 0, w, h); speck(g, w, h, 30000, .35, ['#2f3033', '#86888c', '#6a6b6f']) }), 2.5),
  grass: () => tex(canvas(1024, 1024, (g, w, h) => { g.fillStyle = '#5f7d3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60000; i++) { g.globalAlpha = .1 + rnd() * .35; g.strokeStyle = ['#3f5a24', '#86a24f', '#6f8f42', '#4d6b2c'][rnd() * 4 | 0]; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 6, y - 3 - rnd() * 7); g.stroke() } }), 5),
  soil: () => tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#a08c6d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.globalAlpha = .07; g.fillStyle = rnd() < .5 ? '#71803f' : '#c4ae8a'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 20 + rnd() * 60, 0, 7); g.fill() } g.globalAlpha = 1; speck(g, w, h, 16000, .3, ['#6f5d42', '#cdb995', '#66763a']) }), 9),
};
const tc = {}; const map = n => tc[n] ??= T[n]();
// colour, roughness, extras
const MAT = {
  wall: ['#f6f4ef', .85], white: ['#f4f4f2', .45], ceil: ['#f7f5f1', .9], slab: ['#e9e6e0', .8], column: ['#77716b', .8],
  tile: ['#fff', .16, { t: 'tile' }], marble: ['#fff', .14, { t: 'marble' }], bathfloor: ['#fff', .6, { t: 'bathfloor' }], terrace: ['#cfc6b8', .7, { t: 'stone' }], stone: ['#fff', .35, { t: 'stone' }],
  brick: ['#fff', .75, { t: 'brick' }], fin: ['#fff', .55, { t: 'fin', wood: 1 }], oak: ['#fff', .5, { t: 'oak', wood: 1 }], walnut: ['#fff', .42, { t: 'walnut', wood: 1 }], door: ['#fff', .35, { t: 'door', wood: 1 }], deck: ['#fff', .5, { t: 'deck', wood: 1 }],
  alu: ['#2d3032', .35, { m: .6 }], metal: ['#26282a', .4, { m: .5 }], steel: ['#c3c7ca', .28, { m: .85 }], hood: ['#6d6d6f', .6], sinkin: ['#8b8f92', .3, { m: .4 }], mirror: ['#dfe7ea', .03, { m: 1 }],
  sofa: ['#6b6763', .9, { t: 'fabric' }], sofa2: ['#847f79', .9, { t: 'fabric' }], seat: ['#d9cdb9', .9, { t: 'fabric' }], cushA: ['#1d6578', .9, { t: 'fabric' }], cushB: ['#e7a659', .9, { t: 'fabric' }], cushC: ['#36a781', .7], cushD: ['#b98f7c', .9, { t: 'fabric' }],
  duvet: ['#a9a8a6', .92, { t: 'fabric' }], throw: ['#fff', .92, { t: 'throw' }], bedblue: ['#33456b', .85, { t: 'fabric' }], matt: ['#d8d0c2', .95, { t: 'fabric' }], curtain: ['#d9d3c7', .92, { t: 'fabric' }], curtain2: ['#9fb6b6', .92, { t: 'fabric' }],
  rug: ['#fff', .95, { t: 'rug' }], art: ['#fff', .7, { t: 'art' }], terra: ['#a4572f', .5], panel: ['#d3c08d', .6], black: ['#141517', .25], granite: ['#fff', .12, { t: 'granite' }], cab: ['#e9e4d9', .35],
  road: ['#fff', .9, { t: 'road' }], pave: ['#d6cfc4', .85, { t: 'stone' }], paver: ['#fff', .8, { t: 'paver' }], grass: ['#fff', .95, { t: 'grass' }], soil: ['#fff', .95, { t: 'soil' }], bed: ['#5a4632', .95],
};

export function makeWorld(cv, imgs, small) {
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .06, 1400);
  scene.fog = new THREE.Fog('#cfd8e0', 60, 620);

  // ---------- baked light: red = sky, green = lamps, blue = bounced sun
  const lt = im => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t };
  const LM = { flat: lt(imgs.flat), site: lt(imgs.site) };
  const U = { sky: { value: new THREE.Color() }, lamp: { value: new THREE.Color() }, boost: { value: 1.5 }, glow: { value: 0 } };
  const bounce = [0, 1, 2, 3, 4].map(() => ({ value: new THREE.Color() })); // one per flat direction, 0 = common parts
  const cache = {};
  function mat(name, set, q) {
    const key = name + set + q; if (cache[key]) return cache[key];
    let m;
    if (name === 'glass') {
      m = new THREE.MeshStandardMaterial({ color: '#33474e', roughness: .02, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 1.5, depthWrite: false });
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);diffuseColor.a=mix(opacity,.85,fr);\n#include <opaque_fragment>') };
    } else if (name === 'glow') {
      m = new THREE.MeshBasicMaterial({ color: '#ffe2b4' }); m.onBeforeCompile = s => { s.uniforms.uG = U.glow; s.fragmentShader = 'uniform float uG;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=.75+uG*2.2;\n#include <opaque_fragment>') };
    } else {
      const [c, r, o = {}] = MAT[name] || ['#f0f', .5];
      m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: o.m || 0, map: o.t ? map(o.t) : null, envMapIntensity: 1 });
      if (set) m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uL: { value: LM[set] }, uS: U.sky, uW: U.lamp, uB: bounce[q], uK: U.boost });
        s.vertexShader = 'attribute vec2 lm;varying vec2 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=lm;');
        s.fragmentShader = 'uniform sampler2D uL;uniform vec3 uS,uW,uB;uniform float uK;varying vec2 vL;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', `
          vec3 bk=texture2D(uL,vL).rgb;bk*=bk*bk;bk.g*=4.;bk.rb=bk.rb*uK/(1.+bk.rb*(uK-1.));
          irradiance=bk.r*uS+bk.g*uW+bk.b*uB;iblIrradiance=vec3(0.);
          radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(dot(bk,vec3(1.6,.35,1.2)),.015,1.);`);
      };
      m.customProgramCacheKey = () => 'b' + !!set;
    }
    return cache[key] = m;
  }

  // ---------- primitives to merged meshes
  function geo(prims, size) {
    const P = [], N = [], U1 = [], L = [], I = [];
    for (const p of prims) {
      const wd = MAT[p.m]?.[2]?.wood, a = p.a, b = p.b, s = [0, 1, 2].map(i => b[i] - a[i]);
      const lm = (f, u, v) => { const r = p.lm?.[f]; r ? L.push((r.x + .5 + u * (r.w - 1)) / size, (r.y + .5 + v * (r.h - 1)) / size) : L.push(0, 0) };
      if (p.t === 'c') {
        const n = s[0] > .5 ? 40 : 20, cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2, r = s[0] / 2; let o = P.length / 3;
        for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const t = i / n * Math.PI * 2; P.push(cx + Math.cos(t) * r, a[1] + j * s[1], cz + Math.sin(t) * r); N.push(Math.cos(t), 0, Math.sin(t)); U1.push(t * r, j * s[1]); lm(0, i / n, j) }
        for (let i = 0; i < n; i++) { const k = o + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
        for (const [y, ny] of [[b[1], 1], [a[1], -1]]) { o = P.length / 3; P.push(cx, y, cz); N.push(0, ny, 0); U1.push(0, 0); lm(1, .5, .5); for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); P.push(cx + c * r, y, cz + q * r); N.push(0, ny, 0); U1.push(c * r, q * r); lm(1, .5 + c / 2, .5 + q / 2) } for (let i = 1; i <= n; i++) ny > 0 ? I.push(o, o + i + 1, o + i) : I.push(o, o + i, o + i + 1) }
        continue;
      }
      const rr = p.r ? Math.min(p.r, ...s.map(v => v / 2 * .98)) : 0;
      for (let f = 0; f < 6; f++) {
        const ax = f >> 1, sg = f & 1 ? -1 : 1, ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, su = s[ua], sv = s[va];
        const grid = l => rr ? [0, rr * .35, rr, l - rr, l - rr * .35, l] : [0, l]; let gu = grid(su), gv = grid(sv);
        if (p.wave && su > .15 && ax !== 1) gu = Array.from({ length: 49 }, (_, i) => i / 48 * su);
        const o = P.length / 3, w = gu.length;
        for (const v of gv) for (const u of gu) {
          const q = [0, 0, 0], n = [0, 0, 0]; q[ax] = sg > 0 ? b[ax] : a[ax]; q[ua] = a[ua] + u; q[va] = a[va] + v; n[ax] = sg;
          if (rr) { let l = 0; for (let i = 0; i < 3; i++) { const c = Math.max(a[i] + rr, Math.min(b[i] - rr, q[i])); n[i] = q[i] - c; q[i] = c; l += n[i] * n[i] } l = Math.sqrt(l) || 1; for (let i = 0; i < 3; i++) { n[i] /= l; q[i] += n[i] * rr } }
          if (p.wave && gu.length > 9) { const t = u / .085 * Math.PI * 2; q[ax] += Math.sin(t) * .028; n[ua] = -Math.cos(t) * .8; const l = Math.hypot(...n); n.forEach((e, i) => n[i] = e / l) }
          P.push(...q); N.push(...n);
          if (p.map) U1.push(ax === 0 ? u / su : u / su, v / sv); else if (wd && su > sv) U1.push(q[va], q[ua]); else U1.push(q[ua], q[va]);
          lm(f, u / su, v / sv);
        }
        const fl = (sg > 0) === (ax === 2);
        for (let j = 0; j < gv.length - 1; j++) for (let i = 0; i < w - 1; i++) { const k = o + j * w + i; fl ? I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w) : I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1) }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U1, 2)); g.setAttribute('lm', new THREE.Float32BufferAttribute(L, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  function split(prims, size) { const o = {}; for (const p of prims) ((o[p.g] ??= {})[p.m] ??= []).push(p); for (const g in o) for (const m in o[g]) o[g][m] = geo(o[g][m], size); return o }
  const flat = buildFlat(), site = buildSite(); atlas(flat, ...FLATMAP); atlas(site, ...SITEMAP);
  const FG = split(flat, FLATMAP[0]), SG = split(site, SITEMAP[0]);
  const put = (parent, geos, set, q) => { for (const m in geos) { const e = new THREE.Mesh(geos[m], mat(m, set, q)); e.castShadow = m !== 'glass' && m !== 'glow'; e.receiveShadow = m !== 'glow'; if (m === 'glass') e.renderOrder = 5; parent.add(e) } };

  const ground = new THREE.Group(), roof = new THREE.Group(); put(ground, SG.ground, 'site', 0); put(roof, SG.roof, 'site', 0); scene.add(ground, roof);
  const floors = {}, picks = [];
  for (let n = 1; n <= 4; n++) {
    const F = floors[n] = { g: new THREE.Group(), core: new THREE.Group(), flats: {} }; put(F.core, SG['f' + n], 'site', 0); scene.add(F.g, F.core);
    for (let q = 1; q <= 4; q++) {
      const g = new THREE.Group(), shell = new THREE.Group(), ceil = new THREE.Group(), furn = new THREE.Group(); put(shell, FG.shell, 'flat', q); put(ceil, FG.ceil, 'flat', q);
      g.add(shell, ceil, furn); g.scale.set(QUAD[q][0], 1, QUAD[q][1]); g.position.y = floorY(n); F.g.add(g); F.flats[q] = { g, shell, ceil, furn, full: false };
      const x0 = X(197), x1 = X(896), z1 = Z(1241), bx = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, FLOOR, z1 + .02), new THREE.MeshBasicMaterial({ color: '#f0ad62', transparent: true, opacity: 0, depthWrite: false }));
      bx.position.set((x0 + x1) / 2 * QUAD[q][0], floorY(n) - .2 + FLOOR / 2, z1 / 2 * QUAD[q][1]); bx.userData = { n, q }; bx.visible = false; bx.scale.multiplyScalar(1.012); scene.add(bx); picks.push(bx);
    }
  }
  const furnish = (n, on) => { for (let q = 1; q <= 4; q++) { const f = floors[n].flats[q]; if (on && !f.full) { put(f.furn, FG.furn, 'flat', q); f.full = true } f.furn.visible = on } };

  // ---------- name boards, lit after dark
  const signs = [];
  const sign = (w, h, f) => { const t = tex(canvas(1024, 1024 * h / w | 0, (g, a, b) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, a, b); f(g, a, b) })), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffe9c8', emissiveIntensity: 0, roughness: .6 }); signs.push(m); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m) };
  const board = (g, w, h) => { g.fillStyle = '#26383d'; g.textAlign = 'center'; g.font = '600 118px Montserrat,Arial'; g.fillText('JOGESHWARI', w / 2, h * .3); g.fillText('APARTMENT', w / 2, h * .3 + 130); g.font = '600 58px Montserrat,Arial'; g.fillText('BY PANCHSHIL GROUP', w / 2, h * .86) };
  const s1 = sign(2.4, 2.2, board); s1.position.set(0, floorY(5) + 3.05, Z(1201) + .012); roof.add(s1); const s2 = sign(2.3, 1.75, board); s2.position.set(0, 1.7, 10.612); ground.add(s2);

  // ---------- sky
  const SU = { sun: { value: new THREE.Vector3(0, 1, 0) }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, night: { value: 0 }, cl: { value: 1 } };
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sun,top,hor,sunC;uniform float night,cl;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
    c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.3)*(1.-night);
    if(v.y>.015){vec2 p=v.xz/(v.y+.16)*1.35;float f=fb(p+3.),k=smoothstep(.5,.82,f)*smoothstep(.015,.16,v.y)*cl;float lit=clamp((f-fb(p+3.+sun.xz*.22))*3.+.62,0.,1.);c=mix(c,mix(hor*.72,vec3(1.)*.35+sunC*.62+hor*.18,lit)*mix(1.,.1,night),k*.86);
      vec2 q=v.xz/(v.y+.4)*130.;vec2 g=floor(q);float st=step(.9965,h(g))*smoothstep(.45,.0,length(fract(q)-.5));c+=st*night*(1.-k)*smoothstep(.05,.3,v.y);}
    c+=sunC*smoothstep(.99965,.9999,s)*6.*(1.-night);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), skyM); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const pm = new THREE.PMREMGenerator(R), envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyM)); const eg = new THREE.Mesh(new THREE.CircleGeometry(49, 32), new THREE.MeshBasicMaterial()); eg.rotation.x = -Math.PI / 2; eg.position.y = -1; envS.add(eg);
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#8a7a5c', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; scene.add(sun, sun.target, hemi);

  // ---------- neighbourhood
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, envMapIntensity: .35, ...o });
  const far = new THREE.Mesh(new THREE.CircleGeometry(1000, 48), std('#fff', { map: (t => (t.repeat.set(60, 60), t))(T.soil()) })); far.rotation.x = -Math.PI / 2; far.position.y = -.42; scene.add(far);
  { // flat-topped Deccan hills
    const g = new THREE.BufferGeometry(), p = [], ix = [], n = 220; for (let k = 0; k < 2; k++) for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, q = Math.sin(t * 3 + k) + Math.sin(t * 7.3 + 2 * k) * .6 + Math.sin(t * 17) * .22, h = Math.min(1, Math.max(.1, .42 + q * .42)) * (k ? 62 : 38), r = k ? 760 : 560; p.push(Math.cos(t) * r, -4, Math.sin(t) * r, Math.cos(t) * (r + h * 1.6), h, Math.sin(t) * (r + h * 1.6)) }
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const o = (k * (n + 1) + i) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, std('#6d7a5a', { side: 2 })));
  }
  const winGlow = { value: 0 };
  { // low-rise homes around the plot
    const ft = canvas(512, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = c * 170 + 40, y = r * 256 + 70; g.fillStyle = '#b9b4ab'; g.fillRect(x - 8, y - 14, 106, 10); g.fillStyle = '#39444a'; g.fillRect(x, y, 90, 110); g.fillStyle = '#e8e4db'; g.fillRect(x + 43, y, 4, 110) } g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, w, 14); g.fillRect(0, 256, w, 14) });
    const em = canvas(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) if ((r * 3 + c) % 4 !== 1) { g.fillStyle = ['#ffcf8a', '#ffe0ae', '#c98f4d'][c]; g.fillRect(c * 170 + 40, r * 256 + 70, 90, 110) } });
    const t1 = tex(ft), t2 = tex(em), spots = []; for (let i = 0; i < 900 && spots.length < 190; i++) { const x = (rnd() - .5) * 330, z = (rnd() - .5) * 330, w = 8 + rnd() * 7, d = 8 + rnd() * 6; if (Math.abs(x) < 24 + w / 2 && z > -22 - d / 2 && z < 76) continue; if (z > 8 - d / 2 && z < 68 + d / 2 && Math.abs(x) < 86) continue; if (spots.some(s => Math.abs(s[0] - x) < (s[2] + w) / 2 + 2.5 && Math.abs(s[1] - z) < (s[3] + d) / 2 + 2.5)) continue; spots.push([x, z, w, d, (1 + (rnd() * 3 | 0)) * 3.1 + .8]) }
    const P = [], N = [], C = [], V = [], I = [], pal = ['#e9dcc3', '#f1ece2', '#d9c2a4', '#e3cfc0', '#cfd3cd', '#ecd9b2', '#d8b59a'].map(c => new THREE.Color(c)); const face = (a, b, c, d, n, u, v, col) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...n); C.push(col.r, col.g, col.b) } V.push(0, 0, u, 0, u, v, 0, v); I.push(o, o + 1, o + 2, o, o + 2, o + 3) };
    const box = (x, y, z, w, h, d, col, win) => { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, uu = win ? Math.round(w / 3.4) / 3 || .33 : 0, ud = win ? Math.round(d / 3.4) / 3 || .33 : 0, v = win ? h / 6.2 : 0; face([a, y, e], [b, y, e], [b, t, e], [a, t, e], [0, 0, 1], uu, v, col); face([b, y, c], [a, y, c], [a, t, c], [b, t, c], [0, 0, -1], uu, v, col); face([b, y, e], [b, y, c], [b, t, c], [b, t, e], [1, 0, 0], ud, v, col); face([a, y, c], [a, y, e], [a, t, e], [a, t, c], [-1, 0, 0], ud, v, col); face([a, t, e], [b, t, e], [b, t, c], [a, t, c], [0, 1, 0], 0, 0, col) };
    for (const [x, z, w, d, h] of spots) { const c = pal[rnd() * 7 | 0]; box(x, -.4, z, w, h, d, c, 1); box(x + (rnd() - .5) * w * .5, h - .4, z + (rnd() - .5) * d * .4, 2.6, 2.3, 3, c, 0); if (rnd() < .6) box(x - w * .3, h - .4, z - d * .25, 1.1, 1.5, 1.1, new THREE.Color('#23262b'), 0) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I);
    const mm = std('#fff', { map: t1, vertexColors: true, emissive: '#fff', emissiveMap: t2 }); mm.onBeforeCompile = s => { s.uniforms.uE = winGlow; s.fragmentShader = 'uniform float uE;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=uE;') };
    const e = new THREE.Mesh(g, mm); e.receiveShadow = false; scene.add(e);
  }
  // ---------- planting: leaf cards on soft crowns
  const leaf = (c1, seed) => tex(canvas(256, 256, (g, w, h) => { for (let i = 0; i < 46; i++) { const x = 24 + rnd() * 208, y = 24 + rnd() * 208; g.save(); g.translate(x, y); g.rotate(rnd() * 7); g.fillStyle = c1[rnd() * c1.length | 0]; g.beginPath(); g.ellipse(0, 0, 5 + rnd() * 5, 14 + rnd() * 9, 0, 0, 7); g.fill(); g.restore() } }));
  const crown = (n, blobs, size) => { const P = [], N = [], V = [], I = [], C = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < n; i++) { const [bx, by, bz, br] = blobs[i % blobs.length]; v.set(rnd() - .5, rnd() - .42, rnd() - .5).normalize(); const r = br * (.62 + rnd() * .42), o = P.length / 3, s = size * (.7 + rnd() * .6); a.set(rnd() - .5, rnd() - .5, rnd() - .5).cross(v).normalize(); b.crossVectors(v, a).normalize(); a.addScaledVector(v, .5 * (rnd() - .5)); const cx = bx + v.x * r, cy = by + v.y * r * .8, cz = bz + v.z * r, sh = .34 + .72 * Math.min(1, Math.max(0, (r / br - .5) * 1.4 + v.y * .35)); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(cx + (a.x * p + b.x * q) * s, cy + (a.y * p + b.y * q) * s, cz + (a.z * p + b.z * q) * s); N.push(v.x, v.y * .8 + .35, v.z); C.push(sh, sh, sh) } V.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g };
  const leafMat = cols => { const m = std('#fff', { map: leaf(cols), alphaTest: .45, side: 2, vertexColors: true, envMapIntensity: .2, roughness: 1 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;') }; return m };
  const inst = (g, m, list, sh = true) => { const e = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); list.forEach(([x, z, s, y = -.05], i) => { o.position.set(x, y, z); o.rotation.y = rnd() * 7; o.scale.set(s * (.9 + rnd() * .2), s, s * (.9 + rnd() * .2)); o.updateMatrix(); e.setMatrixAt(i, o.matrix) }); e.castShadow = sh; e.receiveShadow = sh; e.frustumCulled = false; scene.add(e); return e };
  const TM = leafMat(['#5a7238', '#465d2c', '#75894a', '#66803c', '#3b5026']), BM = leafMat(['#4b6a38', '#3b562c', '#6b8450']), FM = leafMat(['#d9628f', '#e98db0', '#4c7a33', '#3e6a2b', '#c64b7c']);
  const trunk = new THREE.CylinderGeometry(.09, .17, 3.2, 8); trunk.translate(0, 1.5, 0);
  const near = [[-15, 30, 1.1], [-21, 25.5, 1.25], [-27, 31, 1.2], [-19, 43, 1.2], [15.5, 30, 1.1], [22, 26, 1.3], [28, 33, 1.2], [19, 44, 1.15], [-34, 27, 1.2], [36, 28, 1.25], [-24, 41, 1.3], [25, 42, 1.3], [-21.5, 8.2, 1.15], [22.5, 7.6, 1.2], [-21, -4, 1.2], [21.5, -6, 1.15], [-12, -13, 1.2], [3, -13.5, 1.1], [13, -12.8, 1.2], [-3, -14.5, 1], [-44, 30, 1.2], [46, 31, 1.2]];
  const fars = []; for (let i = 0; i < (small ? 200 : 420); i++) { const t = rnd() * 6.28, r = 40 + rnd() ** 1.4 * 180, x = Math.cos(t) * r, z = Math.sin(t) * r + 8; if (z > 10 && z < 22.5) continue; if (Math.abs(x) < 24 && z > -20 && z < 56) continue; fars.push([x, z, 1 + rnd() * .7]) }
  const cg = crown(small ? 420 : 760, [[0, 4.4, 0, 1.7], [1.1, 3.9, .5, 1.25], [-1, 4.1, -.6, 1.3], [.2, 5.4, -.3, 1.2], [-.4, 3.8, 1.1, 1.1]], .4); inst(cg, TM, near); inst(trunk, std('#6b5643'), near);
  inst(crown(120, [[0, 4.4, 0, 1.8], [.9, 3.9, .4, 1.3], [-.9, 4.4, -.5, 1.3]], .75), TM, fars, false);
  const sh = []; for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; sh.push([s * (1.7 + (i >> 1) * .5), 9.95, .5 + rnd() * .35, .2]) } for (let i = 0; i < 26; i++) { sh.push([-16.5 + rnd() * .5, -8.8 + i * .7, .7 + rnd() * .4, 0], [16.4 - rnd() * .5, -8.8 + i * .7, .7 + rnd() * .4, 0]) }
  const fl = [], rs = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; fl.push([s * (1.9 + rnd() * 20), 23 + rnd() * .7, .6 + rnd() * .5, -.1]) } for (const [a, b] of [[1285, 1190], [1420, 1190], [1560, 1190], [250, 1190], [420, 1190], [590, 1190]]) for (const k of [22, 66]) rs.push([X(a + k), Z(b + 15), .55, floorY(5) + .4]);
  const bg = crown(130, [[0, .45, 0, .5]], .16); inst(bg, BM, sh); inst(bg, FM, fl); roof.add(inst(bg, BM, rs));
  { // palms by the gate, as in the elevation drawing
    const pt = canvas(128, 512, (g, w, h) => { g.strokeStyle = '#7d8f3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 0); g.stroke(); for (let y = 12; y < h - 30; y += 7) { const l = 58 * Math.sin(Math.PI * Math.min(1, (y + 40) / h * .92)); for (const s of [-1, 1]) { g.strokeStyle = ['#5e8a34', '#7aa445', '#4b7229'][rnd() * 3 | 0]; g.lineWidth = 4; g.beginPath(); g.moveTo(64, y + 22); g.lineTo(64 + s * l, y - 6 + rnd() * 8); g.stroke() } } });
    const P = [], V = [], N = [], C = [], I = []; for (let f = 0; f < 17; f++) { const t = f / 17 * 6.283 + rnd() * .2, up = .25 + rnd() * .9, c = Math.cos(t), s = Math.sin(t), o = P.length / 3; for (let i = 0; i <= 7; i++) { const u = i / 7, r = u * 2.5, y = 5.6 + up * u * 1.5 - u * u * (1.6 + (1.2 - up) * .9), wd = .42; for (const e of [-1, 1]) { P.push(c * r - s * e * wd, y - .12, s * r + c * e * wd); V.push(e < 0 ? 0 : 1, u); N.push(c * .2, 1, s * .2); C.push(1, 1, 1) } if (i) { const k = o + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = TM.clone(); m.onBeforeCompile = TM.onBeforeCompile; m.map = tex(pt); const tr = new THREE.CylinderGeometry(.11, .19, 5.6, 9); tr.translate(0, 2.8, 0); const l = [[-19.3, 9.2, 1.15], [19.5, 9.4, 1.05], [-16.5, 24.6, .95], [17, 25, 1]]; inst(g, m, l); inst(tr, std('#8a7763'), l);
  }
  { // cars under the building
    const body = new THREE.Shape(); body.moveTo(-2.05, .32); body.lineTo(-2.1, .72); body.quadraticCurveTo(-2.0, .92, -1.55, .95); body.lineTo(-1.1, .98); body.lineTo(1.0, .96); body.quadraticCurveTo(1.85, .88, 2.05, .68); body.lineTo(2.08, .34); body.lineTo(1.72, .3); body.absarc(1.32, .32, .38, 0, Math.PI, false); body.lineTo(-.92, .28); body.absarc(-1.3, .32, .38, 0, Math.PI, false); body.lineTo(-2.05, .32);
    const cab = new THREE.Shape(); cab.moveTo(-1.62, .94); cab.quadraticCurveTo(-1.1, 1.44, -.5, 1.46); cab.lineTo(.12, 1.44); cab.quadraticCurveTo(.6, 1.34, 1.12, .95);
    const ex = (s, w, b) => { const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -w / 2); return g };
    const G = [ex(body, 1.56, .08), ex(cab, 1.2, .1), new THREE.CylinderGeometry(.33, .33, .22, 24).rotateX(Math.PI / 2), new THREE.CylinderGeometry(.2, .2, .23, 12).rotateX(Math.PI / 2), new THREE.BoxGeometry(.06, .13, .36), new THREE.BoxGeometry(.05, .12, .36)];
    const K = [null, new THREE.MeshStandardMaterial({ color: '#0d1114', roughness: .06, metalness: .3 }), std('#151515'), new THREE.MeshStandardMaterial({ color: '#b9bdc1', metalness: .8, roughness: .3 }), new THREE.MeshStandardMaterial({ color: '#f5f3ea', roughness: .1, emissive: '#554f3a' }), new THREE.MeshStandardMaterial({ color: '#8d1d1a', roughness: .2 })];
    for (const [x, z, r, c] of [[-10.3, 3.4, 1, '#f2f2f0'], [-5.0, 3.4, 1, '#274b8c'], [5.0, 3.5, 1, '#e9e9e7'], [10.3, 3.4, 1, '#9b2f2b'], [-7.7, -3.4, -1, '#8a8f94'], [7.7, -3.6, -1, '#2a2d30'], [20, 13.9, 0, '#1b1d20'], [-26, 18.7, 2, '#2f4e8f']]) {
      const g = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: c, roughness: .22, metalness: .35 }); const ad = (i, x, y, z) => { const m = new THREE.Mesh(G[i], K[i] || bm); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m) };
      ad(0, 0, 0, 0); ad(1, 0, 0, 0); for (const a of [1.32, -1.3]) for (const b of [.74, -.74]) { ad(2, a, .33, b); ad(3, a, .33, b + Math.sign(b) * .012) } for (const b of [.58, -.58]) { ad(4, 2.1, .66, b); ad(5, -2.13, .74, b) }
      g.position.set(x, r === 0 || r === 2 ? -.12 : 0, z); g.rotation.y = r === 1 || r === -1 ? -Math.PI / 2 * r : r ? Math.PI : 0; scene.add(g);
    }
  }
  // street lamps
  const lampM = new THREE.MeshBasicMaterial({ color: '#ffe6bd' }); for (const x of [-32, -14, 14, 32]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 5.4, 8), std('#2f3234')); p.position.set(x, 2.6, 22.4); p.castShadow = true; const a = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, 1.4), std('#2f3234')); a.position.set(x, 5.3, 21.8); const b = new THREE.Mesh(new THREE.BoxGeometry(.24, .05, .6), lampM); b.position.set(x, 5.26, 21.3); scene.add(p, a, b) }

  // ---------- time of day (equinox sun at 19.9° N; +z east, -x south)
  const C = c => new THREE.Color(c), mix = (o, a, b, t) => o.lerpColors(a, b, Math.max(0, Math.min(1, t))), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
  const K = { nT: C('#070d1c'), nH: C('#1c2c44'), dT: C('#2c4a7d'), dH: C('#f0a874'), aT: C('#1c5cb8'), aH: C('#b2d2ee') }; let envT = -9;
  const st = { hour: 9, inside: 0, sunDir: new THREE.Vector3() };
  function setTime(h, force) {
    st.hour = h; const a = (h - 12.4) / 12 * Math.PI, la = .347, e = -Math.sin(a), up = Math.cos(a) * Math.cos(la), so = Math.cos(a) * Math.sin(la); const d = st.sunDir.set(-so, up, e).normalize();
    const day = ss(-.12, .28, up), dusk = ss(-.2, .03, up), night = 1 - ss(-.22, -.02, up);
    mix(SU.top.value, K.nT, K.dT, dusk).lerp(K.aT, day); mix(SU.hor.value, K.nH, K.dH, dusk).lerp(K.aH, day); mix(SU.sunC.value, C('#ff7a33'), C('#fff1dc'), ss(0, .42, up)); SU.sun.value.copy(d); SU.night.value = night;
    const si = ss(-.02, .16, up); sun.color.copy(SU.sunC.value); sun.intensity = 3.7 * si; if (night > .8) { sun.color.set('#8fa9d8'); sun.intensity = .55; d.set(.35, .75, .55).normalize() }
    const sk = U.sky.value; mix(sk, C('#33466c'), C('#a58fa6'), dusk).lerp(C('#c4d6f0'), day); st.skyI = .16 + .75 * (1 - dusk) + 1.25 * dusk * .55 + 1.35 * day; sk.multiplyScalar(st.skyI);
    hemi.color.copy(sk); hemi.intensity = 1; hemi.groundColor.set('#8a7a5c').multiplyScalar(.12 + .6 * day);
    scene.fog.color.copy(SU.hor.value).lerp(SU.top.value, .12); scene.fog.near = 50; scene.fog.far = 700;
    st.day = day; st.night = 1 - ss(-.05, .2, up); winGlow.value = st.night * .9; signs.forEach(m => m.emissiveIntensity = st.night * .55); U.glow.value = st.night; lampM.color.set('#ffe6bd').multiplyScalar(.6 + st.night * 1.6);
    for (let q = 0; q < 5; q++) { const z = q ? QUAD[q][1] : 1; bounce[q].value.copy(sun.color).multiplyScalar(night > .8 ? 0 : sun.intensity * (q ? Math.max(.12, d.z * z * 1.1) : .8)) }
    if (force || Math.abs(envT - h) > .24) { envT = h; eg.material.color.copy(SU.hor.value).multiplyScalar(.45); const o = scene.environment, t = pm.fromScene(envS, 0, .1, 100); scene.environment = t.texture; if (st.rt) st.rt.dispose(); st.rt = t }
    tone(); shadow();
  }
  function tone() { // eyes adapt when stepping indoors
    const i = st.inside, n = st.night; R.toneMappingExposure = (.92 + n * .5) * (1 + i * (.3 - n * .2)); U.boost.value = 1.25 + i * 5.2;
    U.lamp.value.set('#ffd9a8').lerp(C('#fff3e2'), st.day).multiplyScalar(n * (1.9 - .25 * i) + (1 - n) * (.12 + i * 1.95));
  }
  let sc = [0, 6, 2, 27];
  function shadow(c) { if (c) sc = c; const [x, y, z, r] = sc; sun.target.position.set(x, y, z); sun.position.copy(night() ? new THREE.Vector3(.35, .75, .55) : st.sunDir).multiplyScalar(90).add(sun.target.position); const k = sun.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 10; k.far = 190; k.updateProjectionMatrix(); sun.shadow.normalBias = r > 20 ? .03 : .012; R.shadowMap.needsUpdate = true }
  const night = () => SU.night.value > .8;

  // ---------- opening a floor: everything above glides up
  function lift(n, t) { // t 0 closed, 1 open
    const e = t * t * (3 - 2 * t), y = e * 16; for (let k = 1; k <= 4; k++) { const up = n && k > n; floors[k].g.position.y = floors[k].core.position.y = up ? y : 0; floors[k].g.visible = floors[k].core.visible = !(up && t > .99); for (let q = 1; q <= 4; q++) { const c = floors[k].flats[q].ceil; c.position.y = n === k ? y : 0; c.visible = !(n === k && t > .99) } }
    roof.position.y = n ? y : 0; roof.visible = !(n && t > .99);
  }
  const ray = new THREE.Raycaster(); ray.camera = cam;
  const solids = flat.filter(p => p.g !== 'ceil' && !p.nc && p.m !== 'glass' && p.a[1] < 1.3 && p.b[1] > .16 && p.m !== 'tile');
  return { THREE, R, scene, cam, U, st, setTime, tone, shadow, lift, furnish, floors, picks, ray, solids, dome };
}
