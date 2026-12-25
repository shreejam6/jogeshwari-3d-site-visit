// Flat geometry traced from the brochure floor plan. No rendering code here: the page and the
// light-baking tool both read this file, so the baked light always matches the model.
// Plan pixels: 18 px = 1 foot. Building centre is (968.5, 831). Plan right = north, plan down = east (road).
export const M = 0.3048 / 18;
export const X = p => (p - 968.5) * M, Z = p => (p - 831) * M;
export const H = 2.85, FLOOR = 3.05, STILT = 2.9;

// ---- primitive helpers. b = box, c = upright cylinder
function kit(out) {
  let g = 'shell';
  const B = (x0, z0, x1, z1, y0, y1, m, o = {}) => out.push({ t: 'b', a: [X(x0), y0, Z(z0)], b: [X(x1), y1, Z(z1)], m, g, ...o });
  const C = (x, z, r, y0, y1, m, o = {}) => out.push({ t: 'c', a: [X(x) - r, y0, Z(z) - r], b: [X(x) + r, y1, Z(z) + r], m, g, ...o });
  // wall with openings [from, to, sill, head] along its long side
  const W = (x0, z0, x1, z1, ops = [], m = 'wall') => {
    const h = x1 - x0 > z1 - z0, put = (a, b, y0, y1) => b - a > .2 && y1 - y0 > .01 && (h ? B(a, z0, b, z1, y0, y1, m, { wall: 1 }) : B(x0, a, x1, b, y0, y1, m, { wall: 1 }));
    let at = h ? x0 : z0;
    for (const [a, b, s, t] of ops) { put(at, a, 0, H); put(a, b, 0, s); put(a, b, t, H); at = b }
    put(at, h ? x1 : z1, 0, H);
  };
  return { B, C, W, set: v => g = v };
}

export const LAMPS = [ // plan x, plan y, height, power
  [735, 960, 2.55, 1], [840, 960, 2.55, 1], [735, 1110, 2.55, 1], [840, 1110, 2.55, 1],
  [600, 985, 2.7, 1.2], [600, 1090, 2.7, 1.2], [450, 1070, 2.7, .7],
  [330, 990, 2.7, 1.5], [330, 900, 2.7, 1], [258, 850, .85, .35], [402, 850, .85, .35],
  [308, 1120, 2.7, 1.9], [545, 872, 2.65, .8], [452, 1170, 2.65, .8], [586, 1204, 2.6, .7]];

