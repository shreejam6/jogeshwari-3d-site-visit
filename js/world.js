import * as THREE from '../vendor/three.module.min.js';
import { M, X, Z, H, FLOOR, STILT, buildFlat, buildSite, atlas, FLATMAP, SITEMAP, ITEMS, FANS, CARS } from './plan.js';

export const QUAD = { 1: [1, -1], 2: [-1, -1], 3: [-1, 1], 4: [1, 1] }; // flat 01..04: mirror of the traced flat (04)
export const floorY = n => STILT + .2 + (n - 1) * FLOOR;
export const TEX = 'tile marble bathfloor brick brick_n granite oak walnut teak fin deck wood_n grass soil road stone paver paver_n plaster_n weave weave_n leaf_ash bark plant_l plant_p flower'.split(' ');
const rnd = (s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296)))(7);
const mkCanvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c };

// name: colour, roughness, { t: colour map, n: normal map, ns: normal strength, s: metres per repeat, m: metalness, wood: grain follows the long side }
const W = [.5, 1], F = .13;
const MAT = {
  wall: ['#f3f0ea', .88, { n: 'plaster_n', ns: .5, s: 2.2 }], white: ['#f4f4f2', .35], ceil: ['#f8f6f2', .92], slab: ['#e4e0d8', .85, { n: 'plaster_n', ns: .5, s: 2 }], column: ['#b9b4ac', .85, { t: 'stone', s: 2 }],
  tile: ['#fff', .13, { t: 'tile', s: 1.22 }], marble: ['#fff', .12, { t: 'marble', s: 1.2 }], bathfloor: ['#fff', .5, { t: 'bathfloor', s: .6 }], terrace: ['#d8cfc2', .8, { t: 'stone', s: 2.6 }], stone: ['#dedad4', .4, { t: 'stone', s: 1.6 }],
  brick: ['#fff', .82, { t: 'brick', n: 'brick_n', ns: 1.1, s: [.92, 1.2] }], fin: ['#fff', .55, { t: 'fin', n: 'wood_n', ns: .5, s: W, wood: 1 }], oak: ['#fff', .42, { t: 'oak', n: 'wood_n', ns: .35, s: W, wood: 1 }], walnut: ['#fff', .34, { t: 'walnut', n: 'wood_n', ns: .3, s: W, wood: 1 }], door: ['#fff', .32, { t: 'teak', n: 'wood_n', ns: .3, s: W, wood: 1 }], deck: ['#fff', .55, { t: 'deck', s: [.72, 1.44], wood: 1 }],
  alu: ['#2a2d2f', .35, { m: .6 }], metal: ['#222426', .4, { m: .5 }], steel: ['#c9cccf', .22, { m: .95 }], hood: ['#6b6b6d', .65, { n: 'plaster_n', ns: .5, s: 1.5 }], sinkin: ['#85898c', .28, { m: .7 }], mirror: ['#e8eef0', .015, { m: 1 }],
  sofa: ['#7d7772', .95, { t: 'weave', n: 'weave_n', ns: .7, s: F }], sofa2: ['#948d86', .95, { t: 'weave', n: 'weave_n', ns: .7, s: F }], seat: ['#cfc2ad', .95, { t: 'weave', n: 'weave_n', ns: .6, s: F }], cushA: ['#1d6070', .95, { t: 'weave', n: 'weave_n', ns: .6, s: .1 }], cushB: ['#d99a4f', .95, { t: 'weave', n: 'weave_n', ns: .6, s: .1 }], cushC: ['#3a8f70', .7], cushD: ['#a9826f', .95, { t: 'weave', n: 'weave_n', ns: .5, s: .1 }],
  sheet: ['#f1efeb', .9, { n: 'weave_n', ns: .15, s: .06 }], duvet: ['#fff', .93, { t: '*duvet', n: 'weave_n', ns: .14, s: 1 }], bedblue: ['#3a4a66', .92, { t: 'weave', n: 'weave_n', ns: .6, s: .11 }], matt: ['#cfc6b6', .98, { t: 'weave', n: 'weave_n', ns: 1, s: .3 }], curtain: ['#e2dccf', .95, { t: 'weave', n: 'weave_n', ns: .35, s: .1 }], curtain2: ['#9db1b0', .95, { t: 'weave', n: 'weave_n', ns: .35, s: .1 }],
  rug: ['#fff', .98, { t: '*rug' }], art: ['#fff', .7, { t: '*art' }], terra: ['#a65f3c', .55, { t: 'stone', s: .6 }], paper: ['#ece6da', .8], panel: ['#fff', .45, { t: 'oak', n: 'wood_n', ns: .3, s: W, wood: 1 }], black: ['#121315', .2], granite: ['#fff', .1, { t: 'granite', s: .9 }], cab: ['#ece8df', .28],
  dframe: ['#8b8680', .3, { t: 'stone', s: .7 }], skirt: ['#e9e4da', .2], switch: ['#fbfbfa', .3], pipe: ['#dcdcd8', .5],
  road: ['#fff', .93, { t: 'road', s: 4 }], pave: ['#e2dbd0', .9, { t: 'stone', s: 2 }], paver: ['#fff', .85, { t: 'paver', n: 'paver_n', ns: 1, s: 1.6 }], grass: ['#fff', .97, { t: 'grass', s: 3.2 }], soil: ['#fff', .97, { t: 'soil', s: 5 }], bed: ['#7a5d45', .97, { t: 'soil', s: 2 }], kerb: ['#fff', .85, { t: '*kerb', s: [2.4, 1] }],
};
const PAINT = {
  rug: () => mkCanvas(1024, 1536, (g, w, h) => { const n = 8, s = w / n, t = h / 14, co = ['#2a5f80', '#8fb6c6', '#e4dfd6', '#b0a69d', '#3d86a5', '#20394f', '#d3cec6']; for (let r = 0; r < 14; r++) for (let k = -1; k <= n * 2; k++) { g.fillStyle = co[rnd() * 7 | 0]; const x = k * s / 2, u = (k + r) % 2 === 0; g.beginPath(); if (u) { g.moveTo(x, (r + 1) * t); g.lineTo(x + s, (r + 1) * t); g.lineTo(x + s / 2, r * t) } else { g.moveTo(x, r * t); g.lineTo(x + s, r * t); g.lineTo(x + s / 2, (r + 1) * t) } g.fill() } for (let i = 0; i < 90000; i++) { g.globalAlpha = rnd() * .16; g.fillStyle = rnd() < .5 ? '#fff' : '#000'; g.fillRect(rnd() * w, rnd() * h, 2, 4) } }),
  art: () => mkCanvas(512, 384, (g, w, h) => { g.fillStyle = '#f3efe8'; g.fillRect(0, 0, w, h); for (const [x, y, r, a, c] of [[210, 190, 105, .5, '#1d6578'], [295, 150, 90, -.5, '#f0ad62'], [330, 240, 85, .9, '#36a781'], [175, 270, 70, -.9, '#e76b6b']]) { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = .88; g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r * .45, r, 0, 0, 7); g.fill(); g.restore() } }),
  duvet: () => mkCanvas(1024, 768, (g, w, h) => { g.fillStyle = '#b9b7b4'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { g.globalAlpha = .05 + rnd() * .06; g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(i, 0, 1.5, h) } for (let i = 0; i < h; i += 3) { g.globalAlpha = .05 + rnd() * .06; g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(0, i, w, 1.5) } g.globalAlpha = 1; for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#e6e8e0' : '#7f9a83'; g.fillRect(0, h * (.56 + k * .028), w, h * .028 + 1) } }),
  kerb: () => mkCanvas(256, 32, (g, w, h) => { g.fillStyle = '#d8d3c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f2f30'; g.fillRect(0, 0, 64, h); g.fillRect(128, 0, 64, h); for (let i = 0; i < 500; i++) { g.globalAlpha = rnd() * .3; g.fillStyle = rnd() < .5 ? '#8c8577' : '#c9b38c'; g.fillRect(rnd() * w, rnd() * h, 3, 2) } }),
};

export function makeWorld(cv, A, small) {
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  // budget: pixels drawn per frame
  let ratio = Math.min(devicePixelRatio, 2), budget = small ? 1.0e6 : 1.9e6; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.info.autoReset = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .06, 1400); scene.fog = new THREE.Fog('#cfd8e0', 60, 620);

  // ---------- textures and packed models
  const texOf = (im, s = 1, srgb = true) => { const t = new THREE.Texture(im), [a, b] = Array.isArray(s) ? s : [s, s]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / a, 1 / b); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 4 : 8; t.needsUpdate = true; return t };
  const tcache = {}, tx = (n, s, srgb) => tcache[n + s] ??= texOf(n[0] === '*' ? PAINT[n.slice(1)]() : A.tex[n], n === '*rug' || n === '*art' || n === '*duvet' ? 1 : s, srgb);
  const raw = {}; for (const k in A.meta) { const e = A.meta[k], n = e.n, p = new Uint16Array(A.bin, e.p, n * 3), q = new Int8Array(A.bin, e.no, n * 4), P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = e.lo[j] + p[i * 3 + j] / 65535 * e.sc[j]; N[i * 3 + j] = q[i * 4 + j] / 127 } let U = null; if ('uv' in e) { const u = new Uint16Array(A.bin, e.uv, n * 2); U = new Float32Array(n * 2); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) U[i * 2 + j] = e.ul[j] + u[i * 2 + j] / 65535 * e.us[j] } raw[k] = { P, N, U, I: new (e.w === 2 ? Uint16Array : Uint32Array)(A.bin, e.i, e.c), lo: e.lo, sc: e.sc } }
  const modelGeo = k => { const r = raw[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.N, 3)); if (r.U) g.setAttribute('uv', new THREE.BufferAttribute(r.U, 2)); g.setIndex(new THREE.BufferAttribute(r.I, 1)); return g };

  // ---------- baked light: red = sky, green = lamps, blue = bounced sun
  const lt = im => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t };
  const LM = { flat: lt(A.flat), site: lt(A.site) }, half = { type: THREE.HalfFloatType };
  const mir = new THREE.WebGLRenderTarget(4, 4, { ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), blackT = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blackT.needsUpdate = true;
  const U = { sky: { value: new THREE.Color() }, lamp: { value: new THREE.Color() }, boost: { value: 1.5 }, glow: { value: 0 }, inn: { value: 0 }, mir: { value: blackT }, mirM: { value: new THREE.Matrix4() }, mirK: { value: 0 } };
  const bounce = [0, 1, 2, 3, 4].map(() => ({ value: new THREE.Color() })); // one per flat direction, 0 = common parts
  const cache = {};
  function mat(name, set, q, over) {
    const key = name + set + q; if (cache[key]) return cache[key]; let m;
    if (name === 'glass') {
      m = new THREE.MeshStandardMaterial({ color: '#22343a', roughness: .015, metalness: 0, transparent: true, opacity: .1, envMapIntensity: 1.9, depthWrite: false });
      m.onBeforeCompile = s => { s.uniforms.uIn = U.inn; s.fragmentShader = 'uniform float uIn;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);diffuseColor.a=mix(mix(.34,.05,uIn),mix(.92,.5,uIn),fr);\n#include <opaque_fragment>') };
    } else if (name === 'glow') {
      m = new THREE.MeshBasicMaterial({ color: '#ffe0b0' }); m.onBeforeCompile = s => { s.uniforms.uG = U.glow; s.fragmentShader = 'uniform float uG;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=1.3+uG*3.2;\n#include <opaque_fragment>') };
    } else {
      const [c, r, o = {}] = over || MAT[name] || ['#f0f', .5], s0 = o.s || 1, tile = name === 'tile';
      m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: o.m || 0, map: o.tex || (o.t ? tx(o.t, s0) : null), normalMap: o.n ? tx(o.n, o.t === '*duvet' ? .03 : s0, false) : null, ...o.x }); if (o.n) m.normalScale.setScalar(o.ns || 1);
      const con = o.con;
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uL: { value: LM[set] || blackT }, uS: U.sky, uW: U.lamp, uB: bounce[q], uK: U.boost, uIn: U.inn, uM: U.mir, uMM: U.mirM, uMK: U.mirK });
        s.vertexShader = (con ? '' : 'attribute vec2 lm;attribute vec4 lc;varying vec2 vL;varying vec4 vC;') + (tile ? 'uniform mat4 uMM;varying vec4 vM;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (con ? '' : 'vL=lm;vC=lc;') + (tile ? 'vM=uMM*(modelMatrix*vec4(position,1.));' : ''));
        s.fragmentShader = `uniform sampler2D uL;uniform vec3 uS,uW,uB;uniform float uK,uIn;${con ? '' : 'varying vec2 vL;varying vec4 vC;'}${tile ? 'uniform sampler2D uM;uniform float uMK;varying vec4 vM;' : ''}\n` + s.fragmentShader.replace('#include <lights_fragment_maps>', `
          vec3 bk=${con ? `vec3(${con.map(v => v.toFixed(4)).join(',')})` : 'vC.a>1.5?vC.rgb:texture2D(uL,vL).rgb;bk*=bk*bk;bk.g*=4.;if(vC.a<1.5)bk*=vC.a'};bk.rb=bk.rb*uK/(1.+bk.rb*(uK-1.));
          irradiance=bk.r*uS+bk.g*uW+bk.b*uB;iblIrradiance=vec3(0.);
          ${con ? 'irradiance*=.8+.2*dot(geometryNormal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);' : ''}
          radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*mix(clamp(dot(bk,vec3(1.6,.35,1.2)),.015,1.),clamp(dot(irradiance,vec3(.45))+.25,0.,1.),uIn);`)
          .replace('#include <opaque_fragment>', (tile ? `if(uMK>0.&&vM.w>0.){vec2 mu=vM.xy/vM.w;vec2 px=1.6/vec2(textureSize(uM,0));vec3 mr=textureLod(uM,mu,1.).rgb*.4+(textureLod(uM,mu+px*vec2(2.,1.),2.).rgb+textureLod(uM,mu+px*vec2(-1.,2.),2.).rgb+textureLod(uM,mu-px*vec2(2.,1.),2.).rgb+textureLod(uM,mu+px*vec2(1.,-2.),2.).rgb)*.15;
            float nv=clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.);float f=(.035+.85*pow(1.-nv,4.2))*uMK;outgoingLight=outgoingLight*(1.-f)+mr*f;}\n` : '') + '#include <opaque_fragment>');
      };
      m.customProgramCacheKey = () => 'k' + (tile ? 't' : '') + (con ? con.join() : '');
    }
    return cache[key] = m;
  }

  // ---------- primitives to merged meshes
  const v3 = new THREE.Vector3(), eul = new THREE.Euler(), qt = new THREE.Quaternion();
  function geo(prims, size) {
    const P = [], N = [], U1 = [], L = [], LC = [], I = [];
    for (const p of prims) {
      while (LC.length < P.length / 3 * 4) LC.push(0, 0, 0, 1);
      const o1 = MAT[p.m]?.[2], wd = o1?.wood, a = p.a, b = p.b, s = [0, 1, 2].map(i => b[i] - a[i]);
      const lm = (f, u, v) => { const r = p.lm?.[f]; r ? L.push((r.x + .5 + u * (r.w - 1)) / size, (r.y + .5 + v * (r.h - 1)) / size) : L.push(0, 0) };
      if (p.sh) { // cloth model fitted into the block, lit from the block's nearest face
        const r = raw[p.sh], c = [0, 1, 2].map(i => (a[i] + b[i]) / 2), d = p.dim || s, n = r.P.length / 3, Q = new Float32Array(n * 3), K = new Float32Array(n * 3); qt.setFromEuler(eul.set(p.rx || 0, (p.ry || 0) + (p.flip ? Math.PI : 0), 0, 'YXZ'));
        for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) Q[i * 3 + j] = ((r.P[i * 3 + j] - r.lo[j]) / r.sc[j] - .5) * d[j]; v3.fromArray(Q, i * 3).applyQuaternion(qt); Q[i * 3] = v3.x + c[0]; Q[i * 3 + 1] = v3.y + c[1]; Q[i * 3 + 2] = v3.z + c[2]; v3.set(r.N[i * 3] * r.sc[0] / d[0], r.N[i * 3 + 1] * r.sc[1] / d[1], r.N[i * 3 + 2] * r.sc[2] / d[2]).normalize().applyQuaternion(qt).toArray(K, i * 3) }
        const o = P.length / 3, at = (f, u, v, k) => { const e = p.lm[f], px = Math.round(e.x + .5 + u * (e.w - 2)), py = Math.round(e.y + .5 + v * (e.h - 2)); return LD[(py * size + px) * 4 + k] / 255 }, cl = v => Math.max(0, Math.min(1, v)), top = [0, 1, 2].map(k => at(2, .5, .5, k));
        for (let i = 0; i < n; i++) { const q = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], m = [K[i * 3], K[i * 3 + 1], K[i * 3 + 2]], c3 = [0, 0, 0]; for (let ax = 0; ax < 3; ax++) { const f = ax * 2 + (m[ax] < 0 ? 1 : 0), ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, w = m[ax] * m[ax]; for (let k = 0; k < 3; k++) c3[k] += w * Math.max(top[k] * (f === 3 ? .5 : .62), at(f, cl((q[ua] - a[ua]) / s[ua]), cl((q[va] - a[va]) / s[va]), k)) } P.push(...q); N.push(...m); L.push(0, 0); LC.push(...c3, 2); p.sh === 'duvet' ? U1.push(r.U[i * 2], r.U[i * 2 + 1]) : U1.push(r.P[i * 3] * d[0] / r.sc[0], r.P[i * 3 + 2] * d[2] / r.sc[2]) }
        for (const i of r.I) I.push(o + i); continue;
      }
      if (p.t === 'c') {
        const n = s[0] > .5 ? 48 : 24, cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2, r = s[0] / 2; let o = P.length / 3;
        for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const t = i / n * Math.PI * 2; P.push(cx + Math.cos(t) * r, a[1] + j * s[1], cz + Math.sin(t) * r); N.push(Math.cos(t), 0, Math.sin(t)); U1.push(t * r, j * s[1]); lm(0, i / n, j) }
        for (let i = 0; i < n; i++) { const k = o + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
        for (const [y, ny] of [[b[1], 1], [a[1], -1]]) { o = P.length / 3; P.push(cx, y, cz); N.push(0, ny, 0); U1.push(0, 0); lm(1, .5, .5); for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); P.push(cx + c * r, y, cz + q * r); N.push(0, ny, 0); U1.push(c * r, q * r); lm(1, .5 + c / 2, .5 + q / 2) } for (let i = 1; i <= n; i++) ny > 0 ? I.push(o, o + i + 1, o + i) : I.push(o, o + i, o + i + 1) }
        continue;
      }
      const rr = p.r ? Math.min(p.r, ...s.map(v => v / 2 * .98)) : 0, off = wd ? (a[0] * 1.7 + a[2] * 2.3) % 1 : 0;
      for (let f = 0; f < 6; f++) {
        const ax = f >> 1, sg = f & 1 ? -1 : 1, ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, su = s[ua], sv = s[va];
        const inner = l => p.puff ? [.12, .3, .5, .7, .88].map(k => rr + k * (l - 2 * rr)) : [];
        const grid = l => !rr ? [0, l] : rr <= .013 ? [0, rr, l - rr, l] : rr <= .03 && !p.puff ? [0, rr * .3, rr, l - rr, l - rr * .3, l] : [0, rr * .15, rr * .4, rr, ...inner(l), l - rr, l - rr * .4, l - rr * .15, l]; let gu = grid(su), gv = grid(sv);
        if (p.wave && su > .12 && ax !== 1) { gu = Array.from({ length: 73 }, (_, i) => i / 72 * su); gv = Array.from({ length: 5 }, (_, i) => i / 4 * sv) }
        const o = P.length / 3, w = gu.length;
        for (const v of gv) for (const u of gu) {
          const q = [0, 0, 0], n = [0, 0, 0]; q[ax] = sg > 0 ? b[ax] : a[ax]; q[ua] = a[ua] + u; q[va] = a[va] + v; n[ax] = sg;
          if (rr) { let l = 0; for (let i = 0; i < 3; i++) { const c = Math.max(a[i] + rr, Math.min(b[i] - rr, q[i])); n[i] = q[i] - c; q[i] = c; l += n[i] * n[i] } l = Math.sqrt(l) || 1; for (let i = 0; i < 3; i++) { n[i] /= l; q[i] += n[i] * rr } }
          if (p.puff) { const pu = 2 * u / su - 1, pv = 2 * v / sv - 1, k = (1 - pu ** 4) * (1 - pv ** 4); q[ax] += sg * p.puff * k; n[ua] += p.puff * 8 * pu ** 3 * (1 - pv ** 4) / su; n[va] += p.puff * 8 * pv ** 3 * (1 - pu ** 4) / sv; const l = Math.hypot(...n); n.forEach((e, i) => n[i] = e / l) }
          if (p.wave && gu.length > 20) { const h = 1 - v / sv, fq = Math.PI * 2 / .088, am = .02 + .013 * h, ph = Math.sin(u * 9 + a[0] * 5) * 1.1 + h * Math.sin(u * 17) * .5, t = u * fq + ph; q[ax] += Math.sin(t) * am + Math.sin(u * 23 + v * 1.3) * .008 * h; q[ua] += Math.sin(v * 2.1 + a[0]) * .012 * h; n[ua] = -Math.cos(t) * am * fq * .75 * sg; while (LC.length < P.length / 3 * 4) LC.push(0, 0, 0, 1); LC.push(0, 0, 0, .66 + .34 * Math.sin(t) * sg + .08); const l = Math.hypot(...n); n.forEach((e, i) => n[i] = e / l) }
          P.push(...q); N.push(...n); if (p.map) U1.push(u / su, v / sv); else if (wd && su > sv) U1.push(q[va] + off, q[ua] + off); else U1.push(q[ua] + off, q[va] + off); lm(f, u / su, v / sv);
        }
        const fl = (sg > 0) === (ax === 2);
        for (let j = 0; j < gv.length - 1; j++) for (let i = 0; i < w - 1; i++) { const k = o + j * w + i; fl ? I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w) : I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1) }
      }
    }
    while (LC.length < P.length / 3 * 4) LC.push(0, 0, 0, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U1, 2)); g.setAttribute('lc', new THREE.Float32BufferAttribute(LC, 4)); g.setAttribute('lm', new THREE.Float32BufferAttribute(L, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  function split(prims, size) { const o = {}; for (const p of prims) ((o[p.g] ??= {})[p.m] ??= []).push(p); for (const g in o) for (const m in o[g]) o[g][m] = geo(o[g][m], size); return o }
  const LD = (() => { const c = document.createElement('canvas'); c.width = c.height = FLATMAP[0]; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(A.flat, 0, 0); return g.getImageData(0, 0, FLATMAP[0], FLATMAP[0]).data })();
  const flat = buildFlat(), site = buildSite(); atlas(flat, ...FLATMAP); atlas(site, ...SITEMAP);
  const FG = split(flat, FLATMAP[0]), SG = split(site, SITEMAP[0]), floorsM = [];
  const put = (parent, geos, set, q) => { for (const m in geos) { const e = new THREE.Mesh(geos[m], mat(m, set, q)); e.castShadow = m !== 'glass' && m !== 'glow'; e.receiveShadow = m !== 'glow'; if (m === 'glass') e.renderOrder = 5; if (m === 'tile') floorsM.push(e); parent.add(e) } };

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
  // plants, flowers and ceiling fans stand inside the furnished flats
  const con = [.1, .42, .05], lib = {}, pl = (k, c, r, o) => [k, mat('i_' + k, '', 1, [c, r, { con, ...o }])];
  const mapT = (n, flip = false) => { const t = texOf(A.tex[n]); t.flipY = flip; return t };
  const plantP = mapT('plant_p'), PLANT = [pl('plant_pot', '#fff', .8, { tex: plantP }), pl('plant_dirt', '#fff', 1, { tex: plantP }), pl('plant_leaf', '#dfffd0', .55, { tex: mapT('plant_l'), x: { side: 2 } })], VASE = [pl('flower', '#fff', .7, { tex: mapT('flower'), x: { side: 2, alphaTest: .5 } }), pl('vase', '#eef6f6', .04, { x: { transparent: true, opacity: .26, depthWrite: false } })];
  const fanM = mat('i_fan', '', 1, ['#4a382c', .35, { con: [.05, .16, .02] }]), fanS = mat('i_fans', '', 1, ['#c9a36a', .25, { con: [.03, .12, .02], m: .9 }]), blade = new THREE.BoxGeometry(.56, .008, .125, 6, 1, 1); { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .28; p.setZ(i, p.getZ(i) * (.72 + x * .7)); p.setY(i, p.getY(i) + p.getZ(i) * .16); p.setX(i, x + .12) } blade.computeVertexNormals() }
  const hub = new THREE.CylinderGeometry(.1, .085, .1, 28), rod = new THREE.CylinderGeometry(.012, .012, .3, 10), cup = new THREE.CylinderGeometry(.03, .06, .06, 20);
  function dress(f) {
    for (const [k, x, z, y, r, s] of ITEMS) { const g = new THREE.Group(); for (const [n, m] of k === 'plant' ? PLANT : VASE) { const e = new THREE.Mesh(lib[n] ??= modelGeo(n), m); e.castShadow = n !== 'vase'; e.receiveShadow = true; if (n === 'vase') e.renderOrder = 6; g.add(e) } g.position.set(X(x), y, Z(z)); g.rotation.y = r; g.scale.setScalar(s); f.furn.add(g) }
    for (const [x, z, y] of FANS) { const g = new THREE.Group(), a = (ge, m, yy, r) => { const e = new THREE.Mesh(ge, m); e.position.y = yy; e.rotation.y = r || 0; e.castShadow = true; g.add(e) }; a(rod, fanS, -.15); a(cup, fanM, -.03); a(hub, fanM, -.33); for (let i = 0; i < 3; i++) a(blade, fanM, -.34, .5 + i * 2.094); g.position.set(X(x), y, Z(z)); f.ceil.add(g) }
  }
  const furnish = (n, on, only) => { for (let q = 1; q <= 4; q++) { const f = floors[n].flats[q]; if (on && only && q !== only) { f.furn.visible = false; continue } if (on && !f.full) { put(f.furn, FG.furn, 'flat', q); dress(f); f.full = true } f.furn.visible = on } };

  // ---------- name boards, lit after dark
  const signs = [], sign = (w, h, f) => { const t = texOf(mkCanvas(1024, 1024 * h / w | 0, (g, a, b) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, a, b); f(g, a, b) })), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffe9c8', emissiveIntensity: 0, roughness: .6, envMapIntensity: .5 }); signs.push(m); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m) };
  const board = (g, w, h) => { g.textAlign = 'center'; const T = (s, f, y) => { g.font = f; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillText(s, w / 2 + 5, y + 6); g.fillStyle = '#26383d'; g.fillText(s, w / 2, y) }; T('JOGESHWARI', '600 118px Montserrat,Arial', h * .3); T('APARTMENT', '600 118px Montserrat,Arial', h * .3 + 130); T('BY PANCHSHIL GROUP', '600 58px Montserrat,Arial', h * .86) };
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
  // reflections see the sky, the ground and a rough skyline of houses and trees
  const pm = new THREE.PMREMGenerator(R), envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyM)); const eg = new THREE.Mesh(new THREE.CircleGeometry(49, 32), new THREE.MeshBasicMaterial()); eg.rotation.x = -Math.PI / 2; eg.position.y = -1; envS.add(eg);
  const ringT = texOf(mkCanvas(2048, 256, (g, w, h) => { for (let x = 0; x < w;) { const b = 40 + rnd() * 90, t = 60 + rnd() * 90; g.fillStyle = ['#d9cfbd', '#cbbfae', '#e2dccf', '#c4b7a2'][rnd() * 4 | 0]; g.fillRect(x, h - t, b, t); g.fillStyle = '#4b555a'; for (let i = 12; i < b - 16; i += 26) for (let j = h - t + 16; j < h - 24; j += 38) g.fillRect(x + i, j, 13, 18); x += b + rnd() * 30 } for (let i = 0; i < 130; i++) { const x = rnd() * w, r = 16 + rnd() * 34; g.fillStyle = ['#3f5428', '#4e6632', '#344a22'][rnd() * 3 | 0]; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + (rnd() - .5) * r * 1.6, h - 20 - rnd() * r * 1.6, r * .5, 0, 7); g.fill() } } })); const ring = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 13, 48, 1, true), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, side: 2 })); ring.position.y = 4.5; envS.add(ring);
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#8a7a5c', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; scene.add(sun, sun.target, hemi);

  // ---------- neighbourhood: streets, plots and houses
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, envMapIntensity: .3, ...o });
  const far = new THREE.Mesh(new THREE.CircleGeometry(1000, 48), std('#cdbb99', { map: texOf(A.tex.soil, 1 / 90) })); far.rotation.x = -Math.PI / 2; far.position.y = -.42; far.receiveShadow = true; scene.add(far);
  { const g = new THREE.BufferGeometry(), p = [], ix = [], n = 260; for (let k = 0; k < 2; k++) for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, q = Math.sin(t * 3 + k) + Math.sin(t * 7.3 + 2 * k) * .6 + Math.sin(t * 17) * .22 + Math.sin(t * 41) * .08, h = Math.min(1, Math.max(.1, .42 + q * .42)) * (k ? 62 : 38), r = k ? 760 : 560; p.push(Math.cos(t) * r, -4, Math.sin(t) * r, Math.cos(t) * (r + h * 1.6), h, Math.sin(t) * (r + h * 1.6)) } for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const o = (k * (n + 1) + i) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, std('#7a805f', { side: 2 }))) }
  const winGlow = { value: 0 }, treeSpots = [];
  {
    const roadM = std('#e8e8e8', { map: tx('road', 1), envMapIntensity: .2 }), plane = (x0, z0, x1, z1, y, m = roadM) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const u = g.attributes.uv, k = 1 / 5; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (x1 - x0) * k, u.getY(i) * (z1 - z0) * k); const e = new THREE.Mesh(g, m); e.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); e.receiveShadow = true; scene.add(e) };
    plane(-190, 11.9, -70, 21.05, -.13); plane(70, 11.9, 190, 21.05, -.13); const lanes = [-17, -48, -79, -110, 66, 97, 128]; for (const z of lanes) plane(-190, z - 2.7, 190, z + 2.7, -.36); for (const s of [-1, 1]) for (const x of [78, 152]) { plane(s * x - 2.5, -140, s * x + 2.5, 11.9, -.35); plane(s * x - 2.5, 21, s * x + 2.5, 140, -.35) }
    const B = { near: { P: [], N: [], C: [], V: [], I: [] }, far: { P: [], N: [], C: [], V: [], I: [] } }, GL = { P: [], N: [], C: [], V: [], I: [] }; const c1 = new THREE.Color();
    const pal = ['#efe6d2', '#f3eee4', '#e2cfb2', '#ead6c6', '#d5d8d1', '#f0dfba', '#dfc0a4', '#e9e3da', '#c9d0d3'], acc = ['#a65f48', '#7d8a8c', '#b98a5a', '#8c6b58', '#5f7478'];
    const box = (T, x, y, z, w, h, d, col, lit = 0) => { c1.set(col); const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h; for (const [q, n, u, v] of [[[a, y, e, b, y, e, b, t, e, a, t, e], [0, 0, 1], w, h], [[b, y, c, a, y, c, a, t, c, b, t, c], [0, 0, -1], w, h], [[b, y, e, b, y, c, b, t, c, b, t, e], [1, 0, 0], d, h], [[a, y, c, a, y, e, a, t, e, a, t, c], [-1, 0, 0], d, h], [[a, t, e, b, t, e, b, t, c, a, t, c], [0, 1, 0], w, d], [[a, y, c, b, y, c, b, y, e, a, y, e], [0, -1, 0], w, d]]) { const o = T.P.length / 3; for (let i = 0; i < 12; i++) T.P.push(q[i]); for (let i = 0; i < 4; i++) { T.N.push(...n); const s = n[1] < 0 ? .5 : 1; lit ? T.C.push(lit, lit, lit) : T.C.push(c1.r * s, c1.g * s, c1.b * s) } T.V.push(0, 0, u / 2.2, 0, u / 2.2, v / 2.2, 0, v / 2.2); T.I.push(o, o + 1, o + 2, o, o + 2, o + 3) } };
    const house = (x, z, w, d, dir) => { // dir: +1 faces +z, -1 faces -z
      const near = Math.hypot(x, z) < 62, T = near ? B.near : B.far, col = pal[rnd() * pal.length | 0], ac = acc[rnd() * acc.length | 0], fl = 1 + (rnd() * 3.3 | 0), h0 = .5, H1 = 3.05, y0 = -.42, hw = w / 2, hd = d / 2, bal = rnd() < .8, bx = (rnd() < .5 ? -1 : 1) * w * .24, dd = z + dir * hd;
      box(T, x, y0, z, w + .3, h0, d + .3, '#a39a8c'); box(T, x, y0 + h0, z, w, fl * H1, d, col); const top = y0 + h0 + fl * H1;
      for (let f = 0; f < fl; f++) { const y = y0 + h0 + f * H1; if (f) box(T, x, y - .12, z, w + .16, .24, d + .16, rnd() < .5 ? '#f4f0e8' : ac);
        for (const s of [-1, 1]) for (const px of [-.3, .02, .32]) { const cx = x + px * w, cz = z + s * hd, lit = rnd() < .55 ? .35 + rnd() * .65 : 0.0001; if (s === dir && bal && f && Math.abs(px * w - bx) < w * .2) continue; box(GL, cx, y + .95, cz, 1.35, 1.25, .1, '#fff', lit); if (near) { box(T, cx, y + .85, cz, 1.6, .08, .3, '#d9d4c9'); for (const k of [-.7, 0, .7]) box(T, cx + k, y + .95, cz + s * .02, .06, 1.25, .12, '#efece5') } box(T, cx, y + 2.3, cz + s * .22, 1.75, .08, .55, '#e6e1d6') }
        for (const s of [-1, 1]) for (const pz of [-.22, .24]) { const lit = rnd() < .5 ? .3 + rnd() * .6 : .0001; box(GL, x + s * hw, y + .95, z + pz * d, .1, 1.25, 1.3, '#fff', lit); box(T, x + s * (hw + .22), y + 2.3, z + pz * d, .55, .08, 1.7, '#e6e1d6') }
        if (bal && f) { box(T, x + bx, y - .14, dd + dir * .65, w * .38, .16, 1.4, '#e9e4da'); box(T, x + bx, y, dd + dir * 1.3, w * .38, .95, .09, ac); for (const k of [-1, 1]) box(T, x + bx + k * w * .19, y, dd + dir * .65, .09, .95, 1.4, ac); box(GL, x + bx, y + .02, dd, 1.5, 2.1, .1, '#fff', rnd() < .6 ? .8 : .0001) } }
      box(T, x, top, z + hd - .07, w, .9, .14, col); box(T, x, top, z - hd + .07, w, .9, .14, col); box(T, x + hw - .07, top, z, .14, .9, d, col); box(T, x - hw + .07, top, z, .14, .9, d, col); const hx = x + (rnd() - .5) * w * .4; box(T, hx, top, z - dir * d * .22, 2.8, 2.5, 3.4, col); box(T, hx, top + 2.5, z - dir * d * .22, 3.2, .14, 3.8, '#e6e1d6'); box(T, hx + .3, top + 2.64, z - dir * d * .22, 1.15, 1.2, 1.15, rnd() < .6 ? '#1d1f22' : '#dfe3e4'); if (near && rnd() < .7) box(T, x - w * .3, top + .5, z + dir * d * .2, 1.9, .08, 1.1, '#26364f');
      const pw = w / 2 + 1, pd = d / 2 + 1.6; for (const s of [-1, 1]) { box(T, x + s * pw, y0, z, .15, 1.6, pd * 2, col); box(T, x, y0, z - dir * pd, pw * 2, 1.6, .15, col) } box(T, x - pw * .4, y0, z + dir * pd, pw * 1.2, 1.5, .15, col); box(T, x + pw * .86, y0, z + dir * pd, pw * .28, 1.5, .15, col); box(T, x + pw * .46, y0 + .1, z + dir * pd, pw * .5, 1.35, .05, '#2b2f32');
      if (rnd() < .75) treeSpots.push([x + (rnd() - .5) * w, z + dir * (pd + .7)]); if (rnd() < .3) treeSpots.push([x - pw + .6, z - dir * (d / 2 + .8)]);
    };
    const row = (z, dir, x0, x1) => { for (let x = x0; x < x1;) { const w = 9 + rnd() * 3.4, cx = x + w / 2 + 1; if (![78, 152].some(s => Math.abs(Math.abs(cx) - s) < w / 2 + 3.6) && rnd() < .93) house(cx, z, w, 8.6 + rnd() * 1.6, dir); x += w + 2.2 } };
    row(3, 1, 19.5, 180); row(3, 1, -180, -19.5); for (const [z, d] of [[-7.2, -1]]) { row(z - 1, d, 40, 180); row(z - 1, d, -180, -40) }
    for (const z of lanes) { if (z === 66) row(z + 9.5, -1, -180, 180); else { row(z - 9.5, 1, -180, 180); if (z !== -17) row(z + 9.5, -1, -180, 180) } }
    for (const [z, d] of [[30, -1], [44, 1], [56, 1]]) { row(z, d, 50, 180); row(z, d, -180, -50) }
    const mk = (T, m, sh) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(T.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(T.C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T.V, 2)); g.setIndex(T.I); const e = new THREE.Mesh(g, m); e.castShadow = sh; e.receiveShadow = sh; scene.add(e) };
    const wm = std('#fff', { vertexColors: true, normalMap: tx('plaster_n', 1, false) }); mk(B.near, wm, true); mk(B.far, wm, false);
    const gm = new THREE.MeshStandardMaterial({ color: '#2a363b', roughness: .06, envMapIntensity: 1.3 }); gm.onBeforeCompile = s => { s.uniforms.uE = winGlow; s.vertexShader = 'attribute vec3 color;varying float vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=color.r;'); s.fragmentShader = 'uniform float uE;varying float vE;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.4)*vE*uE*1.3;') }; mk(GL, gm, false);
  }

  // ---------- planting
  const leafT = texOf(A.tex.leaf_ash), shade = (g, cy, r) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), (p.getY(i) - cy) * 1.1, p.getZ(i)) / r, s = Math.min(1.12, .3 + .8 * d * d + .1 * (p.getY(i) - cy) / r); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.max(.25, s) } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g };
  const leafMat = (t, c, o = {}) => { const m = std(c, { map: t, alphaTest: .38, side: 2, vertexColors: true, envMapIntensity: .12, roughness: .75, alphaToCoverage: true, ...o }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS>0
    {vec3 l=directionalLights[0].direction;reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(.9,1.,.45)*.075*pow(clamp(dot(-normalize(vViewPosition),l)*.5+.5,0.,1.),2.);}
    #endif`) }; return m };
  const inst = (g, m, list, sh = true, par = scene, tint) => { const e = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, z, s, y = -.05], i) => { o.position.set(x, y, z); o.rotation.y = i * 2.399; o.scale.set(s * (.92 + (i * 7 % 5) * .04), s, s * (.92 + (i * 3 % 5) * .04)); o.updateMatrix(); e.setMatrixAt(i, o.matrix); if (tint) e.setColorAt(i, c.setHSL(.24 + (i * 13 % 9) * .006, .12 + (i * 5 % 7) * .02, .82 + (i * 11 % 6) * .03)) }); e.castShadow = sh; e.receiveShadow = sh; e.frustumCulled = false; par.add(e); return e };
  const TM = leafMat(leafT, '#f2f5dc'), bark = std('#cbbcab', { map: texOf(A.tex.bark, [.5, .3]) });
  const near1 = [[-15, 30, 1], [-27, 31, 1.08], [-19, 43, 1.12], [22, 26.4, 1.1], [19, 44, 1.05], [36, 28, 1.1], [-21.8, 8.8, .8], [25, 41, 1.15], [-44, 30, 1.05], [13, -12.8, .95]], near2 = [[-21, 25.5, 1.02], [15.5, 30, .95], [28, 33, 1.05], [-34, 27, 1.0], [22.6, 8.7, .85], [-12, -13, 1], [3, -13.5, .9], [-24, 38, 1.05], [46, 31, 1.05], [-3, -14.6, .85]];
  inst(shade(modelGeo('tree1_l'), 4.6, 3.1), TM, near1, true, scene, 1); inst(modelGeo('tree1_b'), bark, near1); inst(shade(modelGeo('tree2_l'), 4.0, 2.7), TM, near2, true, scene, 1); inst(modelGeo('tree2_b'), bark, near2);
  const fars = treeSpots.filter(([x, z]) => Math.hypot(x, z) > 24).map(([x, z]) => [x, z, .55 + rnd() * .5, -.42]); for (let i = 0; i < (small ? 120 : 300); i++) { const t = rnd() * 6.28, r = 150 + rnd() * 190; fars.push([Math.cos(t) * r, Math.sin(t) * r, .9 + rnd() * .8, -.42]) }
  inst(shade(modelGeo('far_l'), 4.6, 3.1), TM, fars, false, scene, 1); inst(modelGeo('far_b'), bark, fars, false);
  const shrubs = [], flw = [], rs = []; for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; shrubs.push([s * (1.7 + (i >> 1) * .5), 9.95, .6 + rnd() * .3, .2]) } for (let i = 0; i < 26; i++) shrubs.push([-16.5 + rnd() * .5, -8.8 + i * .7, .8 + rnd() * .4, 0], [16.4 - rnd() * .5, -8.8 + i * .7, .8 + rnd() * .4, 0]);
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; flw.push([s * (1.9 + rnd() * 20), 23 + rnd() * .7, .65 + rnd() * .45, -.1]) } for (const [a, b] of [[1285, 1190], [1420, 1190], [1560, 1190], [250, 1190], [420, 1190], [590, 1190]]) for (const k of [22, 66]) rs.push([X(a + k), Z(b + 15), .62, floorY(5) + .4]);
  const sg = shade(modelGeo('shrub'), .35, .75), SM = leafMat(leafT, '#dfe8c4'), FT = texOf(mkCanvas(512, 512, (g, w, h) => { g.translate(256, 480); for (let i = 0; i < 95; i++) { const a = -Math.PI / 2 + (rnd() - .5) * 1.5, r = 60 + rnd() * 390, x = Math.cos(a) * r, y = Math.sin(a) * r, pk = rnd() < .62; for (let k = 0; k < (pk ? 5 : 2); k++) { g.save(); g.translate(x + (rnd() - .5) * 26, y + (rnd() - .5) * 26); g.rotate(rnd() * 7); g.fillStyle = pk ? ['#d6337c', '#e85a9b', '#c22a6d', '#f07fb2'][rnd() * 4 | 0] : ['#4f7a34', '#3d6428', '#6a9445'][rnd() * 3 | 0]; g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(13, -3, 0, 16); g.quadraticCurveTo(-13, -3, 0, -17); g.fill(); g.restore() } } }));
  inst(sg, SM, shrubs, true, scene, 1); inst(sg, leafMat(FT, '#fff'), flw); inst(sg, SM, rs, true, roof, 1);
  { // blades of grass in the garden
    const P = [], N = [], C = [], I = []; for (let b = 0; b < 7; b++) { const a = b * 2.4, r = .02 + (b * 5 % 7) * .012, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .035 + (b * 3 % 5) * .009, dx = Math.cos(a + 1) * .006, dz = Math.sin(a + 1) * .006, lx = Math.cos(a) * h * .6, lz = Math.sin(a) * h * .6, o = P.length / 3; P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); C.push(.8, .84, .66, .8, .84, .66, 1.25, 1.25, 1); I.push(o, o + 1, o + 2) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const l = [], n = small ? 5000 : 26000; while (l.length < n) { const x = (rnd() - .5) * 46, z = 22.5 + rnd() ** 1.15 * 29; if (Math.abs(x) < 1.25 || (z > 34.8 && z < 37.2 && Math.abs(x) < 22.2)) continue; l.push([x, z, .8 + rnd() * .9, -.045]) } const e = inst(g, std('#93a35a', { vertexColors: true, side: 2, envMapIntensity: .1 }), l, false); e.receiveShadow = true;
  }
  { // palms by the gate, as in the elevation drawing
    const pt = mkCanvas(256, 1024, (g, w, h) => { g.lineCap = 'round'; g.strokeStyle = '#8a9448'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, h); g.lineTo(128, 10); g.stroke(); for (let y = 8; y < h - 70; y += 9) { const l = 122 * Math.sin(Math.PI * Math.min(1, (y + 60) / h * .95)); for (const s of [-1, 1]) { g.strokeStyle = ['#567a33', '#6c9142', '#446629'][rnd() * 3 | 0]; g.lineWidth = 5.5; g.beginPath(); g.moveTo(128, y + 46); g.quadraticCurveTo(128 + s * l * .5, y + 10, 128 + s * l, y - 6 + rnd() * 26); g.stroke() } } });
    const P = [], V = [], N = [], C = [], I = []; for (let f = 0; f < 21; f++) { const t = f / 21 * 6.283 + rnd() * .25, up = .1 + rnd() * 1.1, c = Math.cos(t), s = Math.sin(t); for (const side of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= 9; i++) { const u = i / 9, r = u * 2.5, y = 5.6 + up * u * 1.7 - u * u * (1.7 + (1.2 - up) * .95), wd = .46; P.push(c * r, y, s * r, c * r - s * side * wd, y - .2, s * r + c * side * wd); V.push(.5, u, side < 0 ? 0 : 1, u); for (let k = 0; k < 2; k++) { N.push(c * .25 - s * side * .35, .9, s * .25 + c * side * .35); C.push(.75 + .3 * u, .75 + .3 * u, .7 + .2 * u) } if (i) { const k = o + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k) } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const tr = new THREE.CylinderGeometry(.1, .17, 5.7, 12, 24); { const p = tr.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .07 * Math.sin(p.getY(i) * 26); p.setX(i, p.getX(i) * k + Math.sin((p.getY(i) + 2.8) * .28) * .16 - .12); p.setZ(i, p.getZ(i) * k) } tr.translate(0, 2.8, 0); tr.computeVertexNormals() } const l = [[-19.3, 9.2, 1.15], [19.5, 9.4, 1.05], [-16.5, 24.6, .95], [17, 25, 1]]; inst(g, leafMat(texOf(pt), '#fff'), l); inst(tr, std('#b3a28f', { map: texOf(A.tex.bark, .4) }), l);
  }
  { // cars
    const K = { car_paint: new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .38, metalness: .25, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .75 }), car_dark: std('#121314', { roughness: .45, envMapIntensity: .5 }), car_glass: new THREE.MeshStandardMaterial({ color: '#0a0e10', roughness: .03, envMapIntensity: .9 }), car_rim: new THREE.MeshStandardMaterial({ color: '#8d9194', metalness: .9, roughness: .3, envMapIntensity: .7 }), car_tyre: std('#17181a', { roughness: .95 }), car_head: new THREE.MeshStandardMaterial({ color: '#eef3f5', roughness: .1, emissive: '#8a8f92' }), car_tail: new THREE.MeshStandardMaterial({ color: '#8f1512', roughness: .15, emissive: '#3a0503' }) };
    for (const k in K) { const e = new THREE.InstancedMesh(modelGeo(k), K[k], CARS.length), o = new THREE.Object3D(); CARS.forEach(([x, z, t, c], i) => { o.position.set(x, (Math.abs(z) > 9 ? -.12 : 0) + .16, z); o.rotation.y = t; o.scale.setScalar(1); o.updateMatrix(); e.setMatrixAt(i, o.matrix); if (k === 'car_paint') e.setColorAt(i, new THREE.Color(c)) }); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; scene.add(e) }
  }
  // street lamps
  const lampM = new THREE.MeshBasicMaterial({ color: '#ffe6bd' }); for (const x of [-32, -14, 14, 32]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 5.4, 12), std('#2f3234')); p.position.set(x, 2.6, 22.4); p.castShadow = true; const a = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, 1.4), std('#2f3234')); a.position.set(x, 5.3, 21.8); const b = new THREE.Mesh(new THREE.BoxGeometry(.24, .05, .6), lampM); b.position.set(x, 5.26, 21.3); scene.add(p, a, b) }

  // ---------- time of day (equinox sun at 19.9° N; +z east, -x south)
  const C = c => new THREE.Color(c), mix = (o, a, b, t) => o.lerpColors(a, b, Math.max(0, Math.min(1, t))), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
  const K = { nT: C('#070d1c'), nH: C('#1c2c44'), dT: C('#35558a'), dH: C('#f2ad7c'), aT: C('#1f5fb4'), aH: C('#bcd3e6') }; let envT = -9, envOut = null, envIn = null;
  const st = { hour: 9, inside: 0, sunDir: new THREE.Vector3(), mirror: null };
  function setTime(h, force) {
    st.hour = h; const a = (h - 12.4) / 12 * Math.PI, la = .347, e = -Math.sin(a), up = Math.cos(a) * Math.cos(la), so = Math.cos(a) * Math.sin(la); const d = st.sunDir.set(-so, up, e).normalize();
    const day = ss(-.12, .28, up), dusk = ss(-.2, .03, up), night = 1 - ss(-.22, -.02, up);
    mix(SU.top.value, K.nT, K.dT, dusk).lerp(K.aT, day); mix(SU.hor.value, K.nH, K.dH, dusk).lerp(K.aH, day); mix(SU.sunC.value, C('#ff7a33'), C('#ffeed6'), ss(0, .42, up)); SU.sun.value.copy(d); SU.night.value = night;
    const si = ss(-.02, .16, up); sun.color.copy(SU.sunC.value); sun.intensity = 4.1 * si; if (night > .8) { sun.color.set('#8fa9d8'); sun.intensity = .5; d.set(.35, .75, .55).normalize() }
    const sk = U.sky.value; mix(sk, C('#434c62'), C('#a58fa6'), dusk).lerp(C('#c6d6ec'), day); st.skyI = .16 + .7 * (1 - dusk) + 1.25 * dusk * .55 + 1.2 * day; sk.multiplyScalar(st.skyI);
    hemi.color.copy(sk); hemi.intensity = 1; hemi.groundColor.set('#8a7a5c').multiplyScalar(.12 + .6 * day);
    scene.fog.color.copy(SU.hor.value).lerp(SU.top.value, .1); scene.fog.near = 40; scene.fog.far = 640;
    st.day = day; st.night = 1 - ss(-.05, .2, up); winGlow.value = st.night; signs.forEach(m => m.emissiveIntensity = st.night * .8); U.glow.value = st.night; lampM.color.set('#ffe6bd').multiplyScalar(.7 + st.night * 4);
    for (let q = 0; q < 5; q++) { const z = q ? QUAD[q][1] : 1; bounce[q].value.copy(sun.color).multiplyScalar(night > .8 ? 0 : sun.intensity * (q ? Math.max(.12, d.z * z * 1.1) : .8)) }
    if (force || Math.abs(envT - h) > .24) { envT = h; const k = .08 + .92 * dusk; eg.material.color.set('#8d8069').multiply(sk).multiplyScalar(.42); ring.material.color.copy(sk).multiplyScalar(.5); const t = pm.fromScene(envS, 0, .1, 100); if (envOut) envOut.dispose(); envOut = t }
    setEnv(); tone(); shadow();
  }
  const setEnv = () => { scene.environment = st.inside > .6 && envIn ? envIn.texture : envOut.texture };
  // inside a room, shiny things reflect that room
  const cubeT = new THREE.WebGLCubeRenderTarget(small ? 64 : 128, half), cubeC = new THREE.CubeCamera(.08, 500, cubeT);
  function capture(x, y, z) { const m = U.mirK.value; U.mirK.value = 0; scene.environment = envOut.texture; cubeC.position.set(x, y, z); dome.position.set(x, y, z); cubeC.update(R, scene); const t = pm.fromCubemap(cubeT.texture); if (envIn) envIn.dispose(); envIn = t; U.mirK.value = m; setEnv() }
  function tone() { // eyes adapt when stepping indoors
    const i = st.inside, n = st.night; R.toneMappingExposure = (.88 + n * .5) * (1 + i * (.5 - n * .36)); U.boost.value = 1.25 + i * 5.4; U.inn.value = i > .6 ? 1 : 0; if (envOut) setEnv();
    U.lamp.value.set('#ffd6a2').lerp(C('#fff4e6'), st.day).multiplyScalar(n * (2.1 - .25 * i) + (1 - n) * (.12 + i * 1.75));
  }
  let sc = [0, 6, 2, 27]; const isNight = () => SU.night.value > .8;
  function shadow(c) { if (c) sc = c; const [x, y, z, r] = sc; sun.target.position.set(x, y, z); sun.position.copy(isNight() ? new THREE.Vector3(.35, .75, .55) : st.sunDir).multiplyScalar(90).add(sun.target.position); const k = sun.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 10; k.far = 190; k.updateProjectionMatrix(); sun.shadow.normalBias = r > 20 ? .03 : .012; sun.shadow.radius = r > 20 ? 1.6 : 3; R.shadowMap.needsUpdate = true }

  // ---------- opening a floor: everything above glides up
  function lift(n, t) { // t 0 closed, 1 open
    const e = t * t * (3 - 2 * t), y = e * 16; for (let k = 1; k <= 4; k++) { const up = n && k > n; floors[k].g.position.y = floors[k].core.position.y = up ? y : 0; floors[k].g.visible = floors[k].core.visible = !(up && t > .99); for (let q = 1; q <= 4; q++) { const c = floors[k].flats[q].ceil; c.position.y = n === k ? y : 0; c.visible = !(n === k && t > .99) } }
    roof.position.y = n ? y : 0; roof.visible = !(n && t > .99);
  }

  // ---------- drawing: polished-floor mirror, then the scene, then lens glow and film tone
  const main = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4 }), blo = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }));
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (f, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;' + f, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const down = sm(`uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.)*p;vec3 s=texture2D(t,v+o).rgb;s=min(s,vec3(12.));if(k>0.){float b=max(s.r,max(s.g,s.b));s*=smoothstep(.85,2.2,b);}c+=s;}gl_FragColor=vec4(c*.25,1.);}`, { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
  const upM = sm(`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(p.x,0.)).rgb+texture2D(t,v-vec2(p.x,0.)).rgb+texture2D(t,v+vec2(0.,p.y)).rgb+texture2D(t,v-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.,1.);}`, { t: { value: null }, p: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  const fin = sm(`uniform sampler2D t,b;void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.11;vec2 q=v-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float l=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,1.07);gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.011;}`, { t: { value: main.texture }, b: { value: blo[0].texture } });
  const pass = (m, to, src) => { quad.material = m; if (src) { m.uniforms.t.value = src.texture; m.uniforms.p.value.set(1 / src.width, 1 / src.height) } R.setRenderTarget(to); R.render(qs, qc) };
  const mc = new THREE.PerspectiveCamera(), nP = new THREE.Vector3(0, 1, 0), pl2 = new THREE.Plane(), cp = new THREE.Vector4(), q4 = new THREE.Vector4(), tgt = new THREE.Vector3(), upv = new THREE.Vector3(); let quality = 2;
  const outdoor = []; scene.children.forEach(o => { if (o.isInstancedMesh) outdoor.push(o) }); // trees, cars and grass are left out of floor reflections
  function mirrorPass(y) { // same construction as three.js Reflector: a camera below the floor, clipped at the floor
    mc.fov = cam.fov; mc.aspect = cam.aspect; mc.near = cam.near; mc.far = cam.far; mc.projectionMatrix.copy(cam.projectionMatrix); cam.getWorldDirection(tgt).add(cam.position); tgt.y = 2 * y - tgt.y; mc.position.copy(cam.position); mc.position.y = 2 * y - mc.position.y; upv.set(0, 1, 0).applyQuaternion(cam.quaternion); upv.y *= -1; mc.up.copy(upv); mc.lookAt(tgt); mc.updateMatrixWorld(); mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
    U.mirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    pl2.setFromNormalAndCoplanarPoint(nP, tgt.set(0, y + .004, 0)).applyMatrix4(mc.matrixWorldInverse); cp.set(pl2.normal.x, pl2.normal.y, pl2.normal.z, pl2.constant); const p = mc.projectionMatrix, e = p.elements; q4.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q4)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; mc.projectionMatrixInverse.copy(p).invert();
    floorsM.forEach(m => m.visible = false); outdoor.forEach(m => m.visible = false); U.mir.value = blackT; dome.position.copy(mc.position); const sb = R.shadowMap.needsUpdate; R.setRenderTarget(mir); R.clear(); R.render(scene, mc); floorsM.forEach(m => m.visible = true); outdoor.forEach(m => m.visible = true); U.mir.value = mir.texture; U.mirK.value = 1;
  }
  function render(floor) {
    R.info.reset(); if (floor !== null && quality > 0) mirrorPass(floor); else U.mirK.value = 0; dome.position.copy(cam.position);
    R.setRenderTarget(main); R.clear(); R.render(scene, cam);
    let s = main; down.uniforms.k.value = 1; for (const b of blo) { pass(down, b, s); s = b; down.uniforms.k.value = 0 } const ac = R.autoClear; R.autoClear = false; for (let i = blo.length - 1; i > 0; i--) pass(upM, blo[i - 1], blo[i]); R.autoClear = ac;
    quad.material = fin; R.setRenderTarget(null); R.render(qs, qc);
  }
  function resize(w, h) { ratio = Math.min(devicePixelRatio, 2, Math.sqrt(budget / (w * h))); R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; const W0 = w * ratio | 0, H0 = h * ratio | 0; main.setSize(W0, H0); let a = W0, b = H0; for (const t of blo) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b) } const k = small ? .4 : .55; mir.setSize(W0 * k | 0, H0 * k | 0) }
  const ease = () => { if (quality === 0) return false; quality--; budget *= .62; resize(innerWidth, innerHeight); return true }; // slower device: lighter picture

  const warm = () => { furnish(1, true); render(null); furnish(1, false); R.shadowMap.needsUpdate = true }; // prepare the interiors while the logo is on screen
  const ray = new THREE.Raycaster(); ray.camera = cam;
  const solids = flat.filter(p => p.g !== 'ceil' && !p.nc && p.m !== 'glass' && p.m !== 'skirt' && p.m !== 'switch' && p.m !== 'dframe' && p.a[1] < 1.3 && p.b[1] > .16 && p.m !== 'tile');
  return { THREE, R, scene, cam, U, st, setTime, tone, shadow, lift, furnish, floors, picks, ray, solids, dome, render, resize, capture, ease, warm };
}
