import { M, X, Z, ROOMS, WAY, LINKS } from './plan.js';
import { makeWorld, QUAD, floorY, TEX } from './world.js';
const $ = s => document.querySelector(s), body = document.body, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WHERE = { 1: ['South-west corner', 'rear side'], 2: ['North-west corner', 'rear side'], 3: ['North-east corner', 'road and garden side'], 4: ['South-east corner', 'road and garden side'] };
const ORD = ['Ground', 'First', 'Second', 'Third', 'Fourth'], total = Math.round(Object.values(ROOMS).reduce((s, r) => s + r.a, 0));
const S = { view: 'home', n: 0, q: 0, room: 'living', spot: 0 };

// ---------- load
const petals = [...document.querySelectorAll('.pt')], step = i => petals.slice(0, i).forEach(p => p.classList.add('on'));
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u });
step(1);
let W;
try {
  const jobs = [img('assets/light-flat.webp'), img('assets/light-site.webp'), fetch('assets/tex/models.json').then(r => r.json()), fetch('assets/tex/models.bin').then(r => r.arrayBuffer()), Promise.race([document.fonts?.load('600 40px Montserrat').catch(() => 0), new Promise(r => setTimeout(r, 1500))]), ...TEX.map(t => img(`assets/tex/${t}.webp`))]; let got = 0;
  jobs.forEach(p => p.then(() => { const k = ++got / jobs.length; $('#loadt').textContent = `Preparing your site visit, ${Math.round(k * 100)}%`; step(1 + Math.floor(k * 2)) }));
  const [flat, site, meta, bin, , ...ims] = await Promise.all(jobs);
  $('#loadt').textContent = 'Opening the gate'; await new Promise(r => setTimeout(r, 60));
  W = makeWorld($('#c'), { flat, site, meta, bin, tex: Object.fromEntries(TEX.map((t, i) => [t, ims[i]])) }, innerWidth < 900 || /Android|iPhone|iPad/.test(navigator.userAgent));
} catch (e) { console.error(e); $('#loadt').textContent = 'The 3D view could not start. Update your browser or turn on hardware acceleration, then reload.'; throw e }
step(3);
const { THREE, R, scene, cam, st } = W, V3 = THREE.Vector3, small = () => innerWidth <= 900;

// ---------- cameras. orbit: around a point; walk: at eye height; look: fixed place, free view
const orb = { t: new V3(0, 6.5, 0), th: .32, ph: 1.4, r: 40, g: {} }, eye = { p: new V3(), yaw: 0, pit: 0, yv: 0, pv: 0 };
let from = null, blend = 1, dur = 1.4, dirty = 4, liftN = 0, liftV = 0, liftTo = 0, glide = null, last = 0, off = [0, 0], offT = [0, 0], orbTo = null;
const wake = (n = 3) => { dirty = Math.max(dirty, n) };
const wx = (q, x) => X(x) * QUAD[q][0], wz = (q, z) => Z(z) * QUAD[q][1];
const isEye = () => S.view === 'walk' || S.view === 'arrive';
const Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new V3(), L = new THREE.Matrix4();
function pose() {
  if (isEye()) { P.copy(eye.p); Q.setFromEuler(E.set(eye.pit, eye.yaw, 0)); return S.view === 'walk' ? (innerWidth < innerHeight ? 82 : 66) : (innerWidth < innerHeight || S.spot === 2 ? 72 : 55) }
  const s = Math.sin(orb.ph); P.set(orb.t.x + orb.r * s * Math.sin(orb.th), orb.t.y + orb.r * Math.cos(orb.ph), orb.t.z + orb.r * s * Math.cos(orb.th)); L.lookAt(P, orb.t, cam.up); Q.setFromRotationMatrix(L); return 38;
}
function fly(d = 1.5) { from = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov, i: st.inside }; blend = calm ? 1 : 0; dur = d; wake() }
const face = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));

const SPOTS = [
  { n: 'Front gate', d: 'The road side, with the garden behind you', p: [7, 1.65, 17.6], l: [-1.5, 5.4, 6] },
  { n: 'Stilt parking', d: 'Allotted car parking under the building', p: [-15.3, 1.7, 8.4], l: [2, 1.3, -1.5] },
  { n: 'Lift and stairs', d: 'Ground lobby with a KONE lift', p: [.9, 1.6, 1.0], l: [-.2, 1.3, -2] },
  { n: 'Garden across the road', d: '15,000 sq ft, right in front', p: [-1.6, 1.65, 43], l: [.6, 5.2, 0] },
  { n: 'Terrace sit-out', d: 'Common seating on the roof', p: [4.6, floorY(5) + 1.65, 4.9], l: [9.4, floorY(5) + .9, 1.5] },
];