export function buildFlat() {
  const out = [], { B, C, W, set } = kit(out);
  // ---- walls
  W(200, 831, 209, 950); W(200, 1022, 209, 1238);
  W(236, 950, 244, 1022, [[953, 1019, .12, 2.25]]); W(209, 942, 244, 950);
  W(209, 831, 612, 836);
  W(209, 1229, 499, 1238, [[268, 358, .85, 2.15], [450, 483, 1.45, 2.15]]);
  W(409, 1031, 414, 1229, [[1036, 1085, 0, 2.1]]);
  W(490, 1112, 499, 1229); W(414, 1112, 490, 1117, [[445, 486, 0, 2.1]]);
  W(209, 1022, 498, 1031, [[430, 481, 0, 2.1]]);
  W(485, 836, 490, 1022, [[840, 880, 0, 2.1]]);
  W(490, 917, 498, 1022); W(490, 908, 683, 917);
  W(603, 836, 612, 908, [[850, 895, 1.45, 2.15]]);
  W(674, 917, 683, 1197, [[959, 1031, 0, 2.4]]); W(674, 874, 683, 908);
  W(683, 874, 896, 883, [[820, 876, 0, 2.1]]);
  W(888, 883, 896, 1197); W(683, 1188, 888, 1197, [[722, 848, .7, 2.2]]);
  W(499, 1167, 674, 1173, [[501, 553, 0, 2.1], [588, 662, 1.1, 2.1]]);
  W(674, 1197, 683, 1238); W(802, 831, 811, 874);
  // ---- slabs and floor finishes
  B(200, 831, 612, 1238, -.2, -.02, 'slab'); B(612, 908, 683, 1238, -.2, -.02, 'slab'); B(683, 874, 896, 1197, -.2, -.02, 'slab');
  B(683, 879, 890, 1190, -.02, 0, 'tile'); B(498, 917, 683, 1167, -.02, 0, 'tile'); B(409, 1027, 498, 1115, -.02, 0, 'tile');
  B(209, 1027, 409, 1229, -.02, 0, 'tile'); B(238, 836, 487, 1027, -.02, 0, 'tile'); B(209, 836, 238, 945, -.02, 0, 'tile');
  B(487, 836, 603, 908, -.02, 0, 'bathfloor'); B(414, 1115, 490, 1229, -.02, 0, 'bathfloor');
  B(499, 1167, 674, 1238, -.02, 0, 'deck'); B(200, 950, 238, 1022, -.02, 0, 'deck');
  // ---- toilet dado (marble tile, just proud of the walls)
  const d = .6;
  B(490, 907.4, 603, 908, 0, 2.4, 'marble'); B(490, 836, 603, 836.6, 0, 2.4, 'marble'); B(602.4, 836, 603, 908, 0, 1.45, 'marble');
  B(414, 1117, 414 + d, 1229, 0, 2.4, 'marble'); B(490 - d, 1117, 490, 1229, 0, 2.4, 'marble'); B(414, 1229 - d, 490, 1229, 0, 1.45, 'marble');
  B(556, 1166.4, 674, 1167, .9, 1.1, 'marble'); B(673.4, 1033, 674, 1167, .9, 2.0, 'marble'); // kitchen splash
  // ---- windows: dark aluminium frame, glass, projecting grey hood
  const winX = (a, b, s, t, z0, z1, hood) => {
    const zc = (z0 + z1) / 2, f = 2.6;
    B(a, zc - 1.5, b, zc + 1.5, s, s + .05, 'alu'); B(a, zc - 1.5, b, zc + 1.5, t - .05, t, 'alu');
    for (const x of [a, (a + b) / 2 - f / 2, b - f]) B(x, zc - 1.5, x + f, zc + 1.5, s + .05, t - .05, 'alu');
    B(a, zc - .3, b, zc + .3, s, t, 'glass');
    if (hood) { const o = 9, p = 17; B(a - o, z1, b + o, z1 + p, t, t + .15, 'hood'); B(a - o, z1, b + o, z1 + p, s - .15, s, 'hood'); B(a - o, z1, a, z1 + p, s, t, 'hood'); B(b, z1, b + o, z1 + p, s, t, 'hood') }
  };
  winX(268, 358, .85, 2.15, 1229, 1238, 1); winX(722, 848, .7, 2.2, 1188, 1197, 1);
  winX(450, 483, 1.45, 2.15, 1229, 1238); winX(588, 662, 1.1, 2.1, 1167, 1173);
  B(607, 850, 608, 895, 1.45, 2.15, 'glass');
  B(238.5, 953, 241.5, 1019, .12, .17, 'alu'); B(238.5, 953, 241.5, 1019, 2.2, 2.25, 'alu');
  for (const z of [953, 984.7, 1016.4]) B(238.5, z, 241.5, z + 2.6, .17, 2.2, 'alu');
  B(239.7, 953, 240.3, 1019, .12, 2.25, 'glass');
  // ---- facade: brick side frame, fins, railings
  B(197, 831, 200, 950, -.2, H, 'brick'); B(197, 1022, 200, 1241, -.2, H, 'brick'); B(200, 1238, 246, 1241, -.2, H, 'brick');
  for (let i = 0; i < 7; i++) B(442 + i * 8, 1241, 444.6 + i * 8, 1251, -.2, H, 'fin');
  for (let i = 0; i < 6; i++) B(588 + i * 8, 1239, 590.6 + i * 8, 1247, -.2, H, 'fin');
  const rail = (x0, z0, x1, z1) => {
    const h = x1 - x0 > z1 - z0, L = h ? x1 - x0 : z1 - z0, n = Math.round(L / 6);
    B(x0, z0, x1, z1, 1.0, 1.05, 'metal'); B(x0, z0, x1, z1, .08, .11, 'metal');
    for (let i = 0; i <= n; i++) { const p = i / n * (L - 1.1); h ? B(x0 + p, z0 + .8, x0 + p + 1.1, z1 - .8, .11, 1.0, 'metal', { thin: 1 }) : B(x0 + .8, z0 + p, x1 - .8, z0 + p + 1.1, .11, 1.0, 'metal', { thin: 1 }) }
  };
  rail(499, 1233, 674, 1236); rail(202, 950, 205, 1022);
  // ---- doors, open as drawn on the plan (nc = no collision)
  const nc = { nc: 1 };
  B(820, 877, 876, 880, 0, 2.1, 'door');
  B(361, 1034, 409, 1036.4, 0.01, 2.08, 'door', nc); B(481.4, 976, 483.6, 1022, 0.01, 2.08, 'door', nc);
  B(486.6, 1118, 488.8, 1157, 0.01, 2.08, 'door', nc); B(491, 837, 530, 839.2, 0.01, 2.08, 'door', nc);
  B(501, 1173, 503.2, 1222, 0.01, 2.08, 'door', nc);
  // ---- curtains
  const cur = { wave: 1, nc: 1 };
  B(706, 1180, 734, 1185, .05, 2.45, 'curtain', cur); B(836, 1180, 864, 1185, .05, 2.45, 'curtain', cur);
  B(252, 1221, 278, 1226, .05, 2.45, 'curtain2', cur); B(347, 1221, 366, 1226, .85, 2.45, 'curtain2', cur);
  B(246, 1005, 251, 1020, .05, 2.45, 'curtain2', cur);

  // ==== ceiling group
  set('ceil');
  const cy = H - .02;
  B(209, 836, 612, 1229, cy, H, 'ceil'); B(612, 908, 683, 1167, cy, H, 'ceil'); B(683, 883, 888, 1188, cy, H, 'ceil');
  B(499, 1167, 683, 1238, cy, H, 'deck'); B(499, 1229, 612, 1238, cy - .001, H, 'deck'); B(200, 950, 236, 1022, cy - .001, H, 'deck');
  // living room false ceiling with a lit cove
  const f0 = 2.62, w = 34;
  B(683, 883, 888, 883 + w, f0, f0 + .1, 'ceil'); B(683, 1188 - w, 888, 1188, f0, f0 + .1, 'ceil');
  B(683, 883 + w, 683 + w, 1188 - w, f0, f0 + .1, 'ceil'); B(888 - w, 883 + w, 888, 1188 - w, f0, f0 + .1, 'ceil');
  B(683 + w - 5, 883 + w - 5, 888 - w + 5, 883 + w - 3, f0 + .1, f0 + .13, 'glow'); B(683 + w - 5, 1188 - w + 3, 888 - w + 5, 1188 - w + 5, f0 + .1, f0 + .13, 'glow');
  for (const x of [700, 786, 871]) for (const z of [900, 1171]) C(x, z, .045, f0 - .006, f0, 'glow');
  for (const [x, z] of LAMPS.slice(4).filter(l => l[2] > 2)) C(x, z, .1, cy - .035, cy, 'glow');

  // ==== furniture
  set('furn');
  const r = v => ({ r: v });
  // living: L sofa, coffee table, rug, TV unit
  B(716, 960, 820, 1118, .002, .014, 'rug', { map: [716, 960, 820, 1118] });
  B(700, 1132, 884, 1180, .08, .42, 'sofa', r(.05)); B(838, 1040, 884, 1132, .08, .42, 'sofa', r(.05));
  B(700, 1166, 884, 1181, .1, .82, 'sofa', r(.06)); B(870, 1040, 885, 1172, .1, .82, 'sofa', r(.06));
  B(692, 1132, 702, 1181, .08, .62, 'sofa', r(.05)); B(838, 1031, 885, 1041, .08, .62, 'sofa', r(.05));
  for (const x of [703, 748, 793]) { B(x, 1133, x + 44, 1167, .4, .55, 'sofa2', r(.06)); B(x + 2, 1155, x + 42, 1168, .52, .9, 'sofa2', r(.09)) }
  for (const z of [1042, 1087]) { B(839, z, 871, z + 44, .4, .55, 'sofa2', r(.06)); B(859, z + 2, 872, z + 42, .52, .9, 'sofa2', r(.09)) }
  B(839, 1133, 871, 1167, .4, .55, 'sofa2', r(.06));
  B(706, 1146, 727, 1156, .54, .84, 'cushA', r(.07)); B(812, 1146, 833, 1156, .54, .84, 'cushB', r(.07)); B(850, 1046, 860, 1067, .54, .84, 'cushB', r(.07));
  C(768, 1040, .46, .36, .4, 'terra'); C(768, 1040, .09, .03, .36, 'metal'); C(768, 1040, .26, .014, .035, 'metal');
  C(762, 1030, .05, .4, .56, 'cushC'); B(772, 1042, 786, 1053, .4, .425, 'cushB', r(.005));
  B(688, 883, 818, 885.5, .3, 2.3, 'panel'); B(700, 883, 806, 903, .28, .56, 'oak', r(.012)); B(724, 885.5, 790, 888.5, .85, 1.42, 'black', r(.01));
  B(704, 889, 714, 898, .56, .72, 'cushC', r(.02)); B(792, 888, 802, 898, .56, .78, 'terra', r(.03));
  B(684, 1080, 685.5, 1140, 1.2, 1.95, 'art', { map: [0, 1080, 1, 1140] });
  // kitchen and dining
  B(638, 1033, 673, 1167, .1, .84, 'cab', { r: .004 }); B(556, 1134, 638, 1166, .1, .84, 'cab', { r: .004 });
  B(642, 1035, 673, 1165, 0, .1, 'black'); B(558, 1138, 642, 1165, 0, .1, 'black');
  B(635, 1032, 673.4, 1166.4, .84, .89, 'granite', r(.008)); B(554, 1131, 635, 1166.4, .84, .89, 'granite', r(.008));
  B(642, 1052, 666, 1092, .885, .895, 'steel', r(.003)); B(645, 1055, 663, 1089, .8951, .897, 'sinkin'); C(668, 1072, .012, .89, 1.16, 'steel'); B(656, 1071.4, 668, 1072.6, 1.15, 1.17, 'steel');
  B(562, 1138, 602, 1160, .89, .905, 'black', r(.005)); for (const [x, z] of [[571, 1149], [593, 1149], [582, 1144]]) C(x, z, .055, .905, .925, 'metal');
  B(655, 1040, 673, 1160, 1.75, 2.4, 'cab', { r: .004 });
  B(638, 919, 672, 955, .02, 1.75, 'steel', r(.03)); B(636.8, 951, 638, 953, .5, 1.5, 'metal');
  B(502, 962, 578, 1008, .71, .75, 'oak', r(.012)); for (const x of [505, 571]) for (const z of [965, 1001]) B(x, z, x + 4, z + 4, 0, .71, 'oak');
  for (const x of [510, 545]) for (const s of [0, 1]) {
    const z = s ? 1006 : 938;
    B(x, z, x + 25, z + 25, .43, .48, 'seat', { r: .02, nc: 1 }); for (const q of [0, 21]) for (const k of [0, 21]) B(x + 1 + q, z + 1 + k, x + 3 + q, z + 3 + k, 0, .43, 'oak', nc);
    B(x, s ? z + 22 : z, x + 25, s ? z + 25 : z + 3, .55, .82, 'seat', { r: .02, nc: 1 }); for (const q of [1, 21]) B(x + q, s ? z + 22.5 : z + .5, x + q + 2, s ? z + 24.5 : z + 2.5, .45, .7, 'oak', nc);
  }
  C(540, 985, .11, .75, .8, 'cushC'); for (const x of [522, 557]) for (const z of [971, 999]) C(x, z, .1, .75, .762, 'white');
  C(427, 1102, .035, 0, .8, 'white'); C(427, 1102, .2, .78, .87, 'white'); C(427, 1102, .15, .871, .873, 'sinkin'); B(414.2, 1088, 415, 1112, 1.15, 1.75, 'mirror');
  // master bedroom
  const bed = (x0, x1, z0, z1, flip) => { // headboard at z0 side unless flip
    const at = (a, b) => flip ? [z1 - (b - z0), z1 - (a - z0)] : [a, b], bx = (a, c, b, d, ...k) => { const [p, q] = at(c, d); B(a, p, b, q, ...k) };
    bx(x0 - 3, z0, x1 + 3, z0 + 5, .1, 1.05, 'bedblue', r(.03)); bx(x0, z0 + 4, x1, z1, .08, .32, 'bedblue', r(.03));
    bx(x0 + 1, z0 + 5, x1 - 1, z1 - 1, .3, .52, 'white', r(.06)); bx(x0 - 1, z0 + 42, x1 + 1, z1 + .5, .27, .56, 'duvet', r(.05));
    bx(x0 - 1.6, z1 - 42, x1 + 1.6, z1 - 18, .26, .572, 'throw', { r: .05 });
    const m = (x0 + x1) / 2; for (const x of [x0 + 5, m + 3]) { bx(x, z0 + 7, x + (x1 - x0) / 2 - 8, z0 + 17, .5, .86, 'cushD', r(.08)); bx(x + 3, z0 + 16, x + (x1 - x0) / 2 - 11, z0 + 27, .5, .76, 'white', r(.08)) }
  };
  bed(282, 378, 836, 958);
  for (const [x, X1] of [[246, 274], [388, 418]]) { B(x, 837, X1, 860, .22, .45, 'oak', r(.012)); C((x + X1) / 2, 849, .055, .45, .48, 'metal'); C((x + X1) / 2, 849, .012, .48, .68, 'metal'); C((x + X1) / 2, 849, .1, .68, .88, 'glow') }
  const ward = (x0, z0, x1, z1, side) => {
    B(x0, z0, x1, z1, .06, 2.35, 'walnut', r(.006)); B(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 0, .06, 'black');
    const n = 3; for (let i = 1; i < n; i++) side ? B(x1, z0 + (z1 - z0) * i / n - .3, x1 + .3, z0 + (z1 - z0) * i / n + .3, .08, 2.33, 'black') : B(x0 + (x1 - x0) * i / n - .3, z1, x0 + (x1 - x0) * i / n + .3, z1 + .3, .08, 2.33, 'black');
    for (let i = 0; i < n; i++) { const p = i + .86; side ? B(x1, z0 + (z1 - z0) * p / n, x1 + 1.4, z0 + (z1 - z0) * p / n + .9, .9, 1.4, 'steel') : B(x0 + (x1 - x0) * p / n, z1, x0 + (x1 - x0) * p / n + .9, z1 + 1.4, .9, 1.4, 'steel') }
  };
  ward(209, 837, 243, 941, 1); B(256, 910, 420, 995, .001, .012, 'matt', r(.004));
  B(290, 1020.5, 372, 1022, 1.0, 1.55, 'black', r(.01));
  // children's bedroom
  bed(272, 346, 1107, 1226, 1); ward(211, 1032, 315, 1066, 0);
  B(364, 1202, 408, 1228, .7, .735, 'oak', r(.008)); B(366, 1204, 369, 1226, 0, .7, 'oak'); B(404, 1204, 407, 1226, 0, .7, 'oak'); B(377, 1212, 397, 1213.4, .735, .95, 'black', r(.004)); B(377, 1204, 397, 1212, .735, .745, 'steel');
  C(386, 1186, .2, .44, .52, 'sofa2', nc); C(386, 1186, .025, .06, .44, 'metal', nc); C(386, 1186, .2, .02, .06, 'metal', nc); B(375, 1174, 397, 1178, .55, .95, 'sofa2', { r: .03, nc: 1 });
  B(228, 1185, 262, 1226, .22, .45, 'oak', r(.012));
  // attached toilet: western WC, basin, shower
  B(572, 862, 602, 882, .4, .44, 'white', r(.015)); B(576, 864, 597, 880, .02, .4, 'white', r(.06)); B(592, 860, 602.4, 884, .44, .82, 'white', r(.03));
  C(503, 895, .16, .78, .86, 'white'); C(503, 895, .035, 0, .78, 'white'); C(503, 895, .12, .861, .863, 'sinkin'); B(493, 906.4, 515, 907.4, 1.2, 1.75, 'mirror');
  C(560, 838, .012, 1.0, 2.05, 'steel', nc); C(560, 844, .1, 2.03, 2.05, 'steel', nc);
  // common toilet: Indian pan as drawn
  B(429, 1186, 451, 1216, .0, .05, 'white', r(.02)); B(434, 1190, 446, 1211, .0501, .052, 'sinkin'); C(416, 1160, .012, 1.0, 2.05, 'steel', nc); C(422, 1160, .1, 2.03, 2.05, 'steel', nc);
  C(480, 1210, .13, .001, .26, 'cushA', nc);
  // utility: washing machine
  B(636, 1178, 671, 1214, .02, .86, 'white', r(.02)); B(634.8, 1186, 636, 1206, .3, .62, 'black', r(.005)); B(506, 1226, 520, 1232, 0, .02, 'steel');
  return out;
}

