// 종이로 펼친 교토: papercraft 스킬의 3D 하네스(harness.js) 위에 올린 교토 팝업 디오라마.
//
// PAPER SPEC
// BRIEF    일본 교토의 주요 관광지 여섯 곳을 한 장의 팝업북 지도로. 봄, 맑은 낮, 차분하고 따뜻한 분위기.
//          관광지를 누르면 설명이 나온다. 주인공 없음(디오라마).
// SUBJECT  남쪽에서 북쪽을 내려다본 교토 분지: 가운데 가모강, 서쪽에 금각사·아라시야마·도지, 동쪽에 기온·기요미즈데라·후시미 이나리.
// STOCK    카드스톡, 섬유 조금. 바닥은 옅은 이끼색 종이.
// PALETTE  바닥 #d3d2b2 / 이끼 #b4bd92, 주홍 옻칠 #cf4a32, 금박 #dbab3c, 회반죽 #efe5d0, 짙은 나무 #5a3d2e,
//          노송나무 껍질 지붕 #6e5244, 기와 #6f7477, 벚꽃 #efb3c1 / #e2889f, 소나무 #4f7658, 대나무 #8aa65a, 강 #6fa9a8, 먹 #33221a
// LIGHT    따뜻한 낮 키라이트(하네스 기본 방향), 그림자 색은 따뜻한 갈색 #96603a
// LENS     fov 기본, pitch 47, 선명한 띠를 조금 넓게(안내 콘텐츠라 여섯 곳이 모두 읽혀야 함), 고르면 그곳으로 다가가 초점을 옮김
// FORMAT   브라우저 창 크기 그대로(16:9 기준으로 배치)
// GROUND   이끼와 모래 워시, 가모강(찢은 종이 띠), 돌길, 금각사 연못, 가레산스이 정원, 대숲 바닥
// LAYOUT   강과 돌길이 두 개의 흐름. 여섯 관광지 + 산(겹친 카드) + 벚나무·소나무·철쭉·석등·바위
// MOTION   경첩으로 접혔다 펴짐(하네스), 나무는 살짝 흔들림, 고른 관광지로 카메라가 부드럽게 다가감
// LIFE     흩날리는 벚꽃잎, 새 무리, 철쭉 주변 나비, 구름 그림자
// TYPES    십자 끼움(탑·금각·나무·대나무), 상자 접기(마치야·본당·신사), 플랫폼(기요미즈 무대), 구멍 낸 카드(도리이), 겹친 카드(산·철쭉)
// SOUND    하네스의 종이 펄럭임 소리만
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { boxFold, platform, layeredCard, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { PLACES } from './places.js';

// ---- 1. 색 ---------------------------------------------------------------------------------------------------------
const C = {
  ground: '#d3d2b2', moss: '#b4bd92', mossWarm: '#c6c79c', sand: '#ddd5b6', path: '#efe6cd', gravel: '#e6e0cc', bank: '#efe7d0',
  river: '#6fa9a8', riverDeep: '#3f7f84', pond: '#6aa39a', pondDeep: '#3a7a74', foam: '#f6efdc',
  vermilion: '#cf4a32', vermilionDeep: '#a8371f', gold: '#dbab3c', goldDeep: '#a87a22', plaster: '#efe5d0', wood: '#5a3d2e', woodLight: '#8a6244',
  cypress: '#6e5244', tile: '#6f7477', stone: '#b3ab99', ink: '#33221a', black: '#2c2523', indigo: '#3d5878', noren: '#7a4a6a', lamp: '#ffd98a',
  sakura: '#efb3c1', sakuraPale: '#fbe3e4', sakuraDeep: '#e2889f', bark: '#6a4632',
  pine: '#4f7658', pineLight: '#7d9c66', bamboo: '#b5c46a', bambooLeaf: '#6f9450', bambooLeafLight: '#9fba62',
  shrub: '#5f8a5c', shrubLight: '#8fae6c', azalea: '#de6f93', hill: '#7f9f84', hillB: '#9db591',
};
// 두 개의 흐름: 가모강(북에서 남으로)과 돌길(후시미에서 기온을 지나 북쪽으로). 각각 화면 안에서 여러 번 굽는다.
const riverX = (z) => -9.5 + Math.sin(z * 0.15) * 3 + Math.sin(z * 0.23 + 2.1) * 2;
const pathX = (z) => 8 + z * 0.15 + Math.sin(z * 0.13 + 1) * 2.6 + Math.sin(z * 0.21 + 0.4) * 2.2;
const POND = { x: -21.6, z: -15.2, rx: 5.2, rz: 3.6 };
const pondPts = (k) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, w = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w]; });
const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;
const GROVE = { x: -28.6, z: -7.4 };                                   // 아라시야마 대숲
const groveLane = (z) => GROVE.x + (z - GROVE.z) * 0.2 + Math.sin(z * 0.7) * 0.5;
const TERRACES = [[3.5, 3.2, 6.2, 3.3, 1], [-18.5, -5.6, 4.6, 2.8, 2.4], [24.5, 1.5, 6, 3.2, 4], [10, -23, 6.5, 3, 5.2], [-3.5, -21, 4.4, 2.5, 3.1], [-22, 8, 6.5, 3, 0.6], [14, 9.5, 7, 3, 2.2]];   // 이끼 둔덕
const GARDEN = { x: -15.5, z: -25.5, w: 8.5, d: 4.6, a: -0.12 };        // 가레산스이(돌 정원)

// 세로로 좁은 화면(휴대폰)은 카메라를 멀리 두어 여섯 곳이 한 화면에 들어오게 한다.
const TALL = innerWidth / innerHeight < 0.8;
const H = createHarness({ ground: C.ground, view: { pitch: 47, dist: TALL ? 180 : 78, target: TALL ? [-4.5, 1.5, -8] : [-2, 1.5, -8.5] }, play: false, roam: true, autoOpen: false,
  lens: { ...(TALL ? { taps: 24 } : {}), focusBand: 0.58, ramp: 0.45, maxBlur: 8, sharpen: 0.5, ao: 1.6, grain: 0.02 }, light: { leak: '#96603a' } });
const V3 = H.THREE.Vector3;
// 종이 질감과 겹: 모든 인쇄에 종이 섬유 결을 올리고, 붙인 층마다 그림자와 밝은 단면을 1.5배 깊게 준다.
const fibre = (P) => P.draw((g) => {
  const { box, r } = P, n = Math.min(140, Math.round(box.w * box.h * 2.2) + 8), L = Math.min(box.w, box.h, 4);
  g.lineCap = 'round'; g.lineWidth = P.px * 1.4;
  for (let i = 0; i < n; i++) {
    const x = box.x0 + r() * box.w, y = box.y0 + r() * box.h, a = r() * 3.14, l = (0.1 + r() * 0.2) * L, c = Math.cos(a) * l, d = Math.sin(a) * l;
    g.strokeStyle = i % 3 ? 'rgba(255,248,230,0.26)' : 'rgba(60,36,18,0.17)';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + c * 0.5 + (r() - 0.5) * l * 0.4, y + d * 0.5 + (r() - 0.5) * l * 0.4, x + c, y + d); g.stroke();
  }
});
const tex = (paint) => (P) => {
  const layer = P.layer.bind(P);
  P.layer = (shape, col, o = {}) => layer(shape, col, { ...o, depth: (o.depth ?? 1) * 1.5 });
  paint(P); P.layer = layer; fibre(P);
};
const texAll = (paints) => Object.fromEntries(Object.entries(paints).map(([k, v]) => [k, tex(v)]));
const popup = (pts, paint, o) => H.popup(pts, paint && tex(paint), o);
const printed = (pts, paint, o) => H.printed(pts, tex(paint), o);
const DP = (draw, o) => P2.drawnPiece(draw, { layer: { depth: 1.5 }, ...o });