function go(view, o = {}) {
  const was = S.view; Object.assign(S, o); S.view = view; body.dataset.view = view; $('#lift').classList.remove('show'); glide = null; keys.clear(); setHov(null);
  if (view === 'home') { liftTo = 0; Object.assign(orb, { th: was === 'home' && !o.reset ? orb.th : .32, ph: 1.5, r: homeR() }); orb.t.set(0, small() ? 10.5 : 8.6, 0); W.shadow([0, 6, 2, 27]) }
  if (view === 'open') {
    W.furnish(S.n, true); if (liftN !== S.n) { for (let k = 1; k < 5; k++) if (k !== S.n) W.furnish(k, false); if (liftV > 0) W.lift(0, 0); liftN = S.n; liftV = was === 'walk' ? 1 : 0 } if (was === 'walk') liftV = Math.max(liftV, .6); liftTo = 1;
    const [sx, sz] = QUAD[S.q]; orb.t.set(wx(S.q, 545), floorY(S.n) + .4, wz(S.q, 1030)); orb.th = Math.atan2(-sx * .42, sz); orb.ph = .62; orb.r = small() ? (innerHeight > innerWidth ? 31 : 20) : 23; W.shadow([orb.t.x, floorY(S.n), orb.t.z, 13]);
  }
  if (view === 'walk') { W.furnish(S.n, true, was === 'open' ? 0 : S.q); liftN = S.n; W.shadow([wx(S.q, 545), floorY(S.n), wz(S.q, 1030), 10]); if (was !== 'walk' || o.jump) { place(S.room); liftTo = 0 } if (was !== 'open') { W.lift(0, 0); liftV = 0 } }
  if (view === 'arrive') { liftTo = 0; const s = SPOTS[S.spot]; eye.p.set(...s.p); const l = new V3(...s.l); eye.yaw = face(eye.p, l); eye.pit = Math.atan2(l.y - s.p[1], Math.hypot(l.x - s.p[0], l.z - s.p[2])); eye.yv = eye.pv = 0; W.shadow(S.spot === 4 ? [8, floorY(5), 2, 14] : [0, 4, 8, 27]) }
  fly(view === 'walk' || was === 'walk' ? 1.9 : 1.5); panels(); hash();
}
const homeR = () => { const a = innerWidth / innerHeight; return a > 1.25 ? 46 : Math.min(74, 47 / Math.max(a, .5) * .86) };
function place(r) { const R0 = ROOMS[r]; eye.p.set(wx(S.q, R0.eye[0]), floorY(S.n) + 1.55, wz(S.q, R0.eye[1])); const l = new V3(wx(S.q, R0.look[0]), 0, wz(S.q, R0.look[1])); eye.yaw = face(eye.p, l); eye.pit = r === 'cbath' || r === 'mbath' ? -.55 : -.13; eye.yv = eye.pv = 0 }

// walk between rooms through the doorways
function route(a, b) { const seen = { [a]: null }, qu = [a]; while (qu.length) { const c = qu.shift(); if (c === b) break; for (const [u, v, p] of LINKS) for (const [f, t, pts] of [[u, v, p], [v, u, [...p].reverse()]]) if (f === c && !(t in seen)) { seen[t] = [c, pts]; qu.push(t) } } const out = []; let c = b; while (seen[c]) { out.unshift(...seen[c][1]); c = seen[c][0] } return out }
function toRoom(r) {
  if (S.view !== 'walk') return go('walk', { room: r });
  const cur = roomAt() || S.room; S.room = r; mark();
  if (calm) { place(r); fly(); return }
  const pts = (cur === r ? [] : route(cur, r)); pts.push(ROOMS[r].eye); const path = [eye.p.clone(), ...pts.map(([x, z]) => new V3(wx(S.q, x), eye.p.y, wz(S.q, z)))]; let len = 0; const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(len += path[i].distanceTo(path[i - 1]));
  const e = path[path.length - 1], R0 = ROOMS[r]; glide = { path, cum, len, s: 0, T: Math.max(.9, len / 2.5), end: face(e, new V3(wx(S.q, R0.look[0]), 0, wz(S.q, R0.look[1]))), pit: r.endsWith('bath') ? -.55 : -.13 }; eye.yv = eye.pv = 0; wake();
}
const at = (g, d) => { let i = 1; while (i < g.cum.length - 1 && g.cum[i] < d) i++; const a = g.cum[i - 1], b = g.cum[i]; return g.path[i - 1].clone().lerp(g.path[i], b > a ? Math.min(1, (d - a) / (b - a)) : 1) };
const turn = (a, b, k) => { let d = (b - a + Math.PI) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; return a + (d - Math.PI) * k };
function here() { return [eye.p.x * QUAD[S.q][0] / M + 968.5, eye.p.z * QUAD[S.q][1] / M + 831] }
function roomAt() { const [x, z] = here(); for (const k in ROOMS) { const r = ROOMS[k].r; if (x > r[0] - 4 && x < r[2] + 4 && z > r[1] - 4 && z < r[3] + 4) return k } return x > 409 && x < 500 && z > 1022 && z < 1118 ? 'hall' : null }
const RAD = .17; function blocked(x, z) { x *= QUAD[S.q][0]; z *= QUAD[S.q][1]; if (x > X(889) || z < Z(836)) return true; for (const p of W.solids) { const dx = Math.max(p.a[0] - x, 0, x - p.b[0]), dz = Math.max(p.a[2] - z, 0, z - p.b[2]); if (dx * dx + dz * dz < RAD * RAD) return true } return false }
function stepTo(dx, dz) { const p = eye.p, stuck = blocked(p.x, p.z); let m = false; if (stuck || !blocked(p.x + dx, p.z)) { p.x += dx; m = true } if (stuck || !blocked(p.x, p.z + dz)) { p.z += dz; m = true } return m }