export const ROOMS = {
  living: { n: 'Living room', d: `17'0" × 11'4"`, a: 17 * (11 + 4 / 12), r: [684, 883, 888, 1188], eye: [708, 920], look: [842, 1160] },
  kitchen: { n: 'Kitchen and dining', d: `14'0" × 9'9"`, a: 14 * 9.75, r: [498, 917, 674, 1170], eye: [600, 930], look: [598, 1160] },
  master: { n: 'Master bedroom', d: `10'4" × 13'4"`, a: (10 + 4 / 12) * (13 + 4 / 12), r: [209, 836, 485, 1022], eye: [464, 1004], look: [290, 900] },
  child: { n: "Children's bedroom", d: `11'0" × 11'1"`, a: 11 * (11 + 1 / 12), r: [209, 1031, 409, 1229], eye: [392, 1066], look: [286, 1190] },
  mbath: { n: 'Attached toilet', d: `4'0" × 6'0"`, a: 24, r: [490, 836, 603, 908], eye: [506, 868], look: [590, 874] },
  cbath: { n: 'Common toilet', d: `4'0" × 6'6"`, a: 26, r: [414, 1117, 490, 1229], eye: [464, 1134], look: [442, 1215] },
  utility: { n: 'Utility balcony', d: `3'0" × 9'9"`, a: 29.25, r: [499, 1173, 674, 1238], eye: [528, 1200], look: [650, 1290] },
};
// walking graph: room centre points joined by doorways
export const WAY = {
  living: [[720, 950]], kitchen: [[606, 1040]], hall: [[455, 1072]], master: [[450, 996]], child: [[388, 1062]], mbath: [[512, 872]], cbath: [[464, 1136]], utility: [[540, 1200]]
};
export const LINKS = [['living', 'kitchen', [[720, 995], [660, 995], [620, 1030]]], ['kitchen', 'hall', [[560, 1060], [500, 1072]]], ['hall', 'master', [[455, 1040], [455, 1010]]], ['hall', 'child', [[425, 1062], [395, 1062]]], ['hall', 'cbath', [[464, 1100], [464, 1125]]], ['master', 'mbath', [[470, 990], [470, 862], [498, 862]]], ['kitchen', 'utility', [[540, 1090], [528, 1140], [528, 1190]]]];