// ---- 2. 인쇄된 바닥 -------------------------------------------------------------------------------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn: torn0, band, ribbon, drifts, water }) => {
  washes([C.moss, C.moss, C.mossWarm, C.sand, C.mossWarm]);
  // 한 장 위에 또 한 장: 찢어 붙인 종이마다 아래 장에 떨어지는 따뜻한 그림자
  const torn = (pts, fill, fringe) => { g.save(); g.shadowColor = 'rgba(74,44,20,0.42)'; g.shadowBlur = 0.42 * ppu; g.shadowOffsetX = 0.1 * ppu; g.shadowOffsetY = 0.2 * ppu; torn0(pts, fill, fringe); g.restore(); };
  // 종이 섬유: 바닥 전체에 짧고 가는 결
  g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { const x = X(-50 + rnd() * 100), y = Z(-44 + rnd() * 62), a = rnd() * 3.14, l = (0.25 + rnd() * 0.5) * ppu;
    g.strokeStyle = i % 3 ? 'rgba(255,250,235,0.3)' : 'rgba(70,46,24,0.14)'; g.lineWidth = 0.035 * ppu;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * l * 0.4, y + Math.sin(a) * l * 0.5 + (rnd() - 0.5) * l * 0.4, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // 등고선처럼 세 겹으로 쌓은 이끼 둔덕(바닥은 평평한 채로, 종이 층이 높이를 말한다)
  const blob = (cx, cz, rx, rz, sd) => Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, w = 1 + 0.16 * Math.sin(a * 3 + sd) + 0.1 * Math.sin(a * 5 + sd * 2.3); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; });
  for (const [cx, cz, rx, rz, sd] of TERRACES) for (let k = 0; k < 3; k++) torn(blob(cx - k * 0.3, cz - k * 0.35, rx * (1 - k * 0.27), rz * (1 - k * 0.27), sd + k), P2.mix(C.moss, '#e6e4c2', 0.12 + k * 0.26), 'rgba(255,250,232,0.55)');
  // 가레산스이: 옅은 자갈 종이 위에 갈퀴 자국
  { const { x, z, w, d, a } = GARDEN, ca = Math.cos(a), sa = Math.sin(a), corner = ([u, v]) => [x + u * ca - v * sa, z + u * sa + v * ca];
    torn([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(corner), C.gravel);
    g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.strokeStyle = P2.rgba(P2.shade(C.gravel, -0.28), 0.5); g.lineWidth = 0.09 * ppu;
    for (let k = -d / 2 + 0.5; k < d / 2 - 0.3; k += 0.42) { g.beginPath(); g.moveTo((-w / 2 + 0.5) * ppu, k * ppu); g.lineTo((w / 2 - 0.5) * ppu, k * ppu); g.stroke(); }
    for (const [u, v] of [[-2.3, -0.4], [0.8, 0.6], [2.6, -0.9]]) { g.fillStyle = C.gravel; g.beginPath(); g.ellipse(u * ppu, v * ppu, 1.3 * ppu, 0.85 * ppu, 0, 0, 7); g.fill(); for (const rr of [0.55, 0.85, 1.15]) { g.beginPath(); g.ellipse(u * ppu, v * ppu, rr * 1.05 * ppu, rr * 0.7 * ppu, 0, 0, 7); g.stroke(); } }
    g.restore(); }
  // 대숲 바닥: 짙은 이끼 종이와 그 사이 오솔길
  torn([[-36, -13.8], [-24.2, -13.4], [-23.8, -1.2], [-36, -0.8]], P2.rgba(P2.shade(C.moss, -0.2), 0.85));
  torn(band(groveLane, () => 0.85, -13.9, -0.9), C.path);
  // 가모강: 옅은 둑 종이, 물, 깊은 가운데, 잔물결
  torn(band(riverX, (z) => 3.0 + Math.sin(z * 0.4) * 0.15), C.bank);
  torn(band(riverX, (z) => 2.4 + Math.sin(z * 0.3 + 1) * 0.2), C.river, 'rgba(250,244,228,0.35)');
  ribbon(riverX, 2.2, P2.rgba(C.riverDeep, 0.5), undefined, undefined, 0.4);
  for (let k = 0, n = Math.round(2.4 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = riverX(z) + (rnd() - 0.5) * 3.6, l = (0.6 + rnd() * 1.1) * ppu, pale = k % 3 !== 0;
    g.strokeStyle = pale ? P2.rgba(C.foam, 0.85) : P2.rgba(C.riverDeep, 0.7); g.lineWidth = (pale ? 0.12 : 0.09) * ppu;
    g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.12 * ppu, X(x) + l / 2, Z(z)); g.stroke();
  }
  // 강을 건너는 징검돌(가모강의 거북 징검다리)
  for (let i = 0; i < 7; i++) { const z = -4.2 + Math.sin(i * 1.3) * 0.25, x = riverX(z) + (i - 3) * 0.78;
    g.fillStyle = P2.rgba('#3a2a1c', 0.3); g.beginPath(); g.ellipse(X(x) + 0.05 * ppu, Z(z) + 0.07 * ppu, 0.36 * ppu, 0.27 * ppu, 0, 0, 7); g.fill();
    g.fillStyle = i % 2 ? C.stone : P2.shade(C.stone, 0.12); g.beginPath(); g.ellipse(X(x), Z(z), 0.34 * ppu, 0.25 * ppu, 0, 0, 7); g.fill(); }
  // 금각사 연못(교코치): 둑, 물, 누각이 서는 돌섬, 잉어
  water(pondPts(1), { colors: [C.pond, C.pondDeep], rim: C.bank, flow: 0.1 });
  torn(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return [POND.x - 0.2 + Math.cos(a) * 3.7, POND.z - 3.4 + Math.sin(a) * 1.6]; }), P2.shade(C.stone, 0.1));
  for (const [u, v, a, col] of [[2.6, 1.0, 0.4, '#e8823a'], [-1.6, 2.0, 2.6, '#f4ead8'], [0.8, -0.6, -0.5, '#e8823a'], [-3.2, 0.2, 1.1, '#d9502e']]) {
    g.save(); g.translate(X(POND.x + u), Z(POND.z + v)); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 0.34 * ppu, 0.13 * ppu, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-0.3 * ppu, 0); g.lineTo(-0.52 * ppu, -0.14 * ppu); g.lineTo(-0.52 * ppu, 0.14 * ppu); g.closePath(); g.fill(); g.restore(); }
  // 돌길: 찢은 옅은 종이 띠, 닳은 가운데, 바깥의 짙은 테, 납작한 포석
  torn(band(pathX, (z) => 1.3 + Math.sin(z * 0.5) * 0.12), C.path);
  ribbon(pathX, 0.7, P2.rgba('#fbf3df', 0.45), undefined, undefined, 0.2);
  for (const sd of [-1, 1]) ribbon((z) => pathX(z) + sd * (1.52 + Math.sin(z * 0.5) * 0.12), 0.36, P2.rgba(P2.shade(C.moss, -0.25), 0.3), undefined, undefined, 0.15);
  for (let k = 0, n = Math.round(5 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = pathX(z) + (rnd() - 0.5) * 2.0, w = (0.22 + rnd() * 0.2) * ppu;
    g.fillStyle = rnd() < 0.6 ? P2.rgba(P2.shade(C.path, -0.22), 0.5) : P2.rgba('#fffaf0', 0.7);
    g.beginPath(); g.ellipse(X(x), Z(z), w, w * 0.62, rnd() * 3, 0, 7); g.fill();
  }
  drifts((x, y) => {                                                   // 풀잎 자국과 떨어진 꽃잎이 군데군데 모여 있다
    if (rnd() < 0.62) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6f8456' : '#8fa066', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = rnd() < 0.6 ? P2.rgba(C.sakuraPale, 0.9) : P2.rgba(C.sakura, 0.9); for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(x + (rnd() - 0.5) * 9, y + (rnd() - 0.5) * 7, 1.9, 1.2, rnd() * 3, 0, 7); g.fill(); } }
  });
});

// ---- 3. 조각들: 외곽선 + 겹쳐 붙인 인쇄 -------------------------------------------------------------------------------
let rnd = P2.rng(77);
const D = P2.draw2, between = (a, b) => a + rnd() * (b - a);
const flower5 = (g, x, y, R) => { for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283 + x; g.beginPath(); g.arc(x + Math.cos(t) * R * 0.62, y + Math.sin(t) * R * 0.62, R * 0.52, 0, 7); g.fill(); } };