// ---------- input
const cv = $('#c'), ptr = new Map(), keys = new Set(); let moved = 0, pinch = 0, hov = null, target = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; cv.classList.add('drag'); cv.focus({ preventScroll: true }); $('#lift').classList.remove('show') });
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') hover(e.clientX, e.clientY); return }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; return }
  if (isEye()) { if (glide && moved > 8) glide = null; const k = cam.fov / innerHeight * Math.PI / 180 * 1.15; eye.yaw += dx * k; eye.pit += dy * k; eye.yv = dx * k; eye.pv = dy * k; eye.pit = Math.max(-1.35, Math.min(1.2, eye.pit)) }
  else { orb.vx = -dx * .0055; orb.vy = -dy * .004; orb.th += orb.vx; orb.ph += orb.vy; clamp() } wake();
});
const up = e => { if (!ptr.delete(e.pointerId)) return; cv.classList.remove('drag'); if (e.type === 'pointerup' && moved < 7) tap(e.clientX, e.clientY) };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0016)) }, { passive: false });
function zoom(k) { if (S.view === 'walk') { const d = (1 - k) * 2.2; stepTo(-Math.sin(eye.yaw) * d, -Math.cos(eye.yaw) * d) } else if (!isEye()) { orb.r *= k; clamp() } wake() }
function clamp() { const o = S.view === 'open'; orb.ph = Math.max(o ? .05 : .25, Math.min(o ? 1.25 : 1.53, orb.ph)); orb.r = Math.max(o ? 9 : 20, Math.min(o ? 40 : 80, orb.r)) }
addEventListener('keydown', e => { if (e.target.closest?.('input,select,dialog,textarea')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'Escape') { if (S.view === 'walk') go('open'); else if (S.view !== 'home') go('home') } if (/^(Arrow|[wasdqe]$)/.test(k)) { if (e.target.closest('button') && /Arrow/.test(k)) return; keys.add(k); glide = null; e.preventDefault(); wake() } });
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => keys.clear());
const nd = new THREE.Vector2(); function cast(x, y) { nd.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); W.ray.setFromCamera(nd, cam) }
function pick(x, y) { if (S.view !== 'home') return null; cast(x, y); W.picks.forEach(p => p.visible = true); const h = W.ray.intersectObjects(W.picks, false)[0]; W.picks.forEach(p => p.visible = p === hov); return h?.object || null }
function hover(x, y) { const h = blend < 1 ? null : pick(x, y); setHov(h); cv.classList.toggle('pt', !!h) }
function setHov(h) { if (h === hov) return; if (hov) hov.visible = false; hov = h; document.querySelectorAll('.lr .hov').forEach(b => b.classList.remove('hov')); const f = $('#flag'); if (h) { h.visible = true; h.material.opacity = .42; const { n, q } = h.userData; f.innerHTML = `<b>Flat ${n}0${q}</b><span>${ORD[n]} floor, ${WHERE[q][0].toLowerCase()}, ${WHERE[q][1]}</span>`; $(`[data-f="${n}${q}"]`)?.classList.add('hov') } f.hidden = !h; wake() }
function tap(x, y) {
  if (S.view === 'home') { const h = pick(x, y); if (h) go('open', { n: h.userData.n, q: h.userData.q }); return }
  if (S.view === 'walk') { cast(x, y); const fy = floorY(S.n), d = W.ray.ray.direction, o = W.ray.ray.origin; if (d.y < -.04) { const t = (fy - o.y) / d.y, p = o.clone().addScaledVector(d, Math.min(t, 6)); target = { x: p.x, z: p.z, t: 0 }; glide = null; wake() } }
}