// ---- common parts, ground and terrace
export function buildSite() {
  const out = [], { B, C, W, set } = kit(out), top = STILT + .2;
  const m = v => v / M, bx = (x0, z0, x1, z1, y0, y1, mt, o) => out.push({ t: 'b', a: [x0, y0, z0], b: [x1, y1, z1], m: mt, g, ...o }); let g = 'ground';
  const S = v => { g = v; set(v) };
  S('ground');
  bx(-70, 11.9, 70, 21.05, -.35, -.12, 'road', { lo: 1 }); bx(-70, 10.75, 70, 11.9, -.35, -.02, 'pave', { lo: 1 }); bx(-70, 21.05, 70, 22.2, -.35, -.02, 'pave', { lo: 1 });
  bx(-17.2, -9.6, 17.2, 10.75, -.35, 0, 'paver', { lo: 1 });
  for (let i = 0; i < 24; i++) bx(-69 + i * 6, 16.4, -66 + i * 6, 16.55, -.12, -.112, 'white', { thin: 1 });
  bx(-70, 22.2, 70, 62, -.35, -.04, 'grass', { lo: 2 }); bx(-70, -60, -17.2, 10.75, -.35, -.06, 'soil', { lo: 2 }); bx(17.2, -60, 70, 10.75, -.35, -.06, 'soil', { lo: 2 }); bx(-17.2, -60, 17.2, -9.6, -.35, -.06, 'soil', { lo: 2 });
  // garden path and benches
  bx(-1.1, 22.2, 1.1, 50, -.05, -.03, 'pave', { lo: 1 }); bx(-22, 35, 22, 37, -.05, -.029, 'pave', { lo: 1 });
  for (const s of [-1, 1]) for (const q of [27, 32.4]) { bx(s * 2.2 - .28, q, s * 2.2 + .28, q + 1.7, .36, .44, 'fin', { r: .02 }); bx(s * 2.2 - .2, q + .15, s * 2.2 + .2, q + .3, -.04, .36, 'hood'); bx(s * 2.2 - .2, q + 1.4, s * 2.2 + .2, q + 1.55, -.04, .36, 'hood') }
  // compound wall: solid 8 ft at sides and rear, fins at the road
  const cw = 2.44;
  bx(-17.2, -9.6, -17.05, 10.7, 0, cw, 'wall'); bx(17.05, -9.6, 17.2, 10.7, 0, cw, 'wall'); bx(-17.05, -9.6, 17.05, -9.45, 0, cw, 'wall');
  for (const s of [-1, 1]) {
    const a = s < 0 ? -11.2 : 1.35, b = s < 0 ? -1.35 : 11.2;
    bx(a, 10.35, b, 10.6, 0, .28, 'wall'); for (let i = 0, n = 58; i < n; i++) { const x = a + .05 + i * (b - a - .1) / n; bx(x, 10.43, x + .045, 10.52, .28, 1.75, 'white', { thin: 1 }) } bx(a, 10.42, b, 10.53, 1.75, 1.79, 'white');
    bx(s < 0 ? -11.5 : 11.2, 10.25, s < 0 ? -11.2 : 11.5, 10.65, 0, 2.5, 'brick'); bx(s < 0 ? -17.2 : 16.6, 10.25, s < 0 ? -16.6 : 17.2, 10.65, 0, 2.5, 'brick');
    bx(a, 9.6, b, 10.3, 0, .22, 'bed', { lo: 1 });
    // sliding gate, open
    const gx = s < 0 ? -14.4 : 11.6; bx(gx, 10.0, gx + 2.8, 10.04, .1, .16, 'metal'); bx(gx, 10.0, gx + 2.8, 10.04, 2.0, 2.06, 'metal'); for (let i = 0; i < 18; i++) bx(gx + i * .162, 10.0, gx + i * .162 + .04, 10.04, .16, 2, 'metal', { thin: 1 });
  }
  bx(-1.35, 10.1, 1.35, 10.6, 0, 2.75, 'white', { r: .02 });
  // stilt columns, on the wall lines above
  for (const s of [-1, 1]) for (const q of [-1, 1]) for (const [x, z] of [[215, 850], [215, 1030], [215, 1222], [420, 850], [420, 1030], [420, 1222], [679, 895], [679, 1020], [679, 1182], [885, 895], [885, 1182]]) {
    const cx = X(x) * s, cz = Z(z) * q; bx(cx - .3, cz - .16, cx + .3, cz + .16, 0, STILT, 'column');
  }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { for (const x of [-11.6, -9, -6.4]) { bx(s * x - .015, q > 0 ? 1 : -6, s * x + .015, q > 0 ? 6 : -1, .001, .004, 'white', { thin: 1 }) } }
  // ground lobby and lift
  const core = (y, f) => {
    B(896, 634, 1041, 642, y, y + FLOOR, 'wall'); B(896, 642, 902, 756, y, y + FLOOR, 'wall'); B(1035, 642, 1041, 756, y, y + FLOOR, 'wall');
    B(902, 748, 940, 756, y, y + FLOOR, 'wall'); B(997, 748, 1035, 756, y, y + FLOOR, 'wall'); B(940, 748, 997, 756, y + 2.1, y + FLOOR, 'wall');
    B(940, 750, 968.2, 752, y, y + 2.1, 'steel'); B(968.8, 750, 997, 752, y, y + 2.1, 'steel'); B(1003, 756, 1007, 757, y + 1, y + 1.25, 'steel');
    // dog-leg stair: rises towards the road, turns at the front landing
    const n = 9, z0 = 912, dz = 15, rs = FLOOR / 18;
    if (f < 5) {
      for (let i = 0; i < n; i++) { B(970, z0 + i * dz, 1040, z0 + (i + 1) * dz, y + (i) * rs - .12, y + (i + 1) * rs, 'stone'); B(897, z0 + i * dz, 967, z0 + (i + 1) * dz, y + FLOOR - (i + 1) * rs - .16, y + FLOOR - (i) * rs - .04, 'stone') }
      B(897, z0 + n * dz, 1040, 1112, y + n * rs - .15, y + n * rs, 'stone');
      B(966, 910, 971, 914, y, y + 1, 'metal'); B(966, 1042, 971, 1046, y + 1.4, y + 2.5, 'metal');
    }
  };
  B(896, 756, 1041, 912, 0, .03, 'tile'); core(0, 0);
  for (let i = 1; i <= 4; i++) {
    S('f' + i); const y = STILT + .2 + (i - 1) * FLOOR;
    B(811, 788, 896, 874, y - .2, y, 'tile'); B(896, 756, 1041, 912, y - .2, y, 'tile'); B(1041, 788, 1126, 874, y - .2, y, 'tile');
    if (i < 4) core(y, i); else { core(y, 5) }
    B(896, 1106, 1041, 1112, y - .2, y + .95, 'white');
    for (let k = 0; k < 15; k++) B(898 + k * 9.9, 1190, 901 + k * 9.9, 1201, y - .2, y + H, 'fin');
  }
  // ---- terrace
  S('roof'); const y = top + 4 * FLOOR;
  B(197, 424, 683, 1241, y - .2, y - .02, 'slab'); B(1254, 424, 1740, 1241, y - .2, y - .02, 'slab'); B(683, 465, 896, 1197, y - .2, y - .02, 'slab'); B(1041, 465, 1254, 1197, y - .2, y - .02, 'slab'); B(896, 756, 1041, 912, y - .2, y - .02, 'slab');
  const tf = (a, b, c, d) => B(a, b, c, d, y - .02, y, 'terrace', { lo: 1 });
  tf(206, 433, 683, 1232); tf(1254, 433, 1731, 1232); tf(683, 474, 896, 1188); tf(1041, 474, 1254, 1188); tf(896, 756, 1041, 912);
  const P = (a, b, c, d) => B(a, b, c, d, y - .2, y + 1.15, 'brick');
  P(197, 421, 683, 430); P(1254, 421, 1740, 430); P(197, 1232, 683, 1241); P(1254, 1232, 1740, 1241); P(197, 430, 206, 1232); P(1731, 430, 1740, 1232);
  P(683, 465, 900, 474); P(1037, 465, 1254, 474); P(683, 1188, 892, 1200); P(1045, 1188, 1254, 1200);
  B(674, 430, 683, 465, y - .2, y + 1.15, 'brick'); B(1254, 430, 1263, 465, y - .2, y + 1.15, 'brick'); B(674, 1197, 683, 1232, y - .2, y + 1.15, 'brick'); B(1254, 1197, 1263, 1232, y - .2, y + 1.15, 'brick');
  // stair head and sign tower
  B(892, 634, 1045, 640, y - .2, y + 2.6, 'white'); B(892, 640, 898, 1106, y - .2, y + 2.6, 'white'); B(1039, 640, 1045, 1106, y - .2, y + 2.6, 'white'); B(892, 634, 1045, 1106, y + 2.6, y + 2.75, 'white');
  B(892, 1106, 1045, 1201, y + 1.2, y + 4.6, 'white'); B(892, 1106, 898, 1201, y - .2, y + 1.2, 'white'); B(1039, 1106, 1045, 1201, y - .2, y + 1.2, 'white');
  // sit-out on the north wing
  const px = 1330, pz = 900;
  for (const a of [0, 260]) for (const b of [0, 180]) B(px + a, pz + b, px + a + 8, pz + b + 8, y, y + 2.4, 'fin');
  B(px - 6, pz, px + 274, pz + 8, y + 2.4, y + 2.55, 'fin'); B(px - 6, pz + 180, px + 274, pz + 188, y + 2.4, y + 2.55, 'fin');
  for (let i = 0; i < 17; i++) B(px + i * 16.6, pz - 10, px + i * 16.6 + 4, pz + 198, y + 2.55, y + 2.65, 'fin');
  for (const b of [24, 140]) { B(px + 40, pz + b, px + 220, pz + b + 28, y + .1, y + .45, 'oak', { r: .02 }); B(px + 40, pz + b, px + 220, pz + b + 28, y + .45, y + .55, 'cushD', { r: .04 }) }
  B(px + 90, pz + 74, px + 170, pz + 112, y + .36, y + .42, 'oak', { r: .01 }); B(px + 100, pz + 84, px + 160, pz + 102, y, y + .36, 'hood');
  for (const [a, b] of [[1285, 1190], [1420, 1190], [1560, 1190], [250, 1190], [420, 1190], [590, 1190]]) B(a, b, a + 90, b + 30, y, y + .45, 'hood', { r: .02 });
  C(420, 620, .9, y + .5, y + 2.1, 'white'); B(360, 560, 480, 680, y, y + .5, 'column'); // water tank
  return out;
}
export const SITELAMPS = [[-9, 0, 2.7, 3], [-4, 3, 2.7, 3], [9, 0, 2.7, 3], [4, 3, 2.7, 3], [-9, 5, 2.7, 3], [9, 5, 2.7, 3], [-9, -5, 2.7, 3], [9, -5, 2.7, 3], [0, .1, 2.7, 1.5], ...[1, 2, 3, 4].map(i => [0, .1, STILT + .2 + (i - 1) * FLOOR + 2.7, 1.6]), ...[1, 2, 3].map(i => [0, 5, STILT + .2 + (i - 1) * FLOOR + 1, 1.4]), [8, 3.2, STILT + .2 + 4 * FLOOR + 2.3, 1.6], [-14, 11.4, 3, 2], [14, 11.4, 3, 2]];