// 벚나무: 가지가 갈라지는 줄기 위에 꽃송이가 얹힌 수관. 십자 끼움.
function sakuraPiece(pink) {
  const lean = between(-0.28, 0.28), a = between(0.9, 1.1);
  const pts = P2.roughen(P2.fromDrawing((g) => {
    D.poly(g, [[-0.34, 0], [0.34, 0], [0.24 + lean, 3.2], [-0.24 + lean, 3.2]]);
    D.ell(g, lean, 4.7, 2.5 * a, 2.0); D.ell(g, lean - 1.7 * a, 3.9, 1.5, 1.25); D.ell(g, lean + 1.75 * a, 4.1, 1.45, 1.2); D.ell(g, lean + 0.3, 6.0, 1.7, 1.2);
  }, { w: 8, h: 7.6, name: 'sakura' }), rnd);
  const paint = (P) => {
    const { box, r } = P, cx = (box.x0 + box.x1) / 2 + lean * 0.4, y0 = box.y0 + box.h * 0.36, ry = (box.y1 - y0) / 2, cy = y0 + ry, rx = box.w / 2, T = 0.6, sy = y0 + ry * 0.3;
    P.gradient(P2.shade(pink, 0.1), P2.shade(pink, -0.12), 0.6); P.felt(0.9);
    const spots = [];
    P.layer((g) => {
      P2.fillLimb(g, 0, box.y0 - 0.1, lean * 0.5, y0 * 0.5, cx, sy, T, T * 0.55);
      for (let i = 0; i < 5; i++) { const an = (i / 4 - 0.5) * 2.3 + (r() - 0.5) * 0.2, len = 0.66 + r() * 0.12, ex = cx + Math.sin(an) * rx * len, ey = sy + Math.cos(an) * (box.y1 - sy) * len * 0.92;
        P2.fillLimb(g, cx, sy, cx + (ex - cx) * 0.3, sy + (ey - sy) * 0.75, ex, ey, T * 0.42, T * 0.12); spots.push([ex, ey]); }
    }, C.bark, { lip: 0.8 });
    for (let k = 0; spots.length < 17 && k < 500; k++) { const an = r() * 6.283, rr = Math.sqrt(r()) * 0.84, x = cx + Math.cos(an) * rx * rr, y = cy + Math.sin(an) * ry * rr; if (spots.every(([px, py]) => Math.hypot(px - x, py - y) > box.w * 0.15)) spots.push([x, y]); }
    const R = box.w * 0.075;
    P.layer((g) => { spots.forEach(([x, y], i) => { g.fillStyle = i % 3 === 0 ? C.sakuraDeep : C.sakuraPale; flower5(g, x, y, R); }); }, C.sakuraPale, { lip: 0.7, depth: 0.8 });
    P.draw((g) => { g.fillStyle = P2.rgba(C.gold, 0.9); for (const [x, y] of spots) { g.beginPath(); g.arc(x, y, R * 0.2, 0, 7); g.fill(); } });
    P.innerShade(P2.shade(pink, -0.5), { alpha: 0.3, blurPx: 8 });
  };
  return [pts, paint];
}
// 소나무: 기울어진 줄기에 구름 같은 잎 층 세 개.
function pinePiece() {
  const pads = [[-1.3 + between(-0.2, 0.2), 2.9, 1.7, 0.75], [1.5 + between(-0.2, 0.2), 3.9 + between(-0.2, 0.2), 1.8, 0.8], [0.1 + between(-0.3, 0.3), 5.5, 2.1, 0.95]];
  const pts = P2.roughen(P2.fromDrawing((g) => { D.poly(g, [[-0.32, 0], [0.32, 0], [0.8, 2.6], [0.36, 5.2], [-0.12, 5.2], [0.22, 2.6]]); for (const [x, y, rx, ry] of pads) D.ell(g, x, y, rx, ry); }, { w: 7.6, h: 6.8, name: 'pine' }), rnd);
  const paint = (P) => {
    P.gradient(P2.shade(C.bark, 0.12), P2.shade(C.bark, -0.12), 0.5); P.felt(0.6);
    P.marks('tick', { color: P2.shade(C.bark, -0.4), alpha: 0.4, size: 0.03, angle: 1.4 });
    pads.forEach(([x, y, rx, ry], i) => {
      P.layer((g) => D.ell(g, x, y, rx + 0.3, ry + 0.3), P2.shade(C.pine, -0.1 + i * 0.05), { rim: 0.6 });
      P.layer((g) => { for (let k = 0; k < 5; k++) D.ell(g, x + (k - 2) * rx * 0.36, y + ry * 0.22 + (k % 2 ? 0.14 : -0.04), rx * 0.25, ry * 0.5); }, P2.shade(C.pineLight, i * 0.05), { lip: 0.7 });
      P.marks('tick', { color: P2.shade(C.pine, -0.45), alpha: 0.4, size: 0.03, angle: 1.2, region: { x0: x - rx, x1: x + rx, y0: y - ry, y1: y + ry } });
    });
    P.innerShade(P2.shade(C.pine, -0.6), { alpha: 0.3, blurPx: 8 });
  };
  return [pts, paint];
}
// 대나무 무더기: 마디가 있는 줄기 다섯 대와 끝에 늘어진 잎.
function bambooPiece() {
  const culms = Array.from({ length: 5 }, (_, i) => ({ x: (i - 2) * 0.62 + between(-0.12, 0.12), h: between(6.8, 9.4), lean: between(-0.06, 0.06) }));
  const top = (c) => [c.x + c.lean * c.h, c.h];
  const stems = (g, pad = 0) => { for (const c of culms) { const [tx, ty] = top(c); D.poly(g, [[c.x - 0.17 - pad, 0], [c.x + 0.17 + pad, 0], [tx + 0.13 + pad, ty], [tx - 0.13 - pad, ty]]); } };
  const sprays = culms.flatMap((c) => { const [tx, ty] = top(c); return [[tx, ty - 0.45, 1.15, 0.8], [c.x + c.lean * c.h * 0.72 + (c.x < 0 ? -0.45 : 0.45), c.h * 0.72, 0.9, 0.6]]; });
  const pts = P2.fromDrawing((g) => { stems(g, 0.02); D.rect(g, -1.75, 0, 3.5, 0.42, 0.15); for (const [x, y, rx, ry] of sprays) D.ell(g, x, y, rx, ry); }, { w: 6.6, h: 10.8, name: 'bamboo' });
  const paint = (P) => {
    const { r } = P;
    P.gradient(P2.shade(C.bambooLeaf, 0.06), P2.shade(C.bambooLeaf, -0.16), 0.55); P.felt(0.7);
    P.layer((g) => stems(g), C.bamboo, { lip: 0.8 });
    P.draw((g) => { g.fillStyle = P2.rgba(P2.shade(C.bamboo, -0.5), 0.7); for (const c of culms) for (let y = 0.8; y < c.h - 0.3; y += 0.95) g.fillRect(c.x + c.lean * y - 0.19, y, 0.38, 0.07); });
    P.layer((g) => { for (const [x, y, rx, ry] of sprays) for (let k = 0; k < 6; k++) { g.fillStyle = k % 3 ? C.bambooLeafLight : P2.shade(C.bambooLeaf, -0.22); P2.fillLeaf(g, x + (r() - 0.5) * rx * 0.9, y + ry * 0.45 + (r() - 0.5) * ry * 0.5, 0.9, -0.5 - k * 0.42 + (r() - 0.5) * 0.3, 0.3); } }, C.bambooLeafLight, { lip: 0.7, depth: 0.8 });
    P.innerShade(P2.shade(C.bambooLeaf, -0.55), { alpha: 0.3, blurPx: 8 });
  };
  return [pts, paint];
}
// 잎 덩어리(철쭉·산): 두 톤 바탕, 잎 자국, 꽃
const paintLeafMass = (col, flower) => (P) => {
  const { box, r } = P;
  P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.12), 0.5); P.felt(0.8);
  P.marks('dab', { color: P2.shade(col, -0.3), alpha: 0.35, size: 0.07 });
  if (flower) P.layer((g) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 4 === 0 ? '#f6ecdc' : flower; flower5(g, box.x0 + box.w * (0.12 + 0.76 * r()), box.y0 + box.h * (0.18 + 0.56 * r()), box.w * 0.055); } }, flower, { lip: 0.6, depth: 0.7 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.35, blurPx: 8 });
};
// 덤불은 12벌만 인쇄해 두고 복제해서 쓴다(같은 종이를 여러 번 찍어 내듯). 여는 시간을 줄이기 위해서다.
const BUSH = {};
function bushProto(flower) {
  const w = between(4.2, 5.6);
  const node = layeredCard([
    { pts: P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.5, lobes: 6, depth: 0.16 }), rnd), paint: tex(paintLeafMass(P2.shade(C.shrub, -0.16), null)) },
    { pts: P2.roughen(P2.shape.mound(rnd, { w: w * 0.8, h: w * 0.38, lobes: 5, depth: 0.12 }), rnd), paint: tex(paintLeafMass(C.shrub, flower)), z: 0.42 },
    { pts: P2.roughen(P2.shape.mound(rnd, { w: w * 0.56, h: w * 0.25, lobes: 4, depth: 0.12 }), rnd), paint: tex(paintLeafMass(C.shrubLight, flower)), z: 0.84 },
  ], H.cardOpts(0, -8, 1, true));
  return { node, w };
}
function cloneNode(src) {
  const out = src.clone(true), A = [], B = [];
  src.traverse((o) => A.push(o)); out.traverse((o) => B.push(o));
  A.forEach((o, i) => { if (o.customDepthMaterial) B[i].customDepthMaterial = o.customDepthMaterial; });
  return out;
}
function bush(x, z, { scale = 1, flower = C.azalea } = {}) {
  const pool = (BUSH[flower] ||= []);
  if (pool.length < 6) pool.push(bushProto(flower));
  const p = pool[Math.floor(rnd() * pool.length)];
  return popup(null, null, { node: cloneNode(p.node), height: p.w * 0.5, x, z, scale, sway: 0.4 });
}
const K = {
  rock: () => { const w = between(3, 4.4); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.56, lobes: 4, depth: 0.1 }), rnd), (P) => { const { box } = P;
    P.gradient(P2.shade(C.stone, 0.12), P2.shade(C.stone, -0.12), 0.5); P.felt(0.6);
    P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.56, box.y1 + 0.1); g.lineTo(box.x1 + 0.1, box.y1 + 0.1); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.lineTo(box.x0 + box.w * 0.44, box.y0 - 0.1); g.closePath(); g.fill(); }, P2.shade(C.stone, -0.2), { lip: 0.7 });
    P.layer((g) => g.fillRect(box.x0 - 1, box.y0 + box.h * 0.7, box.w + 2, box.h), '#8fa56a', { lip: 0.6 });
    P.marks('dot', { color: P2.shade(C.stone, -0.45), alpha: 0.4, size: 0.03, density: 0.5 }); }]; },
  tuft: () => [P2.shape.mound(rnd, { w: 3.2, h: 2.2, lobes: 7, depth: 0.42 }), (P) => { const { box, r } = P;
    P.gradient('#9bb070', '#7f9a5c', 0.5); P.felt(0.7);
    P.layer((g) => { for (let i = 0; i < 6; i++) P2.fillLeaf(g, box.x0 + box.w * (0.2 + 0.12 * i), box.y0, box.h * (0.6 + 0.3 * r()), Math.PI / 2 + (i - 2.5) * 0.2, 0.22); }, '#b4c684', { lip: 0.7 }); }],
  iris: () => [P2.shape.mound(rnd, { w: 3.4, h: 2.6, lobes: 6, depth: 0.4 }), (P) => { const { box, r } = P;
    P.gradient('#8fa868', '#74905a', 0.5); P.felt(0.7);
    P.layer((g) => { for (let i = 0; i < 6; i++) P2.fillLeaf(g, box.x0 + box.w * (0.18 + 0.13 * i), box.y0, box.h * (0.55 + 0.25 * r()), Math.PI / 2 + (i - 2.5) * 0.18, 0.2); }, '#a9bf7c', { lip: 0.7 });
    P.layer((g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7d62b0' : '#9a7fc6'; flower5(g, box.x0 + box.w * (0.24 + 0.17 * i), box.y0 + box.h * (0.58 + 0.2 * r()), box.w * 0.075); } }, '#7d62b0', { lip: 0.6, depth: 0.7 }); }],
  lantern: () => DP((g, ink) => {                           // 석등
    g.fillStyle = ink(C.stone); D.rect(g, -0.55, 0, 1.1, 0.28, 0.06);
    g.fillStyle = ink(P2.shade(C.stone, -0.1)); D.rect(g, -0.2, 0.2, 0.4, 1.0);
    g.fillStyle = ink(C.stone); D.rect(g, -0.5, 1.1, 1.0, 0.22, 0.05);
    g.fillStyle = ink(P2.shade(C.stone, 0.08)); D.rect(g, -0.38, 1.28, 0.76, 0.62);
    g.fillStyle = ink(C.lamp, 'print'); D.rect(g, -0.18, 1.4, 0.36, 0.38, 0.05);
    g.fillStyle = ink(P2.shade(C.stone, -0.16)); D.poly(g, [[-0.85, 1.88], [0.85, 1.88], [0.3, 2.3], [-0.3, 2.3]]);
    g.fillStyle = ink(C.stone); D.ell(g, 0, 2.42, 0.17, 0.2);
  }, { w: 2, h: 2.7, name: 'lantern' }),
  heron: () => DP((g, ink) => {                             // 가모강의 백로
    g.fillStyle = ink('#4a4038'); D.rect(g, -0.16, 0, 0.1, 0.95); D.rect(g, 0.1, 0, 0.1, 0.95);
    g.fillStyle = ink('#f7f1e4'); D.ell(g, 0, 1.22, 0.62, 0.4, -0.25); D.poly(g, [[0.3, 1.3], [0.52, 1.36], [0.62, 2.05], [0.42, 2.05]]); D.ell(g, 0.56, 2.12, 0.2, 0.17);
    g.fillStyle = ink('#e0b040'); D.poly(g, [[0.7, 2.2], [1.22, 2.06], [0.7, 2.04]]);
    g.fillStyle = ink('#e6dcc8', 'print'); D.ell(g, -0.22, 1.2, 0.34, 0.2, -0.3);
    g.fillStyle = ink('#2a1c14', 'print'); D.ell(g, 0.6, 2.15, 0.035, 0.035);
  }, { w: 2.7, h: 2.5, name: 'heron' }),
  fox: () => DP((g, ink) => {                               // 이나리의 여우 석상
    g.fillStyle = ink(C.stone); D.rect(g, -0.62, 0, 1.24, 0.85, 0.05);
    g.fillStyle = ink(P2.shade(C.stone, -0.14), 'print'); D.rect(g, -0.62, 0.36, 1.24, 0.07);
    g.fillStyle = ink('#f1eadb'); D.poly(g, [[-0.5, 0.8], [-0.82, 1.5], [-0.6, 2.25], [-0.42, 1.5]]);
    D.ell(g, 0, 1.3, 0.42, 0.55); D.ell(g, 0.12, 2.0, 0.3, 0.27); D.poly(g, [[-0.08, 2.15], [-0.02, 2.62], [0.16, 2.24]]); D.poly(g, [[0.2, 2.2], [0.36, 2.62], [0.42, 2.14]]); D.poly(g, [[0.3, 2.02], [0.72, 1.88], [0.32, 1.84]]);
    g.fillStyle = ink(C.vermilion); D.poly(g, [[-0.22, 1.78], [0.34, 1.78], [0.22, 1.36], [-0.08, 1.36]]);
    g.fillStyle = ink('#2a1c14', 'print'); D.ell(g, 0.2, 2.04, 0.035, 0.035);
  }, { w: 2.2, h: 2.8, name: 'fox' }),
  chochin: () => DP((g, ink) => {                           // 붉은 종이등이 걸린 기둥
    g.fillStyle = ink(C.wood); D.rect(g, -0.09, 0, 0.18, 2.9); D.rect(g, -0.85, 2.62, 1.7, 0.16); D.rect(g, -0.3, 0, 0.6, 0.16);
    for (const sx of [-0.6, 0.6]) { g.fillStyle = ink(C.vermilion); D.ell(g, sx, 2.1, 0.3, 0.42); g.fillStyle = ink(C.black); D.rect(g, sx - 0.16, 2.45, 0.32, 0.22); D.rect(g, sx - 0.16, 1.63, 0.32, 0.1);
      g.fillStyle = ink('#f6e6c0', 'print'); D.rect(g, sx - 0.05, 1.92, 0.1, 0.36, 0.03); }
  }, { w: 2.2, h: 3.0, name: 'chochin' }),
  maiko: (kimono, obi) => DP((g, ink) => {                  // 종이우산을 쓴 마이코
    g.fillStyle = ink(C.vermilion); D.poly(g, [[-1.25, 2.55], [1.25, 2.55], [0.12, 3.2], [-0.12, 3.2]]);
    g.fillStyle = ink('#f3d9a0', 'print'); for (const sx of [-0.7, 0, 0.7]) D.poly(g, [[sx - 0.04, 2.56], [sx + 0.04, 2.56], [sx * 0.12 + 0.02, 3.16], [sx * 0.12 - 0.02, 3.16]]);
    g.fillStyle = ink(kimono); D.poly(g, [[-0.66, 0], [0.66, 0], [0.42, 1.75], [-0.42, 1.75]]);
    D.poly(g, [[-0.42, 1.7], [-0.9, 0.85], [-0.5, 0.72], [-0.28, 1.3]]); D.poly(g, [[0.42, 1.7], [0.9, 0.85], [0.5, 0.72], [0.28, 1.3]]);
    g.fillStyle = ink(obi); D.rect(g, -0.45, 1.02, 0.9, 0.44, 0.05);
    g.fillStyle = ink('#f6ecdc', 'print'); D.poly(g, [[-0.2, 1.75], [0.2, 1.75], [0, 1.48]]); for (const [fx, fy] of [[-0.3, 0.35], [0.22, 0.2], [0.34, 0.62], [-0.1, 0.7]]) flower5(g, fx, fy, 0.11);
    g.fillStyle = ink('#f7ecdc'); D.ell(g, 0, 2.1, 0.33, 0.36);
    g.fillStyle = ink('#2b2024'); D.ell(g, 0, 2.38, 0.42, 0.25); D.ell(g, 0, 2.62, 0.2, 0.14);
    g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.3, 2.44, 0.07, 0.07);
    g.fillStyle = ink('#2a1c14', 'print'); D.ell(g, -0.12, 2.08, 0.035, 0.04); D.ell(g, 0.12, 2.08, 0.035, 0.04);
    g.fillStyle = ink('#c8382a', 'print'); D.ell(g, 0, 1.93, 0.05, 0.03);
  }, { w: 2.8, h: 3.4, name: 'maiko' }),
};
// 도리이: 기둥 사이는 외곽선의 틈, 가로대 사이는 구멍으로 뚫는다.
const TORII_HOLES = [[[-1.17, 3.17], [-0.2, 3.17], [-0.2, 3.72], [-1.17, 3.72]], [[0.2, 3.17], [1.17, 3.17], [1.17, 3.72], [0.2, 3.72]]];
const KASAGI = [[-2.2, 4.34], [-2.05, 4.02], [2.05, 4.02], [2.2, 4.34], [2.2, 4.44], [-2.2, 4.44]];
const toriiPts = () => P2.fromDrawing((g) => { D.rect(g, -1.53, 0, 0.36, 4.1); D.rect(g, 1.17, 0, 0.36, 4.1); D.rect(g, -1.8, 2.85, 3.6, 0.32); D.rect(g, -0.2, 3.1, 0.4, 0.7); D.rect(g, -1.95, 3.72, 3.9, 0.32); D.poly(g, KASAGI); }, { w: 4.8, h: 4.7, name: 'torii' });
const paintTorii = (tone) => (P) => {
  P.gradient(P2.shade(tone, 0.1), P2.shade(tone, -0.1), 0.5); P.felt(0.6);
  P.layer((g) => D.poly(g, KASAGI), C.black, { lip: 0.8 });
  P.layer((g) => { g.fillRect(-1.6, -0.1, 0.5, 0.5); g.fillRect(1.1, -0.1, 0.5, 0.5); }, C.black, { lip: 0.6 });
  P.layer((g) => D.rect(g, -0.2, 3.12, 0.4, 0.62), C.gold, { lip: 0.6 });
  P.draw((g) => { g.fillStyle = P2.rgba(C.vermilionDeep, 0.6); g.fillRect(-1.8, 2.85, 3.6, 0.07); g.fillRect(-1.95, 3.72, 3.9, 0.06); });
};
// 목탑: 층마다 몸체와 끝이 들린 지붕, 꼭대기의 상륜. 층수와 색을 받는다(도지 5층, 기요미즈 3층).
function pagodaPiece(tiers, col) {
  const topY = 0.5 + tiers * 2.0;
  return DP((g, ink) => {
    g.fillStyle = ink(C.stone); D.rect(g, -2.5, 0, 5.0, 0.55, 0.06);
    g.fillStyle = ink(C.gold); D.rect(g, -0.08, topY - 0.1, 0.16, 2.0); for (let i = 0; i < 5; i++) D.ell(g, 0, topY + 0.45 + i * 0.27, 0.34 - i * 0.04, 0.09); D.ell(g, 0, topY + 1.95, 0.14, 0.18);
    for (let k = 0; k < tiers; k++) {
      const bw = 3.0 - k * 0.36, y = 0.5 + k * 2.0, rw = bw + 2.3;
      g.fillStyle = ink(col.wood); D.rect(g, -bw / 2, y, bw, 1.35);
      g.fillStyle = ink(col.plaster, 'print'); for (const sx of [-1, 1]) D.rect(g, sx * bw * 0.31 - bw * 0.11, y + 0.42, bw * 0.22, 0.62);
      g.fillStyle = ink(col.door, 'print'); D.rect(g, -bw * 0.1, y + 0.3, bw * 0.2, 0.8);
      g.fillStyle = ink(col.rail, 'print'); D.rect(g, -bw / 2, y + 0.16, bw, 0.09);
      g.fillStyle = ink(col.roof); D.poly(g, [[-rw / 2, y + 1.56], [-rw / 2 + 0.5, y + 1.24], [rw / 2 - 0.5, y + 1.24], [rw / 2, y + 1.56], [bw * 0.36, y + 2.02], [-bw * 0.36, y + 2.02]]);
      g.fillStyle = ink(P2.shade(col.roof, 0.3), 'print'); D.rect(g, -rw / 2 + 0.55, y + 1.3, rw - 1.1, 0.07);
    }
  }, { w: 6.4, h: topY + 2.4, name: 'pagoda' });
}
// 금각: 흰 회벽의 1층, 금박의 2·3층, 노송 껍질 지붕, 꼭대기의 봉황.
const kinkakuPiece = () => DP((g, ink) => {
  g.fillStyle = ink(C.stone); D.rect(g, -2.9, 0, 5.8, 0.4, 0.05);
  g.fillStyle = ink(C.plaster); D.rect(g, -2.4, 0.35, 4.8, 1.7);
  g.fillStyle = ink(C.wood, 'print'); for (let i = 0; i <= 6; i++) D.rect(g, -2.4 + i * 0.78 - 0.06, 0.35, 0.12, 1.7); D.rect(g, -2.4, 1.15, 4.8, 0.1);
  g.fillStyle = ink(C.woodLight); D.rect(g, -2.8, 1.95, 5.6, 0.2);
  g.fillStyle = ink(C.gold); D.rect(g, -2.3, 2.1, 4.6, 1.5);
  g.fillStyle = ink(C.goldDeep, 'print'); for (let i = 0; i <= 5; i++) D.rect(g, -2.3 + i * 0.9 - 0.05, 2.1, 0.1, 1.5); D.rect(g, -2.3, 2.46, 4.6, 0.08);
  g.fillStyle = ink(C.cypress); D.poly(g, [[-3.5, 3.88], [-3.0, 3.52], [3.0, 3.52], [3.5, 3.88], [1.5, 4.32], [-1.5, 4.32]]);
  g.fillStyle = ink(P2.shade(C.cypress, 0.3), 'print'); D.rect(g, -2.9, 3.58, 5.8, 0.07);
  g.fillStyle = ink(P2.shade(C.gold, 0.06)); D.rect(g, -1.35, 4.2, 2.7, 1.3);
  g.fillStyle = ink(C.goldDeep, 'print'); D.ell(g, -0.72, 4.78, 0.2, 0.34); D.ell(g, 0.72, 4.78, 0.2, 0.34); D.rect(g, -0.17, 4.3, 0.34, 0.9, 0.12); D.rect(g, -1.35, 4.3, 2.7, 0.07);
  g.fillStyle = ink(C.cypress); D.poly(g, [[-2.4, 5.74], [-1.95, 5.4], [1.95, 5.4], [2.4, 5.74], [0.25, 6.6], [-0.25, 6.6]]);
  g.fillStyle = ink(C.gold); D.rect(g, -0.06, 6.5, 0.12, 0.4); D.ell(g, 0, 6.98, 0.3, 0.17); D.poly(g, [[0.12, 6.98], [0.55, 7.3], [0.22, 7.1]]); D.poly(g, [[-0.15, 7.0], [-0.55, 7.2], [-0.2, 6.9]]);
}, { w: 7.4, h: 7.6, name: 'kinkaku' });
// 마치야: 아래층은 짙은 나무 격자, 위층은 회벽과 벌레창, 문에는 노렌과 붉은 등.
const paintMachiya = (v) => (P) => {
  const { box } = P, w = box.w, h = box.h, x0 = box.x0, y0 = box.y0;
  P.gradient(P2.shade(C.plaster, 0.04), P2.shade(C.plaster, -0.08), 0.5); P.felt(0.7);
  P.layer((g) => g.fillRect(x0 - 1, y0 - 1, w + 2, h * 0.58 + 1), C.wood, { lip: 0.7 });
  P.draw((g) => { g.fillStyle = P2.rgba(P2.shade(C.wood, 0.55), 0.6); for (let x = x0 + 0.25; x < box.x1 - 0.2; x += 0.24) g.fillRect(x, y0 + 0.3, 0.08, h * 0.58 - 0.55); });
  P.layer((g) => g.fillRect(x0 - 1, y0 + h * 0.56, w + 2, h * 0.11), C.tile, { lip: 0.8, rim: 0.5 });
  P.layer((g) => D.rect(g, x0 + w * 0.2, y0 + h * 0.74, w * 0.6, h * 0.15, 0.08), P2.shade(C.wood, 0.12), { lip: 0.6 });
  P.draw((g) => { g.fillStyle = P2.rgba(C.plaster, 0.85); for (let x = x0 + w * 0.24; x < x0 + w * 0.78; x += 0.2) g.fillRect(x, y0 + h * 0.765, 0.07, h * 0.1); });
  const dx = x0 + w * (v % 2 ? 0.62 : 0.14), dw = w * 0.25, noren = [C.indigo, C.vermilionDeep, C.noren][v % 3];
  P.layer((g) => g.fillRect(dx, y0 - 0.1, dw, h * 0.5 + 0.1), P2.shade(C.wood, -0.4), { lip: 0.5 });
  P.layer((g) => { for (let i = 0; i < 3; i++) g.fillRect(dx + i * dw / 3 + 0.02, y0 + h * 0.3, dw / 3 - 0.04, h * 0.2); }, noren, { lip: 0.7 });
  P.draw((g) => { g.fillStyle = P2.rgba('#f6ecdc', 0.9); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(dx + (i + 0.5) * dw / 3, y0 + h * 0.41, dw * 0.07, 0, 7); g.fill(); } });
  const lx = dx + (v % 2 ? -0.42 : dw + 0.42);
  P.layer((g) => D.ell(g, lx, y0 + h * 0.4, 0.24, 0.34), C.vermilion, { lip: 0.8 });
  P.draw((g) => { g.fillStyle = C.black; g.fillRect(lx - 0.14, y0 + h * 0.4 + 0.3, 0.28, 0.08); g.fillRect(lx - 0.14, y0 + h * 0.4 - 0.38, 0.28, 0.08); });
  P.innerShade(P2.shade(C.wood, -0.6), { alpha: 0.3, blurPx: 10 });
};
const paintGable = (wallH, lower, upper) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(upper, 0.04), P2.shade(upper, -0.08), 0.5); P.felt(0.7);
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, wallH * 0.58 + 1), lower, { lip: 0.7 });
  P.draw((g) => { g.fillStyle = P2.rgba(P2.shade(lower, -0.3), 0.8); for (let i = 0; i <= 3; i++) g.fillRect(box.x0 + box.w * i / 3 - 0.07, box.y0, 0.14, wallH); g.fillRect(box.x0, box.y0 + wallH - 0.14, box.w, 0.14); });
  P.innerShade(P2.shade(lower, -0.6), { alpha: 0.3, blurPx: 10 });
};
const paintRoof = (col, rows = 4) => (P) => { P.fill(P2.shade(col, -0.1)); P2.scallopTiles(P, P.box, { color: col, rows }); };
const paintWood = (col, step = 0.5) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.1), 0.5); P.felt(0.6);
  P.draw((g) => { g.fillStyle = P2.rgba(P2.shade(col, -0.45), 0.55); for (let x = box.x0 + step; x < box.x1 - 0.1; x += step) g.fillRect(x, box.y0, 0.06, box.h); });
  P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.3, size: 0.03, angle: 1.5 });
};
// 본당·신사 정면: 기둥 사이 칸마다 어두운 개구부(위쪽 절반), 아래는 판벽과 난간.
const paintHall = (wall, post, rail, bays = 5) => (P) => {
  const { box } = P, w = box.w, h = box.h;
  P.gradient(P2.shade(wall, 0.06), P2.shade(wall, -0.1), 0.5); P.felt(0.7);
  P.layer((g) => { for (let i = 0; i < bays; i++) D.rect(g, box.x0 + w * (i + 0.16) / bays, box.y0 + h * 0.5, w * 0.68 / bays, h * 0.34, 0.08); }, P2.shade(C.wood, -0.45), { lip: 0.5 });
  P.layer((g) => { for (let i = 0; i <= bays; i++) g.fillRect(box.x0 + w * i / bays - 0.11, box.y0 - 0.1, 0.22, h + 0.2); g.fillRect(box.x0 - 1, box.y0 + h * 0.88, w + 2, h * 0.14); }, post, { lip: 0.7 });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 + h * 0.4, w + 2, h * 0.06), rail, { lip: 0.7 });
  P.innerShade(P2.shade(wall, -0.6), { alpha: 0.3, blurPx: 10 });
};
// 산: 수목 자국과 드문드문 핀 산벚.
const paintHill = (col) => (P) => {
  const { box, r } = P;
  P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.14), 0.5); P.felt(0.8);
  P.marks('scallop', { color: P2.shade(col, -0.3), alpha: 0.4, size: 0.07 });
  P.layer((g) => { for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(box.x0 + box.w * (0.1 + 0.8 * r()), box.y0 + box.h * (0.25 + 0.4 * r()), box.w * 0.05, box.h * 0.07, 0, 0, 7); g.fill(); } }, C.sakura, { lip: 0.6, depth: 0.7 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.35, blurPx: 10 });
};