// ---------- frame
const tags = $('#tags'), v = new V3();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let busy = ptr.size > 0;
  if (!ptr.size) {
    if (isEye()) { if (Math.abs(eye.yv) + Math.abs(eye.pv) > 2e-4) { eye.yaw += eye.yv; eye.pit = Math.max(-1.35, Math.min(1.2, eye.pit + eye.pv)); const k = Math.exp(-dt * 6); eye.yv *= k; eye.pv *= k; busy = true } }
    else if (Math.abs(orb.vx || 0) + Math.abs(orb.vy || 0) > 2e-4) { orb.th += orb.vx; orb.ph += orb.vy; const k = Math.exp(-dt * 5); orb.vx *= k; orb.vy *= k; clamp(); busy = true }
  }
  if (keys.size) {
    busy = true; const f = (keys.has('w') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('s') || keys.has('ArrowDown') ? 1 : 0), r = (keys.has('ArrowRight') || keys.has('e') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('q') ? 1 : 0), sd = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    if (S.view === 'walk') { target = null; eye.yaw -= r * dt * 1.7; const s = Math.sin(eye.yaw), c = Math.cos(eye.yaw), k = dt * 1.9; stepTo((-s * f + c * sd) * k, (-c * f - s * sd) * k) } else if (isEye()) { eye.yaw -= (r + sd) * dt * 1.4; eye.pit += f * dt } else { orb.th += (r + sd) * dt * 1.1; orb.ph -= f * dt * .7; clamp() }
  }
  if (target && S.view === 'walk') { const dx = target.x - eye.p.x, dz = target.z - eye.p.z, d = Math.hypot(dx, dz); target.t += dt; const k = Math.min(d, dt * 2.4); if (d < .06 || target.t > 5 || !stepTo(dx / d * k, dz / d * k)) target = null; busy = true }
  if (glide) { const g = glide; g.s = Math.min(1, g.s + dt / g.T); const e = g.s < .5 ? 2 * g.s * g.s : 1 - (2 - 2 * g.s) ** 2 / 2, d = e * g.len; eye.p.copy(at(g, d)); const ah = at(g, Math.min(g.len, d + .9)); const w = Math.max(0, (g.s - .6) / .4), dir = ah.distanceTo(eye.p) > .15 ? face(eye.p, ah) : g.end; eye.yaw = turn(eye.yaw, w > 0 ? turn(dir, g.end, Math.min(1, w * 1.6)) : dir, 1 - Math.exp(-dt * 5)); eye.pit += (g.pit - eye.pit) * (1 - Math.exp(-dt * 3)); if (g.s >= 1) { glide = null; let k = 0; settle = { y: g.end, t: .7 } } busy = true }
  if (settle) { if (ptr.size || glide || S.view !== 'walk') settle = null; else { eye.yaw = turn(eye.yaw, settle.y, 1 - Math.exp(-dt * 6)); settle.t -= dt; if (settle.t < 0) settle = null; busy = true } }
  if (liftV !== liftTo) { if (!(S.view === 'walk' && blend < .45)) { const d = calm ? 1 : dt / 1.5; liftV = liftTo > liftV ? Math.min(liftTo, liftV + d) : Math.max(liftTo, liftV - d * 1.4); W.lift(liftN, liftV); R.shadowMap.needsUpdate = true } if (liftV === 0 && S.view !== 'walk') { if (liftN) W.furnish(liftN, false); liftN = 0 } busy = true }
  if (blend < 1) { blend = Math.min(1, blend + dt / dur); busy = true; if (blend >= 1 && S.view === 'walk') W.furnish(S.n, true, S.q) }
  const e = blend * blend * (3 - 2 * blend), ins = S.view === 'walk' ? 1 : S.view === 'open' ? .5 : S.view === 'arrive' && S.spot === 2 ? 1 : S.spot === 1 ? .3 : 0, f = pose();
  if (from && blend < 1) { cam.position.lerpVectors(from.p, P, e); cam.quaternion.slerpQuaternions(from.q, Q, e); cam.fov = from.f + (f - from.f) * e; st.inside = from.i + (ins - from.i) * e; W.tone() } else { cam.position.copy(P); cam.quaternion.copy(Q); cam.fov = f; if (st.inside !== ins) { st.inside = ins; W.tone() } }
  offT = S.view === 'open' ? (small() ? [0, innerHeight * .2] : [55, 10]) : S.view === 'home' && !small() ? [-60, -10] : [0, 0]; for (const i of [0, 1]) { const d = offT[i] - off[i]; if (Math.abs(d) > .5) { off[i] += d * Math.min(1, dt * 4); busy = true } else off[i] = offT[i] }
  if (busy) wake(2); if (dirty <= 0) return; dirty--;
  cam.setViewOffset(innerWidth, innerHeight, off[0], off[1], innerWidth, innerHeight); cam.near = S.view === 'walk' ? .05 : .3; cam.updateProjectionMatrix(); if (S.view === 'walk' && blend >= 1 && !glide && capAt !== `${S.n}${S.q}${S.room}${st.hour}` && ptr.size === 0) { capAt = `${S.n}${S.q}${S.room}${st.hour}`; const r = ROOMS[S.room].r; W.capture(wx(S.q, (r[0] + r[2]) / 2), floorY(S.n) + 1.35, wz(S.q, (r[1] + r[3]) / 2)) }
  W.render(S.view === 'walk' || (S.view === 'open' && blend < 1 && ins === 1) ? floorY(S.n) : null); overlay(); pace(busy);
}
let settle = null, capAt = '', slow = 0, cnt = 0, prevT = 0; const max = /q=max/.test(location.search);
function pace(busy) { const t = performance.now(), d = t - prevT; prevT = t; if (max || !busy || d > 400 || document.hidden) return; cnt++; slow += d > 42 ? 1 : 0; if (cnt >= 45) { if (slow > 30) W.ease(); cnt = slow = 0 } }
function proj(el, x, y, z, dy = 0) { v.set(x, y, z).project(cam); const ok = v.z < 1; el.style.visibility = ok ? '' : 'hidden'; if (ok) el.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight + dy).toFixed(1)}px) translate(-50%,-100%)` }
function overlay() {
  if (hov) { const p = hov.position, w = 6.6; proj($('#flag'), p.x + Math.sign(p.x) * 3, p.y + 1.7, p.z + Math.sign(p.z) * 3.5, -4) }
  for (const b of tags.children) { const r = ROOMS[b.dataset.r].r; proj(b, wx(S.q, (r[0] + r[2]) / 2), floorY(S.n) + 1.5, wz(S.q, (r[1] + r[3]) / 2)) }
  if (S.view === 'walk') { const [x, z] = here(), k = $('#me'); if (k) { const [sx, sz] = QUAD[S.q], u = sx > 0 ? x : 1096 - x, w = sz > 0 ? z : 2069 - z; k.setAttribute('transform', `translate(${u} ${w}) rotate(${-eye.yaw * 180 / Math.PI})`) } const r = roomAt(); if (r && r !== 'hall' && !glide && r !== S.room) { S.room = r; mark() } }
}

// ---------- 2D plan (mirrored to match the flat, text kept readable)
function plan(q, me) {
  const [sx, sz] = QUAD[q], fx = x => sx > 0 ? x : 1096 - x, fz = z => sz > 0 ? z : 2069 - z, rc = (a, b, c, d, k, x = '') => `<rect class="${k}" x="${Math.min(fx(a), fx(c))}" y="${Math.min(fz(b), fz(d))}" width="${c - a}" height="${d - b}" ${x}/>`;
  const walls = [[200, 831, 209, 1238], [209, 831, 612, 836], [209, 1229, 499, 1238], [409, 1085, 414, 1229], [409, 1031, 414, 1036], [490, 1112, 499, 1238], [414, 1112, 445, 1117], [209, 1022, 430, 1031], [481, 1022, 498, 1031], [485, 880, 490, 1022], [490, 908, 683, 917], [490, 917, 498, 1022], [603, 836, 612, 908], [674, 874, 683, 959], [674, 1031, 683, 1238], [683, 874, 820, 883], [876, 874, 896, 883], [888, 883, 896, 1197], [683, 1188, 888, 1197], [553, 1167, 674, 1173], [499, 1232, 674, 1238]];
  const nm = { living: ['Living'], kitchen: ['Kitchen', 'and dining'], master: ['Master', 'bedroom'], child: ["Children's", 'bedroom'], mbath: ['WC'], cbath: ['WC'], utility: ['Utility'] };
  return `<svg class="plan" viewBox="192 ${sz > 0 ? 823 : 823} 712 423" role="img" aria-label="Plan of the flat">${rc(409, 1031, 498, 1117, 'r', 'style="pointer-events:none"')}${Object.entries(ROOMS).map(([k, r]) => rc(...r.r, 'r', `data-r="${k}"`)).join('')}${walls.map(w => rc(...w, 'w')).join('')}${[[268, 1229, 358, 1238], [722, 1188, 848, 1197], [450, 1229, 483, 1238], [588, 1167, 662, 1173], [200, 953, 209, 1019]].map(w => rc(...w, 'o')).join('')}${Object.entries(nm).map(([k, t]) => { const r = ROOMS[k].r, x = fx((r[0] + r[2]) / 2), y = fz((r[1] + r[3]) / 2); return t.map((s, i) => `<text x="${x}" y="${y + 10 + (i - (t.length - 1) / 2) * 31}">${s}</text>`).join('') }).join('')}${me ? '<g id="me"><path class="me" d="M0-26L17 17L0 8L-17 17Z"/></g>' : ''}</svg>`;
}

// ---------- panels
$('#lift').innerHTML = `<button class="lt" data-spot="4">Terrace</button><div class="lf">${[4, 3, 2, 1].map(n => `<div class="lr">${[1, 2, 3, 4].map(q => `<button data-f="${n}${q}" aria-label="Flat ${n}0${q}, ${ORD[n].toLowerCase()} floor, ${WHERE[q].join(', ')}">${n}0${q}</button>`).join('')}</div>`).join('')}<div class="lk"><span>Rear side</span><span>Road side</span></div></div><button class="lg" data-spot="1"><span>Parking</span></button>`;
$('#spots').innerHTML = SPOTS.map((s, i) => `<button data-spot="${i}"><b>${s.n}</b><span>${s.d}</span></button>`).join('');
$('#rooms').innerHTML = Object.entries(ROOMS).map(([k, r]) => `<button data-room="${k}">${r.n}</button>`).join('');
function mark() { document.querySelectorAll('#rooms button').forEach(b => { const on = b.dataset.room === S.room; b.setAttribute('aria-pressed', on); if (on && S.view === 'walk') { const p = b.parentElement; p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }) } }); if (S.n) { $('#where b').textContent = ROOMS[S.room].n; $('#where span').textContent = `Flat ${S.n}0${S.q}, ${ROOMS[S.room].d}` } document.querySelectorAll('#mini .r').forEach(r => r.classList.toggle('on', r.dataset.r === S.room)) }
function panels() {
  document.querySelectorAll('nav button').forEach(b => { const on = b.dataset.go === (S.view === 'arrive' ? 'arrive' : 'home'); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') });
  const inF = S.view === 'open' || S.view === 'walk'; document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', inF && b.dataset.f === `${S.n}${S.q}`));
  document.querySelectorAll('#spots button').forEach((b, i) => { const on = S.view === 'arrive' && i === S.spot; b.setAttribute('aria-pressed', on); if (on) b.parentElement.scrollLeft = b.offsetLeft - 60 });
  $('#hint').textContent = S.view === 'home' ? 'Point at a flat and click to open it' : S.view === 'open' ? 'Drag to turn, scroll to come closer' : S.view === 'walk' ? (small() ? '' : 'Drag to look. Click the floor or use W A S D to walk.') : 'Drag to look around';
  tags.innerHTML = '';
  if (S.view === 'open') {
    const id = `${S.n}0${S.q}`; $('#sheet').innerHTML = `<h2>Flat ${id}</h2><p class="sub">${ORD[S.n]} floor, ${WHERE[S.q][0].toLowerCase()}, ${WHERE[S.q][1]}</p><div class="qs" role="group" aria-label="Flats on this floor">${[1, 2, 3, 4].map(q => `<button data-f="${S.n}${q}" aria-pressed="${q === S.q}">${S.n}0${q}</button>`).join('')}</div>${plan(S.q)}<div class="two"><button class="cta" data-room="living">Walk inside</button></div><dl>${Object.values(ROOMS).map(r => `<div><dt>${r.n}</dt><dd>${r.d}</dd></div>`).join('')}<div><dt>Rooms added up</dt><dd>${total} sq ft</dd></div></dl><p class="note">Sizes are from the floor plan. The total is not the RERA carpet area, so ask for that figure when you book.</p><button class="ghost" data-book>Book a visit to ${id}</button>`; $('#sheet').scrollTop = 0;
    setTimeout(() => { if (S.view !== 'open') return; tags.innerHTML = ['living', 'kitchen', 'master', 'child'].map(k => `<button data-room="${k}">${ROOMS[k].n}</button>`).join(''); [...tags.children].forEach(b => b.dataset.r = b.dataset.room); wake() }, calm ? 0 : 1500);
  }
  if (S.view === 'walk') $('#mini').innerHTML = plan(S.q, 1); mark(); wake();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-f],[data-room],[data-spot],[data-go],[data-r],[data-book]'); if (!b) return; const d = b.dataset;
  if (d.f) go('open', { n: +d.f[0], q: +d.f[1] }); else if (d.room) toRoom(d.room); else if (d.r) toRoom(d.r); else if (d.spot) go('arrive', { spot: +d.spot }); else if ('book' in d) book(); else if (d.go === 'home') go('home', { reset: 1 }); else if (d.go === 'arrive') go('arrive', { spot: 0 }); else if (d.go === 'location') location_(); else if (d.go === 'details') details();
});
$('#lift').addEventListener('pointerover', e => { const f = e.target.closest('[data-f]')?.dataset.f; if (S.view === 'home' && e.pointerType === 'mouse') setHov(f ? W.picks.find(p => p.userData.n === +f[0] && p.userData.q === +f[1]) : null) }); $('#lift').addEventListener('pointerleave', () => S.view === 'home' && setHov(null)); cv.addEventListener('pointerleave', () => setHov(null));
$('#logo').onclick = () => go('home', { reset: 1 }); $('#exit').onclick = () => go('open'); $('#book').onclick = () => book(); $('#liftbtn').onclick = () => $('#lift').classList.toggle('show');
const hr = $('#hr'), clock = h => { const m = Math.round(h * 12) * 5, H = m / 60 | 0; return `${(H + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}` };
const time = f => { $('#hourt').textContent = clock(+hr.value); W.setTime(+hr.value, f); wake() }; hr.oninput = () => time(); hr.onchange = () => time(true);

// ---------- location, specifications, booking
const dlg = $('#dlg'), open = (h, sm) => { $('#dlgc').innerHTML = h; dlg.classList.toggle('sm', !!sm); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0 };
$('.x').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close() }; dlg.onclose = hash;
const TIMES = [['Temple', [['Kalika Mata Mandir', '4 min walk'], ['Gajanan Maharaj Mandir', '4 min drive']]], ['School', [['Proposed AMC School', '2 min walk'], ['Jain International School', '7 min drive']]], ['Hospital', [['Anandi Multispeciality Hospital', '3 min drive'], ['Hedgewar Hospital', '5 min walk']]], ['Garden and playground', [['15,000 sq ft garden', 'In front'], ['Kargil Maidan', '2 min walk']]], ['Shopping, food and movies', [['Reliance Mall', '3 min drive']]], ['Getting around', [['Railway station', '7 min drive'], ['Cidco Bus Stand', '10 min drive'], ['Central Bus Stand', '14 min drive'], ['Aurangabad International Airport', '15 min drive']]], ['Work', [['Shendra MIDC', '28 min drive'], ['Waluj MIDC', '35 min drive']]]];
const LEGAL = `<div class="legal"><img src="assets/panchshil.webp" alt="Panchshil Builders" width="62" height="63"><p>A project by Panchshil Builders. Associate partners: Satish S. Ostwal and Sachin C. Joshi. MahaRERA registration P51500055087, listed at <a href="https://maharera.maharashtra.gov.in" target="_blank" rel="noopener">maharera.maharashtra.gov.in</a>. Some 3D models and photo textures: Darmstadt Graphics Group and Khronos glTF samples (CC BY 4.0), ambientCG (CC0) and EZ-Tree (MIT). This 3D visit is an artist's impression of the proposed building. Furniture, surroundings and light are illustrative, and the developers may change or cancel amenities.</p></div>`;
function location_() {
  const pin = (x, y, t, a = 'start', c = '#36a781') => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/><circle cx="${x}" cy="${y}" r="5" fill="#fff"/><text x="${x + (a === 'end' ? -24 : 24)}" y="${y + 9}" text-anchor="${a}">${t}</text>`;
  open(`<h2 id="dlgt">Near Kargil Maidan, Garkheda</h2><p class="sub">Plot 17-18, Rainbow Housing Society, beside Adinath Sankul Apartment, Garkheda, Chh. Sambhajinagar 431009</p><div class="loc"><div><div class="mw"><svg class="map" viewBox="190 130 1400 1060" role="img" aria-label="Map from Sutgirni Chowk to the site"><path d="M1244 550L1400 600L1354 740L1290 720L1165 635Z" fill="#cfe6dc" transform="translate(-5 5)"/><path d="M1300 498L1400 532V552L1352 618L1278 568Z" fill="#f7dcd9"/><path d="M1468 566L1508 590L1464 640L1440 624Z" fill="#cfe6dc"/>
  <g class="rd"><path stroke-width="13" d="M500 640V966L726 938V838L953 748L998 914M802 660Q804 720 838 790Q860 860 863 935L877 1102L933 1153L1130 1094M863 935L1070 902M1005 690V627H1110V463H1275M1110 548H1250"/><path stroke-width="24" d="M1444 210L1248 528V550L1494 752M1418 676L1458 572"/><path stroke-width="36" d="M197 662Q520 628 640 630Q880 640 1040 700Q1250 770 1382 906M792 146L507 632M1026 700L1160 1165L1238 1142L1497 752" /></g>
  <path d="M507 632Q880 620 1040 700Q1250 770 1382 906L1494 752L1420 680L1442 624" fill="none" stroke="#e76b6b" stroke-width="7" stroke-dasharray="4 15" stroke-linecap="round"/><path d="M1437 556L1458 566L1440 607L1417 596Z" fill="#e76b6b"/>
  <circle cx="507" cy="632" r="20" fill="#1d6578"/><text x="480" y="590" text-anchor="end">Sutgirni Chowk</text>${pin(658, 300, 'Elitecare Hospital', 'end')}${pin(783, 582, 'Anandi Hospital', 'end')}${pin(871, 596, 'Vedant Bal Rugnalay')}${pin(970, 818, 'Janki Hotel', 'end')}${pin(962, 1000, 'Bhakti Children Hospital')}${pin(893, 1070, 'Penalty Box turf')}${pin(1167, 520, 'Kalika Mata Mandir', 'end', '#f0ad62')}<text x="1282" y="650" text-anchor="middle">Kargil</text><text x="1282" y="680" text-anchor="middle">Maidan</text><text x="1318" y="482" text-anchor="middle" class="s">AMC School</text><text x="1580" y="545" text-anchor="end" style="fill:#c94f4f">Jogeshwari</text><text x="640" y="700" class="s">Shivaji Nagar Road</text></svg></div><p class="note">Schematic from the project brochure, not to scale. <a href="https://www.google.com/maps/search/?api=1&query=Kargil+Maidan+Garkheda+Chhatrapati+Sambhajinagar" target="_blank" rel="noopener">Open Kargil Maidan in Google Maps</a></p></div><div class="tm">${TIMES.map(([h, l]) => `<h4>${h}</h4>${l.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}`).join('')}</div></div>${LEGAL}`); hash('location'); $('.mw').scrollLeft = 9999;
}
const SPEC = [['Structure', ['Earthquake resistant RCC framed structure', 'External walls 6 inch, internal walls 4 inch']], ['Plaster and finishes', ['Internal single coat plaster with POP wall punning in all rooms', 'External double coat plaster']], ['Flooring', ["2' × 4' vitrified tiles in hall, dining, kitchen, passage and bedrooms", 'Antiskid matt tiles in toilets, 300 × 600 mm wall tiles', "Staircase passage in 2' × 4' vitrified tiles, steps in granite and vitrified tiles"]], ['Kitchen', ['Granite platform with stainless steel sink', 'Wall tiles up to ceiling level', 'Provision for exhaust fan and water purifier', 'Dry balcony with washing machine provision']], ['Toilets and plumbing', ['Essco by Jaquar fittings or equivalent', 'Finolex or equivalent pipes', 'Concealed plumbing with hot and cold mixer in each toilet']], ['Doors', ['Decorative main door with teakwood panel and ply frame', 'Bedrooms: granite frame, flush door laminated both sides', 'Toilets: granite frame, fibre door laminated both sides']], ['Windows', ['Powder coated aluminium sliding windows with mosquito net', 'Safety grills, granite sill on all 4 sides']], ['Electrical', ['Concealed wiring, modular switches (Anchor or equivalent)', 'AC points in living room and bedrooms']], ['Paint', ['Internal lustre paint', 'External premium Apex paint']], ['Parking', ['Allotted car parking', 'Paving blocks, parking tiles or tremix']], ['Terrace and gate', ['Brick bat coba waterproofing', 'Decorative entrance gate, 8 ft compound wall']]];
function details() { open(`<h2 id="dlgt">What each flat comes with</h2><div class="am">${['KONE automatic lift', 'Terrace sit-out', 'CCTV surveillance', 'Ventilation in every flat', 'Rainwater harvesting', 'Living room false ceiling'].map(a => `<span>${a}</span>`).join('')}</div><div class="spec">${SPEC.map(([h, l]) => `<section><h3>${h}</h3>${l.map(p => `<p>${p}</p>`).join('')}</section>`).join('')}</div><p class="note">Finance facility from all nationalised banks. AMC town planning approved.</p>${LEGAL}`); hash('details') }
let form = {}; const CALL = [['Sachin C Joshi', '9595994249'], ['Vaibhav Thorat', '9764777366']], callH = `<p class="call">Or call ${CALL.map(([n, p]) => `${n} on <a href="tel:+91${p}">${p}</a>`).join(', or ')}.</p>`;
function book() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, cur = S.n && S.q && S.view !== 'home' ? `${S.n}0${S.q}` : form.flat || '';
  open(`<h2 id="dlgt">Come and see it</h2><p class="sub">Fill this in and we write the WhatsApp message for you.</p><form id="bf" novalidate><label class="w" for="f-name">Your name<input id="f-name" autocomplete="name"></label><label for="f-tel">Mobile number<input id="f-tel" type="tel" inputmode="tel" autocomplete="tel"></label><label for="f-date">Preferred date<input id="f-date" type="date" min="${iso}"></label><label class="w" for="f-flat">Flat<select id="f-flat"><option value="">Any flat</option>${[1, 2, 3, 4].flatMap(n => [1, 2, 3, 4].map(q => `<option value="${n}0${q}">Flat ${n}0${q}, ${ORD[n].toLowerCase()} floor</option>`)).join('')}</select></label><fieldset class="w"><legend>Time of day</legend><div class="seg">${['Morning', 'Afternoon', 'Evening'].map(t => `<label for="t-${t}"><input type="radio" name="t" id="t-${t}" value="${t}"><span>${t}</span></label>`).join('')}</div></fieldset><p class="err w" role="alert" hidden></p><button class="cta w">Write my message</button></form>${callH}`, 1);
  const f = $('#bf'); $('#f-name').value = form.name || ''; $('#f-tel').value = form.tel || ''; $('#f-date').value = form.date || ''; $('#f-flat').value = cur; $(`#t-${form.t || 'Morning'}`).checked = true;
  const read = () => form = { name: $('#f-name').value.trim(), tel: $('#f-tel').value.trim(), date: $('#f-date').value, flat: $('#f-flat').value, t: f.t.value }; f.oninput = () => { read(); self.claude?.hot?.snapshot?.(() => ({ form })) };
  f.onsubmit = e => { e.preventDefault(); read(); const dg = form.tel.replace(/\D/g, ''), er = !form.name ? ['Enter your name.', '#f-name'] : dg.length < 10 ? ['Enter a 10-digit mobile number.', '#f-tel'] : !form.date ? ['Choose a date for the visit.', '#f-date'] : form.date < iso ? ['Choose today or a later date.', '#f-date'] : null, p = f.querySelector('.err'); p.hidden = !er; if (er) { p.textContent = er[0]; $(er[1]).focus(); return } sent() };
}
function sent() {
  const [y, m, d] = form.date.split('-').map(Number), day = new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const msg = `Hello, I would like to visit Jogeshwari Apartment, Garkheda.\nFlat: ${form.flat || 'any available'}\nWhen: ${day}, ${form.t.toLowerCase()}\nName: ${form.name}\nMobile: ${form.tel}`;
  open(`<h2 id="dlgt">Your message is ready</h2><p class="sub">Nothing is sent until you press send in WhatsApp.</p><p class="msg"></p><div class="acts">${CALL.map(([n, p]) => `<a target="_blank" rel="noopener" href="https://wa.me/91${p}?text=${encodeURIComponent(msg)}">WhatsApp ${n}</a>`).join('')}<button class="ghost" id="cp">Copy the message</button><button id="ed">Change the details</button></div>${callH}`, 1);
  $('.msg').textContent = msg; $('#ed').onclick = book; $('#cp').onclick = async e => { try { await navigator.clipboard.writeText(msg); e.target.textContent = 'Copied' } catch { const r = document.createRange(); r.selectNodeContents($('.msg')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); e.target.textContent = 'Selected, press copy' } };
}

// ---------- shareable links: #flat-304, #inside-304, #terrace, #location, #details
let quiet = 0; function hash(h) { h = typeof h === 'string' ? h : dlg.open ? null : S.view === 'open' ? `flat-${S.n}0${S.q}` : S.view === 'walk' ? `inside-${S.n}0${S.q}` : S.view === 'arrive' ? `site-${S.spot}` : 'building'; if (h && location.hash.slice(1) !== h && !(h === 'building' && !location.hash)) { quiet = 1; try { history.replaceState(null, '', '#' + h) } catch { } quiet = 0 } }
function fromHash() { const h = location.hash.slice(1), m = /^(flat|inside)-([1-4])0([1-4])$/.exec(h), s = /^site-([0-4])$/.exec(h); if (m) go(m[1] === 'flat' ? 'open' : 'walk', { n: +m[2], q: +m[3], room: 'living', jump: 1 }); else if (s) go('arrive', { spot: +s[1] }); else { if (S.view !== 'home') go('home'); if (h === 'location') location_(); if (h === 'details') details() } }
addEventListener('hashchange', () => quiet || fromHash());
function size() { W.resize(innerWidth, innerHeight); if (S.view === 'home') orb.r = homeR(); wake(4) } addEventListener('resize', size);

time(true); size(); orb.r = homeR() * 1.25; orb.th = .75; pose(); cam.position.copy(P); cam.quaternion.copy(Q); cam.fov = 38; panels(); W.lift(0, 0);
W.warm(); step(4); W.dome.position.copy(cam.position); if (location.hash.length > 1) fromHash(); else { go('home', { reset: 1 }); fly(2.4) }
if (max) window.__J = { S, W, orb, eye, go, toRoom, wake, hr, time, blocked, R };
last = performance.now(); requestAnimationFrame(frame); setTimeout(() => $('#load').classList.add('done'), 350);
self.claude?.hot?.ready?.(d => { if (d?.form) form = d.form });