// ---- light-map atlas: every face of every primitive gets its own rectangle
const NOBAKE = new Set(['glass', 'glow']);
export function atlas(prims, size, dens) {
  const rects = [];
  prims.forEach((p, i) => {
    if (NOBAKE.has(p.m)) { p.lm = null; return }
    p.lm = [];
    const s = [0, 1, 2].map(k => p.b[k] - p.a[k]), dn = (p.lo ? .25 / p.lo : 1) * dens * (p.g === 'furn' ? 1.35 : 1);
    const n = p.t === 'c' ? 2 : 6;
    for (let f = 0; f < n; f++) {
      let u, v;
      if (p.t === 'c') { u = f ? s[0] : Math.PI * s[0]; v = f ? s[0] : s[1] } // 0 = side, 1 = top
      else { const ax = f >> 1; u = s[ax === 0 ? 2 : 0]; v = s[ax === 1 ? 2 : 1] }
      const q = p.thin ? .2 : 1, w = Math.max(2, Math.min(400, Math.ceil(u * dn * q) + 1)), h = Math.max(2, Math.min(400, Math.ceil(v * dn * q) + 1));
      rects.push(p.lm[f] = { i, f, w, h, x: 0, y: 0 });
    }
  });
  const ord = rects.map((r, i) => [r, i]).sort((a, b) => b[0].h - a[0].h || a[1] - b[1]);
  let x = 1, y = 1, row = 0;
  for (const [r] of ord) { if (x + r.w + 1 > size) { x = 1; y += row + 2; row = 0 } r.x = x; r.y = y; x += r.w + 2; row = Math.max(row, r.h) }
  return { rects, used: y + row };
}
export const FLATMAP = [1536, 30], SITEMAP = [1536, 17];