// ---- 4. 세계: 여섯 관광지를 손으로 놓고, 나머지를 채운다 ---------------------------------------------------------------
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const LM = Object.fromEntries(PLACES.map((p) => [p.id, { ...p, groups: [] }]));   // 관광지별 클릭 대상
const own = (id, ...hs) => { for (const h of hs.flat()) LM[id].groups.push(h.group); return hs[0]; };
const node = (n, x, z, height, o = {}) => popup(null, null, { node: n, x, z, height, ...o });
const boxAt = (x, z, yaw, dims, paints, seed) => node(boxFold({ ...dims, paper: H.paper, seed, paints: texAll(paints), print: H.cardOpts(x, z) }), x, z, dims.wallH + dims.roofH, { yaw });
const piece = (pp, o) => popup(pp[0], pp[1], o);

// (1) 금각사: 연못 북쪽 돌섬 위의 누각(십자 끼움), 소나무와 석등
{ const p = LM.kinkaku;
  own('kinkaku', piece(kinkakuPiece(), { x: p.x, z: p.z, cross: true, scale: 1.08 }));
  piece(pinePiece(), { x: p.x + 5.2, z: p.z - 0.8, cross: true, scale: 0.9, sway: 0.4 }); piece(pinePiece(), { x: p.x - 5.6, z: p.z + 0.2, cross: true, scale: 0.8, sway: 0.4 });
  piece(K.lantern(), { x: POND.x + 4.6, z: POND.z + 3.6 }); piece(K.rock(), { x: POND.x - 4.4, z: POND.z + 3.9, scale: 0.8 }); bush(POND.x + 0.5, POND.z + 4.9, { scale: 0.8 });
  mark(POND.x, POND.z - 1, 7.6); }
// 가레산스이의 돌
for (const [u, v, s] of [[-2.3, -0.4, 0.75], [0.8, 0.6, 0.55], [2.6, -0.9, 0.65]]) piece(K.rock(), { x: GARDEN.x + u, z: GARDEN.z + v, scale: s });
mark(GARDEN.x, GARDEN.z, 5);
// (2) 아라시야마 대숲: 다섯 가지 인쇄를 찍어 내 오솔길 양쪽에 세운다
{ const prints = Array.from({ length: 5 }, () => { const [pts, paint] = bambooPiece(); return { pts, m: printed(pts, paint, { cross: true }) }; });
  let i = 0;
  for (let z = -12.6; z <= -2.2; z += 2.05) for (let x = -34.2; x <= -25; x += 2.25) {
    const px = x + between(-0.5, 0.5), pz = z + between(-0.45, 0.45);
    if (Math.abs(px - groveLane(pz)) < 1.55) continue;
    const pr = prints[i++ % prints.length];
    own('arashiyama', popup(pr.pts, null, { materials: pr.m, x: px, z: pz, cross: true, scale: between(0.82, 1.08), sway: 0.9 }));
  }
  piece(K.lantern(), { x: groveLane(-0.6) + 1.7, z: -0.4, scale: 0.9 });
  mark(GROVE.x, GROVE.z, 7.4); mark(GROVE.x - 3, GROVE.z, 7.4); }
// (3) 기온: 돌길 서쪽에 늘어선 마치야, 길 건너 찻집, 종이등과 마이코
{ const dims = [{ w: 4.6, d: 3.4, wallH: 3.0, roofH: 1.5 }, { w: 5.2, d: 3.6, wallH: 3.2, roofH: 1.6 }, { w: 4.2, d: 3.2, wallH: 2.9, roofH: 1.4 }];
  [[-8.2, -1, 0.42], [-12.4, -1, 0.5], [-16.4, -1, 0.36], [-13.6, 1, -0.5]].forEach(([z, sd, yaw], i) => {
    const d = dims[i % 3], x = pathX(z) + sd * (d.w / 2 + 2.5);
    own('gion', boxAt(x, z, yaw, d, { front: paintMachiya(i), gable: paintGable(d.wallH, C.wood, C.plaster), roof: paintRoof(C.tile, 4) }, 60 + i * 7)); mark(x, z - 1.4, 3.6);
  });
  own('gion', piece(K.maiko('#3f7f8c', C.gold), { x: pathX(-10.2) - 0.2, z: -10.2, scale: 0.95 }), piece(K.maiko('#b0507a', '#e8d9a8'), { x: pathX(-14.4) + 0.5, z: -14.6, scale: 0.9 }));
  own('gion', piece(K.chochin(), { x: pathX(-10.6) - 2.0, z: -10.4 }), piece(K.chochin(), { x: pathX(-15) + 2.0, z: -15.8 }));
  mark(pathX(-10.2), -10.2, 1.6); mark(pathX(-14.4), -14.6, 1.6); }
// (4) 기요미즈데라: 기둥을 짜 올린 무대(플랫폼), 그 뒤의 본당, 삼층탑, 뒤편의 히가시야마
{ const p = LM.kiyomizu, sx = p.x, sz = p.z + 3.4, yaw = -0.2, SW = 9.6, SD = 3.4, SH = 2.6;
  const lattice = (w, h, shift = 0) => {
    const n = Math.round(w / 1.05), step = (w - 0.22) / n, br = [h * 0.36, h * 0.68];
    const pts = P2.fromDrawing((g) => { D.rect(g, -w / 2, h - 0.22, w, 0.22); for (const b of br) D.rect(g, -w / 2, b, w, 0.16); for (let i = 0; i <= n; i++) D.rect(g, -w / 2 + i * step, 0, 0.22, h); }, { w: w + 0.1, h: h + 0.05, name: 'stage' });
    const holes = [];
    for (let i = 0; i < n; i++) { const a = -w / 2 + i * step + 0.22, b = -w / 2 + (i + 1) * step; for (const [c, d] of [[br[0] + 0.16, br[1]], [br[1] + 0.16, h - 0.22]]) holes.push([[a, c + shift], [b, c + shift], [b, d + shift], [a, d + shift]]); }
    return { pts: pts.map(([x, y]) => [x, Math.min(y, h) + shift]), holes };
  };
  const face = lattice(SW, SH), sup = lattice(SW * 0.92, SH, -SH);
  const stage = platform({ w: SW, d: SD, h: SH, paper: H.paper, seed: 141, facePts: face.pts, supportPts: sup.pts, holes: { face: face.holes, support: sup.holes },
    paints: texAll({ face: paintWood(C.woodLight, 9), deck: paintWood('#a67c56', 0.45), support: paintWood(P2.shade(C.woodLight, -0.12), 9) }), print: H.cardOpts(sx, sz) });
  own('kiyomizu', node(stage, sx, sz, SH, { yaw, level: true }));
  const off = SD + 0.2, hd = { w: 8.4, d: 4.8, wallH: 4.6, roofH: 3.0 };
  own('kiyomizu', boxAt(sx - Math.sin(yaw) * off, sz - Math.cos(yaw) * off, yaw, hd, { front: paintHall(C.woodLight, C.wood, C.vermilionDeep, 5), gable: paintGable(hd.wallH, C.wood, C.woodLight), roof: paintRoof(C.cypress, 6) }, 151));
  own('kiyomizu', piece(pagodaPiece(3, { wood: C.vermilion, plaster: C.plaster, door: C.vermilionDeep, rail: C.gold, roof: C.cypress }), { x: sx + 7.4, z: sz + 0.4, cross: true, scale: 0.78 }));
  piece(sakuraPiece(C.sakura), { x: sx - 7.4, z: sz - 2.2, cross: true, scale: 0.9, sway: 0.6 }); piece(sakuraPiece(C.sakuraPale), { x: sx + 4.6, z: sz + 3.6, cross: true, scale: 0.7, sway: 0.6 });
  H.stack(sx + 6, sz - 10.5, [0, 1, 2, 3, 4].map((k) => ({ pts: P2.roughen(P2.shape.hill(rnd, { w: 18 - k * 2, h: 9 - k * 1.5, bumps: 2 }), rnd), paint: tex(paintHill(P2.shade(C.hill, -0.2 + k * 0.1))), d: k * 1.05, dx: (k - 2) * 1.1 })));
  mark(sx, sz - 3, 8.4); mark(sx + 7.4, sz + 0.4, 3); mark(sx + 6, sz - 10, 9); }
// (5) 후시미 이나리: 돌길을 따라 선 붉은 도리이 터널, 입구의 여우 석상, 주홍빛 신전
{ const pts = toriiPts(), prints = [C.vermilion, P2.shade(C.vermilion, -0.06), P2.shade(C.vermilion, 0.06)].map((t) => printed(pts, paintTorii(t), { holes: TORII_HOLES }));
  let i = 0;
  for (let z = 4.6; z >= -3.4; z -= 0.98) { const x = pathX(z), yaw = Math.atan2(pathX(z + 0.4) - pathX(z - 0.4), 0.8);
    own('fushimi', popup(pts, null, { materials: prints[i++ % 3], holes: TORII_HOLES, x, z, yaw, scale: 0.96 })); }
  own('fushimi', piece(K.fox(), { x: pathX(5.8) - 2.5, z: 5.7, scale: 0.9 }), piece(K.fox(), { x: pathX(5.8) + 2.5, z: 5.9, scale: 0.9 }));
  const hx = pathX(-4.6) + 5.2, hz = -5.2, hd = { w: 5.0, d: 3.6, wallH: 2.9, roofH: 2.0 };
  own('fushimi', boxAt(hx, hz, -0.45, hd, { front: paintHall(C.plaster, C.vermilion, C.gold, 3), gable: paintGable(hd.wallH, C.vermilion, C.plaster), roof: paintRoof(C.cypress, 5) }, 171));
  piece(K.lantern(), { x: pathX(-3.6) + 2.2, z: -2.4, scale: 0.9 });
  mark(hx, hz - 1, 4.2); for (let z = 6; z >= -4; z -= 2) mark(pathX(z), z, 3.3); }
// (6) 도지: 오층탑(십자 끼움)과 곁의 소나무, 석등
{ const p = LM.toji;
  own('toji', piece(pagodaPiece(5, { wood: C.wood, plaster: C.plaster, door: P2.shade(C.wood, -0.4), rail: C.vermilion, roof: C.tile }), { x: p.x, z: p.z, cross: true }));
  piece(pinePiece(), { x: p.x + 4.4, z: p.z - 2.2, cross: true, scale: 0.85, sway: 0.4 }); piece(K.lantern(), { x: p.x + 3.4, z: p.z + 2.2 }); bush(p.x - 4.2, p.z + 2.4, { scale: 0.75, flower: '#f1e6ee' });
  mark(p.x, p.z, 4.6); }
// 가모강: 물가의 백로와 창포
for (const [z, sd, s] of [[-7.5, 1, 1], [1.5, -1, 0.85]]) piece(K.heron(), { x: riverX(z) + sd * 1.9, z, scale: s, yaw: sd * 0.3 });
for (const [z, sd] of [[-12, 1], [-1.5, -1], [4.5, 1], [-20, -1]]) { const x = riverX(z) + sd * 3.7; piece(K.iris(), { x, z, scale: 0.8, sway: 0.6 }); mark(x, z, 1.4); }
// 북쪽 끝의 기타야마 산줄기(겹친 카드)
{ const far = H.groundAt(0, 0.9) || { z: -34 };
  for (const [x, w, col] of [[-33, 20, C.hill], [-9, 18, C.hillB], [13, 19, C.hill], [37, 18, C.hillB]]) {
    H.stack(x, far.z + 1.5, [0, 1, 2, 3, 4].map((k) => ({ pts: P2.roughen(P2.shape.hill(rnd, { w: w - k * 2, h: 10 - k * 1.6, bumps: 2 }), rnd), paint: tex(paintHill(P2.shade(col, -0.22 + k * 0.1))), d: k * 1.1, dx: (k - 2) * 1.2 })));
    mark(x, far.z + 2, w * 0.5); } }

// 겹겹이 세운 이끼 언덕: 뒤가 가장 높고 어둡고, 앞으로 올수록 낮고 밝다(한 경첩 위의 네 장)
for (const [x, z, w, col] of [[3.2, 2.2, 6.4, C.hillB], [-18.6, -6.4, 5, C.hill], [24.6, 0.6, 6.4, C.hillB], [10, -23.8, 7, C.hill], [-3.4, -21.6, 4.8, C.hillB]]) {
  const layers = [0, 1, 2, 3].map((k) => ({ pts: P2.roughen(P2.shape.mound(rnd, { w: w * (1 - k * 0.13), h: w * 0.62 * (1 - k * 0.2), lobes: 3, depth: 0.1 }), rnd).map(([px, py]) => [px + (k - 1.5) * w * 0.09, py]), paint: tex(paintHill(P2.shade(col, -0.2 + k * 0.11))), z: k * 0.55 }));
  popup(null, null, { node: layeredCard(layers, H.cardOpts(x, z)), height: w * 0.62, x, z }); mark(x, z, w * 0.62);
}
// 채우기: 느린 노이즈가 숲(벚나무·소나무), 무리(철쭉·바위·석등·풀), 빈터를 정한다. 관광지 앞쪽은 낮은 것만 둔다.
rnd = P2.rng(202);
const free = (x, z, m = 0) => Math.abs(x - riverX(z)) > 3.7 + m && Math.abs(x - pathX(z)) > 2.1 + m && !inPond(x, z, 1.25) && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const inFront = (x, z) => PLACES.some((p) => z > p.z - 0.5 && z < p.z + 9 && Math.abs(x - p.x) < (p.id === 'gion' ? 8.5 : 5.5));
const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]);
const SAK = [C.sakura, C.sakuraPale, C.sakura, '#f3c3cc', C.sakuraPale].map((c) => { const [pts, paint] = sakuraPiece(c); return { pts, m: printed(pts, paint, { cross: true }) }; });
const PIN = [0, 1, 2].map(() => { const [pts, paint] = pinePiece(); return { pts, m: printed(pts, paint, { cross: true }) }; });
const PROP = {};                                                       // 풀·붓꽃·바위·석등도 몇 벌만 인쇄해 여러 번 쓴다
for (const [k, n] of [['tuft', 6], ['iris', 5], ['rock', 6], ['lantern', 2]]) PROP[k] = Array.from({ length: n }, () => { const [pts, paint] = K[k](); return { pts, m: printed(pts, paint) }; });
const prop = (k, o) => { const t = PROP[k][Math.floor(rnd() * PROP[k].length)]; return popup(t.pts, null, { materials: t.m, ...o }); };
const GS = TALL ? 4.3 : 3.3, GS2 = TALL ? 4.4 : 2.1;                      // 휴대폰은 조각 수를 줄여 가볍게
const trees = [], placed = [], bushes = [];
let lanterns = 0;
for (let gz = TALL ? -84 : -46; gz <= (TALL ? 56 : 16); gz += GS) for (let gx = -48; gx <= 48; gx += GS) {
  rnd = P2.rng(cellSeed(gx, gz, 19));
  const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
  if (!H.inFrame(x, z, 0.34, 4) || l < 0.27 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
  placed.push([x, z]);
  if (l > 0.4 && free(x, z, 1.2) && !inFront(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > (TALL ? 6.4 : 4.3))) {
    trees.push([x, z]);
    const t = rnd() < 0.68 ? SAK[Math.floor(rnd() * SAK.length)] : PIN[Math.floor(rnd() * PIN.length)];
    popup(t.pts, null, { materials: t.m, x, z, cross: true, scale: 0.85 + rnd() * 0.35, sway: 0.7 });
  } else if (free(x, z, 0.9) && (!TALL || Math.abs(z + 8) < 16 || rnd() < 0.4)) {
    const kinds = ['bush', 'rock', 'tuft', 'iris', 'tuft', 'bush', 'lantern'].sort(() => rnd() - 0.5).slice(0, 3 + Math.floor(rnd() * 2));
    clusterLayout(x, z, { n: kinds.length, size: 5.2, seed: cellSeed(gx, gz, 5) & 1023 }).forEach((c, i) => {
      if (!free(c.x, c.z, 0.2)) return;
      const k = kinds[i];
      if (k === 'bush') { bush(c.x, c.z, { scale: c.scale * 0.95, flower: rnd() < 0.7 ? C.azalea : '#f1e6ee' }); bushes.push([c.x, c.z]); return; }
      if (k === 'lantern' && lanterns++ > 5) return;
      prop(k, { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * (k === 'lantern' ? 0.9 : 0.8), sway: k === 'tuft' || k === 'iris' ? 0.6 : 0 });
    });
  }
}
for (let gz = TALL ? -70 : -30; gz <= (TALL ? 48 : 12); gz += GS2) for (let gx = -40; gx <= 40; gx += GS2) {   // 무리 사이의 낮은 풀과 돌
  rnd = P2.rng(cellSeed(gx, gz, 69));
  const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6;
  if (!H.inFrame(x, z, 0.1, 1) || lush(x, z) < 0.3 || !free(x, z, 0.3) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.9)) continue;
  placed.push([x, z]);
  const k = ['tuft', 'iris', 'tuft', 'rock'][Math.floor(rnd() * 4)];
  prop(k, { x, z, yaw: (rnd() - 0.5) * 0.6, scale: 0.5 + rnd() * 0.2, sway: k === 'rock' ? 0 : 0.6 });
}
rnd = P2.rng(303);                                                     // 아래 가장자리에 걸치는 크고 흐린 벚나무: 미니어처 느낌
for (const [sxn, dz, s] of [[-1.05, 5.4, 2.0], [-0.42, 7.2, 1.7], [1.06, 6.6, 2.1], [0.36, 8.4, 1.5]]) {
  const p = H.groundAt(sxn, -1); if (!p) continue;
  const t = SAK[Math.floor(rnd() * SAK.length)];
  popup(t.pts, null, { materials: t.m, x: p.x, z: p.z + dz, cross: true, scale: s, sway: 0.6 });
}

// ---- 5. 살아 있는 봄: 흩날리는 벚꽃잎, 새 무리, 철쭉의 나비, 구름 그림자 -------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.94, 0.34] });
life.fallers({ count: 80, cut: 'petal', colors: [C.sakuraPale, C.sakura, '#f6cdd4', C.sakuraDeep], size: [0.16, 0.24], land: 9 });
life.flock({ size: 5, height: 3.6, colors: ['#f6f1e6', '#e9e2d4'] });
life.flyers({ count: 8, colors: ['#fff6e0', '#f6d46a', '#f2a0b4'], anchors: bushes.slice(0, 8), roam: 1.4 });
life.cloudShadows({ count: 3 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

// ---- 6. 펼치기, 카메라, 클릭 ------------------------------------------------------------------------------------------
const HOME = H.target.clone(), DIST0 = H.view.dist, goal = HOME.clone();
let goalDist = DIST0, isOpen = false, clock = 0;
const timers = [], idOf = new Map();
for (const p of Object.values(LM)) for (const g of p.groups) idOf.set(g, p.id);
// 순차 펼침: 먼저 풀과 돌이 가운데서 바깥으로 번지고, 이어 나무와 산이 서고, 마지막으로 관광지가 번호 순서대로 하나씩 일어선다.
function openSeq() {
  const count = {}, first = {};
  for (const h of H.hinges) {
    const id = idOf.get(h.group), dist = Math.hypot(h.x - HOME.x, h.z - HOME.z);
    let d;
    if (id) { const n = (count[id] = (count[id] || 0) + 1) - 1; d = 2.9 + (LM[id].no - 1) * 0.78 + Math.min(0.6, n * 0.045); first[id] = Math.min(first[id] ?? 99, d); }
    else if (h.size > 0.45) d = 1.15 + dist * 0.032 + h.jit;          // 나무, 산, 언덕
    else d = 0.15 + dist * 0.03 + h.jit;                                 // 풀, 돌, 석등, 철쭉
    H.fold(h, true, d);
  }
  for (const id in first) timers.push({ t: clock + first[id] + 0.5, fn: () => ui.onRise?.(id) });
  isOpen = true; ui.onOpen?.(true);
}
function closeAll() { timers.length = 0; window.__papercraft.setOpen(false); isOpen = false; ui.onOpen?.(false); }
H.cue(0.45, openSeq);
H.onRestart(() => { timers.length = 0; isOpen = false; });
H.onStep((t, dt) => {
  clock = t;
  for (const e of timers) if (!e.done && t >= e.t) { e.done = true; e.fn(); }
  const k = 1 - Math.exp(-dt * 3.2);                                   // 고른 관광지 쪽으로 부드럽게 다가간다(렌즈 초점도 따라간다)
  H.target.lerp(goal, k); H.view.dist += (goalDist - H.view.dist) * k;
});
const ui = {
  places: PLACES,
  /** 관광지로 다가가기(null: 전체 보기). panelSide: 설명 패널이 가리는 쪽만큼 비켜서 잡는다. */
  focus(id, shift = [0, 0], amount = 0.62, dist = 54) {
    const p = id && LM[id];
    if (!p) { goal.copy(HOME); goalDist = DIST0; return; }
    goal.copy(HOME).lerp(new V3(p.x, 1.5 + p.y * 0.25, p.z), amount); goal.x += shift[0]; goal.z += shift[1]; goalDist = dist;
  },
  /** 관광지 핀의 화면 좌표(px, 캔버스 기준). */
  screenOf(id) {
    const p = LM[id], r = H.renderer.domElement.getBoundingClientRect(), v = new V3(p.x, p.y, p.z).project(H.camera);
    return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height, visible: v.z < 1 };
  },
  /** 화면 좌표에서 누른 관광지 id(없으면 null): 종이 조각을 직접 맞혔는지 본다. */
  pick(clientX, clientY) {
    const r = H.renderer.domElement.getBoundingClientRect(), ray = new H.THREE.Raycaster();
    ray.setFromCamera(new H.THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), H.camera);
    let best = null, bd = Infinity;
    for (const p of Object.values(LM)) { const hit = ray.intersectObjects(p.groups, true)[0]; if (hit && hit.distance < bd) { bd = hit.distance; best = p.id; } }
    return best;
  },
  toggleFold() { if (isOpen) closeAll(); else openSeq(); return isOpen; },
  get open() { return isOpen; },
  canvas: H.renderer.domElement,
  onOpen: null,
  onRise: null,   // 관광지 하나가 일어섰을 때(id)
};
window.kyoto = ui;
H.start();
window.dispatchEvent(new CustomEvent('kyoto-ready'));
