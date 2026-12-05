// La Casa Be Fit: casita de caricatura sobre una isla nevada flotante.
import * as THREE from 'three';
import { C, T, G, toon, canvas, sparkleTex, dotTex, fitText, SERIF, oroCanvas } from './toon.js';
import { buildRoom, buildFoyer, ROOM } from './rooms.js';

const CW = 1.2, PADX = 0.5, PADB = 0.32, PADT = 0.45, WALL = 0.14, DH = 2.2, WIN_W = 0.74, WIN_H = 0.9;
// puertitas marfil y champaña con filo dorado; solo la 4 y la 10 en rojo (el "uno que otro detalle rojo")
const SHUT = [C.white, C.butter, C.white, C.wine, C.butter, C.white];
const SHUT_HEX = ['#FFFDF9', '#F4EAD2', '#FFFDF9', '#A3192D', '#F4EAD2', '#FFFDF9'];

function arch(cx, by, w, h, P = new THREE.Shape()) {
  P.moveTo(cx - w / 2, by); P.lineTo(cx + w / 2, by); P.lineTo(cx + w / 2, by + h - w / 2);
  P.absarc(cx, by + h - w / 2, w / 2, 0, Math.PI, false); P.lineTo(cx - w / 2, by); return P;
}
const stripeTex = (a, b, rep = 4) => { const t = canvas(128, 128, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 32, 0); x.lineTo(i * 64 + 32 + 128, h); x.lineTo(i * 64 + 128, h); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, rep); return t; };

function shutterTex(n, bg) {
  return canvas(256, 312, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    // tablero con filo de oro, como puerta de calendario de adviento
    const oro = oroCanvas(x, 0, 0, w, h);
    x.strokeStyle = oro; x.lineWidth = 6; x.strokeRect(14, 14, w - 28, h - 28);
    x.strokeStyle = bg === '#A3192D' ? 'rgba(255,240,210,.4)' : 'rgba(176,138,64,.35)'; x.lineWidth = 2; x.strokeRect(26, 26, w - 52, h - 52);
    x.fillStyle = '#FFFDF9'; x.beginPath(); x.arc(w / 2, h * 0.54, 66, 0, 7); x.fill();
    x.strokeStyle = oro; x.lineWidth = 5; x.stroke();
    fitText(x, String(n), w / 2, h * 0.54 + 30, 96, { size: 84, weight: 600, family: '"Cinzel", Georgia, serif', color: oroCanvas(x, w / 2 - 50, h * 0.54 - 40, w / 2 + 50, h * 0.54 + 40) });
    // ramita dorada con una bolita roja arriba
    x.fillStyle = oro; [[-1], [1]].forEach(([d]) => { x.beginPath(); x.ellipse(w / 2 + d * 12, 58, 13, 7, d * 0.5, 0, 7); x.fill(); });
    x.fillStyle = bg === '#A3192D' ? '#FFFDF9' : '#A3192D'; x.beginPath(); x.arc(w / 2, 58, 6, 0, 7); x.fill();
  });
}

function tree(s, col = C.mintD) {
  const g = new THREE.Group();
  g.add(T(G.cyl(0.08, 0.1, 0.3, 12), C.woodD, { at: [0, 0.15, 0] }));
  const tiers = [[0.75, 0.9, 0.7], [0.6, 0.8, 1.15], [0.43, 0.65, 1.55]];
  const orn = [C.wine, C.gold, C.white, C.gold, C.gold];
  tiers.forEach(([r, h, y], i) => {
    g.add(T(G.cone(r, h, 22), i % 2 ? C.mintD : col, { at: [0, y, 0], outline: 0.025 }));
    g.add(T(G.cone(r * 0.55, h * 0.35, 22), C.white, { at: [0, y + h * 0.33, 0], outline: 0.015 }));
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + i; g.add(T(G.sph(0.06, 12, 10), orn[(k + i) % 5], { at: [Math.cos(a) * r * 0.78, y - h * 0.32, Math.sin(a) * r * 0.78], outline: 0.01, mat: { emissive: orn[(k + i) % 5], emissiveIntensity: 0.3 } })); }
  });
  const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.07 : 0.16, a = Math.PI / 2 + k * Math.PI / 5; k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(st, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); sg.center();
  const star = T(sg, C.gold, { at: [0, 1.98, 0], mat: { emissive: C.gold, emissiveIntensity: 0.6 } }); g.add(star); g.userData.star = star;
  g.scale.setScalar(s); return g;
}

function snowman() {
  const g = new THREE.Group();
  g.add(T(G.sph(0.34, 28, 22), C.white, { at: [0, 0.3, 0] }));
  g.add(T(G.sph(0.25, 28, 22), C.white, { at: [0, 0.75, 0] }));
  g.add(T(G.sph(0.19, 28, 22), C.white, { at: [0, 1.1, 0] }));
  g.add(T(G.cone(0.035, 0.18, 14), C.orange, { at: [0, 1.1, 0.25], rot: [Math.PI / 2, 0, 0] }));
  [-1, 1].forEach(s => g.add(T(G.sph(0.028, 12, 10), C.ink, { at: [s * 0.07, 1.16, 0.17], outline: 0 })));
  [-1, 1].forEach(s => g.add(T(G.sph(0.03, 12, 10), 0xeea39a, { at: [s * 0.12, 1.08, 0.15], scale: [1, 0.6, 0.4], outline: 0 })));
  g.add(T(G.tor(0.045, 0.012, 8, 16, Math.PI), C.ink, { at: [0, 1.05, 0.18], rot: [0, 0, Math.PI], outline: 0 }));
  g.add(T(G.tor(0.2, 0.06, 12, 28), C.wine, { at: [0, 0.94, 0], rot: [Math.PI / 2, 0, 0] }));
  g.add(T(G.rbox(0.1, 0.28, 0.04, 0.02), C.wine, { at: [0.12, 0.8, 0.18], rot: [0.2, 0, 0.2] }));
  g.add(T(G.cyl(0.18, 0.18, 0.04), C.night, { at: [0, 1.27, 0] }));
  g.add(T(G.cyl(0.12, 0.12, 0.2), C.night, { at: [0, 1.38, 0] })); g.add(T(G.cyl(0.125, 0.125, 0.05), C.wine, { at: [0, 1.31, 0] }));
  [0.55, 0.75, 0.32].forEach(y => g.add(T(G.sph(0.03, 10, 8), C.night, { at: [0, y, y > 0.6 ? 0.24 : 0.33], outline: 0 })));
  [-1, 1].forEach(s => g.add(T(G.cyl(0.015, 0.015, 0.45, 6), C.woodD, { at: [s * 0.38, 0.85, 0], rot: [0, 0, s * 1.0], outline: 0.008 })));
  return g;
}

function candyCane(h = 0.7) {
  const g = new THREE.Group(); const tex = stripeTex('#FFFDF9', '#A3192D', 3);
  g.add(T(G.cyl(0.045, 0.045, h, 16), C.white, { at: [0, h / 2, 0], mat: { map: tex } }));
  g.add(T(G.tor(0.11, 0.045, 12, 20, Math.PI), C.white, { at: [0.11, h, 0], mat: { map: stripeTex('#FFFDF9', '#A3192D', 1) } }));
  return g;
}

function gift(col, rib, s) {
  const g = new THREE.Group(); g.add(T(G.rbox(0.36, 0.3, 0.36, 0.03), col, { at: [0, 0.15, 0] }));
  g.add(T(G.rbox(0.08, 0.305, 0.365, 0.01), rib, { at: [0, 0.15, 0] })); g.add(T(G.rbox(0.365, 0.305, 0.08, 0.01), rib, { at: [0, 0.15, 0] }));
  [-1, 1].forEach(k => g.add(T(G.tor(0.07, 0.025), rib, { at: [k * 0.06, 0.34, 0], rot: [0, 0, k * 0.6] })));
  g.scale.setScalar(s); return g;
}

function lamp() {
  const g = new THREE.Group();
  g.add(T(G.cyl(0.04, 0.06, 1.3, 12), C.night, { at: [0, 0.65, 0] }));
  g.add(T(G.rbox(0.22, 0.26, 0.22, 0.04), C.night, { at: [0, 1.42, 0] }));
  const b = new THREE.Mesh(G.sph(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe2a8 })); b.position.set(0, 1.42, 0); g.add(b);
  g.add(T(G.cone(0.18, 0.14, 4), C.night, { at: [0, 1.62, 0], rot: [0, Math.PI / 4, 0] }));
  g.add(T(G.tor(0.1, 0.03, 8, 20), C.gold, { at: [0, 1.05, 0.05] }));
  g.add(T(G.tor(0.035, 0.014), C.wine, { at: [0.05, 0.95, 0.12], rot: [0, 0, 0.6] }));
  const pl = new THREE.PointLight(0xffc98a, 2.2, 4.5, 2); pl.position.set(0, 1.42, 0.2); g.add(pl);
  return g;
}

export function buildWorld(scene, data) {
  const world = new THREE.Group(); scene.add(world);
  const n = data.windows.length, cols = 3, rows = Math.ceil((n + 1) / cols);
  const W = cols * CW + 2 * PADX, H = rows * CW + PADB + PADT, roofH = W * 0.4;
  const cellX = c => -W / 2 + PADX + CW / 2 + c * CW, cellY = r => PADB + CW / 2 + (rows - 1 - r) * CW;
  const doorC = 1, doorX = cellX(doorC), doorW = 0.84, doorH = 1.16, doorB = 0.06;
  const house = new THREE.Group(); world.add(house);

  // --- suelo nevado (ya no flota): un campo amplio que se pierde en la niebla
  const isl = new THREE.Group(); world.add(isl);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), toon(0xeef2f7)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; isl.add(ground);
  // lomitas de nieve y bosque lejano
  for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.95 + i / 13 * Math.PI * 0.9, r = 20 + (i % 3) * 5; isl.add(T(G.sph(4 + (i % 4), 24, 16), 0xe4e9f0, { at: [Math.cos(a) * r, -1.6, Math.sin(a) * r], scale: [1.6, 0.55, 1.2], outline: 0, shadow: false })); }
  for (let i = 0; i < 70; i++) { const a = -Math.PI * 0.98 + Math.random() * Math.PI * 0.96, r = 17 + Math.random() * 20, sc = 1.1 + Math.random() * 1.6;
    const t = new THREE.Group(); t.add(new THREE.Mesh(G.cone(0.9, 2.6, 10), toon(C.pineD))); t.children[0].position.y = 1.3; const cap = new THREE.Mesh(G.cone(0.3, 0.55, 10), toon(0xeef2f7)); cap.position.y = 2.38; t.add(cap);
    t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); t.scale.setScalar(sc); isl.add(t); }
  // camino de piedras
  for (let i = 0; i < 5; i++) isl.add(T(G.cyl(0.24 - i * 0.01, 0.24, 0.05, 20), i % 2 ? C.lilacD : C.cream, { at: [doorX + Math.sin(i) * 0.15, 0.025, 0.75 + i * 0.6], outline: 0.012 }));

  // --- fachada con huecos arqueados
  const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (r === rows - 1 && c === doorC) continue; cells.push({ c, r, cx: cellX(c), cy: cellY(r) + 0.03 }); }
  const wins = cells.slice(0, n);
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.lineTo(-W / 2, 0);
  wins.forEach(w => sh.holes.push(arch(w.cx, w.cy - WIN_H / 2, WIN_W, WIN_H, new THREE.Path())));
  sh.holes.push(arch(doorX, doorB, doorW, doorH, new THREE.Path()));
  const fg = new THREE.ExtrudeGeometry(sh, { depth: WALL, bevelEnabled: false, curveSegments: 16 }); fg.translate(0, 0, -WALL / 2);
  house.add(T(fg, C.pink, { outline: 0.03 }));
  [-1, 1].forEach(s => house.add(T(G.rbox(WALL, H, DH, 0.03), C.pinkD, { at: [s * (W / 2 - WALL / 2), H / 2, -DH / 2], outline: 0.03 })));
  house.add(T(G.rbox(W, H, WALL, 0.03), C.pinkD, { at: [0, H / 2, -DH + WALL / 2], outline: 0.03 }));
  // pisos: molduras festoneadas
  for (let r = 1; r < rows; r++) { const y = PADB + r * CW - 0.02; house.add(T(G.rbox(W + 0.06, 0.07, 0.12, 0.03), C.white, { at: [0, y, 0.09], outline: 0.012 }));
    for (let i = 0; i < 15; i++) house.add(T(G.sph(0.06, 12, 8), C.white, { at: [-W / 2 + 0.16 + i * (W - 0.32) / 14, y - 0.04, 0.1], scale: [1, 0.8, 0.5], outline: 0.01 })); }
  house.add(T(G.rbox(W + 0.14, 0.18, 0.24, 0.05), C.lilacD, { at: [0, 0.09, 0.06], outline: 0.02 }));
  // columnas de oro (antes bastón de caramelo)
  [-1, 1].forEach(s => house.add(T(G.cyl(0.11, 0.11, H, 24), C.gold, { at: [s * (W / 2 + 0.02), H / 2, 0.1], outline: 0.02 })));

  // --- techo
  const ov = 0.35, L = Math.hypot(W / 2 + ov, roofH), ang = Math.atan2(roofH, W / 2 + ov);
  const gable = new THREE.Shape(); gable.moveTo(-W / 2, 0); gable.lineTo(W / 2, 0); gable.lineTo(0, roofH * 0.92); gable.lineTo(-W / 2, 0);
  const gg = new THREE.ExtrudeGeometry(gable, { depth: DH, bevelEnabled: false }); gg.translate(0, H, -DH + WALL / 2);
  house.add(T(gg, C.pink, { outline: 0.03 }));
  [-1, 1].forEach(s => {
    const slab = T(G.rbox(L + 0.2, 0.2, DH + 0.7, 0.07), C.gold, { outline: 0.03 });
    slab.position.set(s * (W / 2 + ov) / 2 - s * Math.sin(ang) * 0.1, H + roofH / 2 + Math.cos(ang) * 0.1, -DH / 2 + 0.25); slab.rotation.z = -s * ang; house.add(slab);
    const snowS = T(G.rbox(L + 0.1, 0.14, DH + 0.72, 0.07), C.white, { outline: 0.03 });
    snowS.position.set(s * (W / 2 + ov) / 2 - s * Math.sin(ang) * 0.24, H + roofH / 2 + Math.cos(ang) * 0.24, -DH / 2 + 0.25); snowS.rotation.z = -s * ang; house.add(snowS);
    // goteo de nieve por el borde del techo
    for (let i = 0; i < 9; i++) {
      const p = (i + 0.5) / 9, x = s * (W / 2 + ov + 0.05) * (1 - p), y = H + roofH * p + 0.1, l = 0.08 + ((i * 13 + (s > 0 ? 5 : 0)) % 5) * 0.045;
      house.add(T(G.cap(0.055, l, 6), C.white, { at: [x, y - l / 2 - 0.02, DH * 0 + 0.6], outline: 0.012 }));
    }
  });
  for (let i = 0; i < 16; i++) { const x = -W / 2 - 0.25 + i * (W + 0.5) / 15, l = 0.06 + (i * 7 % 5) * 0.04; house.add(T(G.cap(0.06, l, 6), C.white, { at: [x, H + 0.05 - l / 2, 0.58], outline: 0.012 })); }
  // letrero redondo
  const sr = 0.5;
  const sign = new THREE.Group(); sign.add(T(G.cyl(sr + 0.06, sr + 0.06, 0.08, 48), C.gold, { rot: [Math.PI / 2, 0, 0] }));
  const st = canvas(512, 512, (x) => { x.fillStyle = '#FFFDF9'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill(); x.strokeStyle = oroCanvas(x, 0, 0, 512, 512); x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 236, 0, 7); x.stroke();
    if (data.logo) x.drawImage(data.logo, 256 - 165, 256 - 165, 330, 330); });
  const sp = new THREE.Mesh(new THREE.CircleGeometry(sr, 48), new THREE.MeshToonMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.2 })); sp.position.z = 0.042; sign.add(sp);
  sign.position.set(0, H + roofH * 0.38, WALL / 2 + 0.06); house.add(sign);
  // el durazno brilla suavecito
  sp.material.emissiveIntensity = 0.18;
  const signGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xffd98a, transparent: true, opacity: 0.2, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  signGlow.scale.set(1.7, 1.7, 1); signGlow.position.set(0, H + roofH * 0.38, WALL / 2 + 0.02); house.add(signGlow);
  // chimenea + humo
  const chX = W * 0.25, chY = H + roofH * 0.55;
  house.add(T(G.rbox(0.42, 0.9, 0.42, 0.05), C.pinkD, { at: [chX, chY, -DH * 0.45], outline: 0.025 }));
  house.add(T(G.rbox(0.52, 0.14, 0.52, 0.06), C.white, { at: [chX, chY + 0.48, -DH * 0.45], outline: 0.02 }));
  const smoke = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(G.sph(0.14, 16, 12), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: null, transparent: true, opacity: 0.8 })); m.userData.ph = i / 6; world.add(m); smoke.push(m); }

  // --- foquitos colgantes (catenaria)
  const bulbs = [], bulbCols = [0xffd27a, 0xfff2d0, 0xffe7b0, 0xfff8ea, 0xffe2a0]; // solo luz cálida, sin colores
  const wire = (a, b, k) => { for (let i = 0; i <= k; i++) { const p = i / k, x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * 0.12, z = a.z; const col = bulbCols[(bulbs.length) % 5];
      const bm = new THREE.Mesh(G.sph(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: col })); bm.position.set(x, y, z); bm.userData.base = new THREE.Color(col); bm.userData.ph = bulbs.length * 0.7; house.add(bm); bulbs.push(bm); } };
  const eave = H + 0.02, ez = 0.62;
  for (let i = 0; i < 4; i++) wire({ x: -W / 2 - 0.3 + i * (W + 0.6) / 4, y: eave }, { x: -W / 2 - 0.3 + (i + 1) * (W + 0.6) / 4, y: eave, z: ez }, 5), bulbs.slice(-6).forEach(b => b.position.z = ez);
  [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) { const p0 = i / 3, p1 = (i + 1) / 3; wire({ x: s * (W / 2 + ov) * (1 - p0), y: H + roofH * p0 + 0.02 }, { x: s * (W / 2 + ov) * (1 - p1), y: H + roofH * p1 + 0.02 }, 5); bulbs.slice(-6).forEach(b => b.position.z = ez); } });

  // --- ventanas
  const frameMat = toon(C.white);
  const frame = (cx, by, w, h) => { const o = arch(cx, by - 0.06, w + 0.16, h + 0.14); o.holes.push(arch(cx, by, w, h, new THREE.Path()));
    const geo = new THREE.ExtrudeGeometry(o, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 16 }); const m = T(geo, frameMat, { outline: 0.012 }); m.position.z = WALL / 2; house.add(m); };
  wins.forEach((w, i) => {
    frame(w.cx, w.cy - WIN_H / 2, WIN_W, WIN_H);
    // jardinera con flores
    const pb = T(G.rbox(0.86, 0.13, 0.18, 0.04), C.white, { at: [w.cx, w.cy - WIN_H / 2 - 0.1, 0.17], outline: 0.012 }); house.add(pb);
    for (let k = 0; k < 7; k++) house.add(T(G.sph(0.045, 10, 8), [C.mintD, C.rose, C.mintD, C.gold][k % 4], { at: [w.cx - 0.33 + k * 0.11, w.cy - WIN_H / 2 - 0.02 + (k % 2) * 0.025, 0.2], outline: 0.008 }));
    // cuarto
    const room = buildRoom(data.windows[i].room, data.windows[i].info || {}); room.position.set(w.cx, w.cy + 0.02, -WALL / 2); room.visible = false; house.add(room); w.room = room;
    // puertitas
    const tex = shutterTex(i + 1, SHUT_HEX[i % 6]); const side = toon(SHUT[i % 6]);
    const mk = (off, dir) => { const geo = new THREE.BoxGeometry(WIN_W / 2, WIN_H, 0.05), uv = geo.attributes.uv; for (let v = 16; v < 20; v++) uv.setX(v, uv.getX(v) * 0.5 + off); geo.translate(dir * WIN_W / 4, 0, 0);
      const m = new THREE.Mesh(geo, [side, side, side, side, toon(0xffffff, { map: tex }), side]); m.castShadow = true; m.userData.win = i;
      const p = new THREE.Group(); p.position.set(w.cx - dir * WIN_W / 2, w.cy, -WALL / 2 - 0.03); p.add(m); house.add(p); return p; };
    w.L = mk(0, 1); w.R = mk(0.5, -1); w.open = 0; w.i = i;
    // zona de toque (invisible) frente a la ventana
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(WIN_W + 0.2, WIN_H + 0.3), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(w.cx, w.cy, WALL / 2 + 0.1); hit.userData.win = i; house.add(hit); w.hit = hit;
  });

  // celdas sin ventana (con las 12 de la alumna la planta baja queda solo con la puerta): una corona de oro en cada una
  cells.slice(n).forEach(c => {
    const wr = new THREE.Group(); wr.add(T(G.tor(0.24, 0.07, 14, 40), C.gold, { outline: 0.014 }));
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; wr.add(T(G.sph(0.04, 10, 8), C.white, { at: [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.06], outline: 0.006 })); }
    [-1, 1].forEach(s => wr.add(T(G.tor(0.07, 0.026), C.wine, { at: [s * 0.055, -0.24, 0.08], rot: [0, 0, s * 0.6], outline: 0.008 })));
    wr.position.set(c.cx, c.cy, WALL / 2 + 0.04); house.add(wr);
  });

  // --- puerta, toldo y recibidor
  frame(doorX, doorB, doorW, doorH);
  const dg = new THREE.BoxGeometry(doorW, doorH, 0.06); dg.translate(doorW / 2, doorH / 2, 0);
  const door = new THREE.Mesh(dg, toon(C.wine, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); door.castShadow = true;
  const pivot = new THREE.Group(); pivot.position.set(doorX - doorW / 2, doorB, -WALL / 2 - 0.035); pivot.add(door); house.add(pivot);
  // corona de oro con bolitas blancas y moño rojo
  const wreath = new THREE.Group(); wreath.add(T(G.tor(0.17, 0.05, 14, 40), C.gold, { outline: 0.012 }));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; wreath.add(T(G.sph(0.03, 10, 8), C.white, { at: [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.05], outline: 0.006 })); }
  [-1, 1].forEach(s => wreath.add(T(G.tor(0.05, 0.02), C.wine, { at: [s * 0.04, -0.17, 0.06], rot: [0, 0, s * 0.6], outline: 0.008 })));
  wreath.position.set(doorW / 2, doorH * 0.62, 0.07); door.add(wreath);
  door.add(T(G.sph(0.04, 14, 10), C.gold, { at: [doorW * 0.84, doorH * 0.42, 0.06] }));
  door.userData.door = true; wreath.traverse(o => o.userData.door = true);
  const steps = [T(G.rbox(1.2, 0.08, 0.5, 0.03), C.white, { at: [doorX, 0.04, 0.35], outline: 0.012 }), T(G.rbox(1.0, 0.08, 0.3, 0.03), C.lilacD, { at: [doorX, 0.12, 0.25], outline: 0.012 })]; steps.forEach(s => house.add(s));
  const aw = new THREE.CylinderGeometry(0.3, 0.3, 1.1, 24, 1, true, 0, Math.PI); aw.rotateZ(Math.PI / 2);
  const awTex = canvas(256, 64, (x, w, h) => { const oro = oroCanvas(x, 0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#FFFDF9' : oro; x.fillRect(i * 32, 0, 32, h); } }); awTex.wrapS = THREE.RepeatWrapping;
  const awning = T(aw, C.white, { mat: { map: awTex, side: THREE.DoubleSide }, outline: 0 }); awning.position.set(doorX, doorB + doorH + 0.2, 0.25); awning.rotation.x = Math.PI * 0.08; awning.scale.set(1, 1, 0.7); house.add(awning);
  for (let i = 0; i < 9; i++) house.add(T(G.sph(0.065, 12, 8), i % 2 ? C.white : C.gold, { at: [doorX - 0.5 + i * 0.125, doorB + doorH - 0.02, 0.43], scale: [1, 0.8, 0.6], outline: 0.008 }));
  const foyer = buildFoyer(data.name, data.saludo); foyer.position.set(doorX, doorB, -WALL / 2); house.add(foyer); foyer.visible = false; // solo existe mientras la puerta está abierta (si no, su papel tapiz se transparenta en la puerta)
  [-1, 1].forEach(s => { const l = new THREE.Group(); l.add(T(G.rbox(0.16, 0.24, 0.16, 0.04), C.night, { at: [0, 0, 0] })); const b = new THREE.Mesh(G.sph(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe2a8 })); l.add(b); l.add(T(G.cone(0.13, 0.12, 4), C.night, { at: [0, 0.18, 0], rot: [0, Math.PI / 4, 0] })); l.position.set(doorX + s * 0.66, doorB + 0.85, 0.2); house.add(l); });

  // --- jardín
  const trees = [];
  [[-W / 2 - 1.3, 0.9, 1.3, C.pine], [W / 2 + 1.35, 0.6, 1.45, C.pine], [-W / 2 - 2.6, -0.8, 1.0, C.pineD], [W / 2 + 2.7, -1.2, 1.1, C.pineD], [-2.4, 3.2, 0.75, C.pine]].forEach(([x, z, s, col]) => { const t = tree(s, col); t.position.set(x, 0, z); world.add(t); trees.push(t); });
  const sm = snowman(); sm.position.set(W / 2 + 0.9, 0, 2.4); sm.rotation.y = -0.5; world.add(sm);
  [[doorX - 1.0, 1.2], [doorX + 1.0, 1.2]].forEach(([x, z], i) => { const cc = candyCane(0.6 + (i % 2) * 0.2); cc.position.set(x, 0, z); cc.rotation.y = i * 1.3; world.add(cc); });
  [[-W / 2 - 0.5, 1.6, C.white, C.gold, 1], [-W / 2 - 0.1, 2.0, C.wine, C.gold, 0.75], [W / 2 + 0.2, 1.4, C.gold, C.white, 0.9]].forEach(([x, z, a, b, s]) => { const gf = gift(a, b, s); gf.position.set(x, 0, z); gf.rotation.y = x; world.add(gf); });
  [[-2.2, 2.2], [2.2, 2.2]].forEach(([x, z]) => { const l = lamp(); l.position.set(x, 0, z); world.add(l); });
  for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, r = 2.8 + Math.random() * 2.2; world.add(T(G.sph(0.12 + Math.random() * 0.18, 16, 12), C.white, { at: [Math.cos(a) * r, 0, 0.4 + Math.sin(a) * r * 0.9], scale: [1.4, 0.55, 1.2], outline: 0.015 })); }

  const clouds = [];

  // --- brillitos
  const sparkles = [], sparkleCols = [0xffffff, 0xffe2a0, 0xfff2d0, 0xffd98a];
  const addSparkle = (x, y, z, size, near) => { const m = new THREE.SpriteMaterial({ map: sparkleTex, color: sparkleCols[sparkles.length % 4], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const s = new THREE.Sprite(m); s.position.set(x, y, z); s.userData = { size, ph: Math.random() * 10, sp: 0.6 + Math.random() * 1.2, near }; world.add(s); sparkles.push(s); return s; };
  for (let i = 0; i < 26; i++) { const p = i / 25, side = i % 2 ? 1 : -1; addSparkle(side * (W / 2 + ov) * (1 - p) + (Math.random() - .5) * .2, H + roofH * p + 0.3 + Math.random() * 0.3, 0.7, 0.35 + Math.random() * 0.35); }
  wins.forEach(w => { [[-1, 1], [1, 1], [1, -1]].forEach(([a, b]) => addSparkle(w.cx + a * 0.45, w.cy + b * 0.5, 0.3, 0.22 + Math.random() * 0.2)); });
  trees.forEach(t => { for (let k = 0; k < 4; k++) addSparkle(t.position.x + (Math.random() - .5) * 1.2 * t.scale.x, (0.5 + Math.random() * 1.6) * t.scale.x, t.position.z + 0.6, 0.3 + Math.random() * 0.25); });
  for (let i = 0; i < 30; i++) addSparkle((Math.random() - .5) * 14, 1 + Math.random() * 10, -2 - Math.random() * 6, 0.25 + Math.random() * 0.4);
  // resplandor cálido de cada ventana (como si hubiera luz adentro)
  const glows = [];
  // Resplandor calculado en la GPU (sin textura): la versión con textura de degradado salía con
  // "estática" de puntitos en iPhone.
  const glowAt = (x, y, z, s, op) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color(0xffb870) }, opacity: { value: op } },
      vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 color; uniform float opacity; varying vec2 vUv; void main(){\n#include <logdepthbuf_fragment>\nfloat d = length(vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, d); a = a * a * opacity; gl_FragColor = vec4(color * a, a); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    // misma interfaz que el sprite anterior (material.opacity) para no tocar el resto
    Object.defineProperty(mat, 'opacity', { get() { return this.uniforms ? this.uniforms.opacity.value : 1; }, set(v) { if (this.uniforms) this.uniforms.opacity.value = v; } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.position.set(x, y, z); m.scale.set(s, s * 1.1, 1); m.userData.op = op; m.raycast = () => {}; world.add(m); glows.push(m); return m;
  };
  wins.forEach(w => { w.glow = glowAt(w.cx, w.cy, 0.25, 1.15, 0.14); });
  glowAt(doorX, doorB + 0.6, 0.4, 1.6, 0.06);
  // purpurina flotante
  const GN = 220, gpos = new Float32Array(GN * 3), gcol = new Float32Array(GN * 3), gsp = new Float32Array(GN);
  const gc = [0xffd27a, 0xffe2a0, 0xfff2d0, 0xffffff].map(c => new THREE.Color(c));
  for (let i = 0; i < GN; i++) { gpos.set([(Math.random() - .5) * 9, Math.random() * 9, (Math.random() - .5) * 6 + 1], i * 3); gcol.set(gc[i % 4].toArray(), i * 3); gsp[i] = 0.1 + Math.random() * 0.25; }
  const ggeo = new THREE.BufferGeometry(); ggeo.setAttribute('position', new THREE.BufferAttribute(gpos, 3)); ggeo.setAttribute('color', new THREE.BufferAttribute(gcol, 3));
  const glitter = new THREE.Points(ggeo, new THREE.PointsMaterial({ size: 0.07, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); world.add(glitter);
  // nieve
  const SN = 900, spos = new Float32Array(SN * 3), ssp = new Float32Array(SN);
  for (let i = 0; i < SN; i++) { spos.set([(Math.random() - .5) * 24, Math.random() * 16 - 3, (Math.random() - .5) * 16], i * 3); ssp[i] = 0.3 + Math.random() * 0.5; }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  const snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.09, map: dotTex, color: 0xffffff, transparent: true, depthWrite: false })); world.add(snow);

  function tick(t, dt, focusWin) {
    sparkles.forEach(s => { const u = s.userData, k = Math.max(0, Math.sin(t * u.sp + u.ph)); const sc = u.size * (0.15 + Math.pow(k, 3) * 1.0); s.scale.set(sc, sc, 1); s.material.rotation = t * 0.5 + u.ph; });
    bulbs.forEach(b => { const k = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.4 + b.userData.ph)); b.material.color.copy(b.userData.base).multiplyScalar(0.6 + k * 0.8); });
    trees.forEach((tr, i) => { tr.userData.star.rotation.y = t * 1.2 + i; });
    signGlow.material.opacity = 0.14 + 0.08 * Math.sin(t * 1.6); sp.material.emissiveIntensity = 0.16 + 0.08 * Math.sin(t * 1.6);
    smoke.forEach(m => { const p = (t * 0.18 + m.userData.ph) % 1; m.position.set(chX + Math.sin(p * 6 + m.userData.ph * 9) * 0.15, chY + 0.6 + p * 2.2, -DH * 0.45); m.scale.setScalar(0.5 + p * 1.4); m.material.opacity = 0.85 * (1 - p); });
    clouds.forEach((c, i) => { c.position.x = c.userData.x0 + Math.sin(t * 0.12 + i) * 0.6; c.position.y += Math.sin(t * 0.5 + i) * 0.0015; });
    for (let i = 0; i < GN; i++) { gpos[i * 3 + 1] += gsp[i] * dt; gpos[i * 3] += Math.sin(t + i) * 0.002; if (gpos[i * 3 + 1] > 9) gpos[i * 3 + 1] = 0; } ggeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < SN; i++) { spos[i * 3 + 1] -= ssp[i] * dt; spos[i * 3] += Math.sin(t * 0.7 + i) * 0.003; if (spos[i * 3 + 1] < -3) spos[i * 3 + 1] = 13; } sgeo.attributes.position.needsUpdate = true;
    wins.forEach((w, i) => { if (w.room.visible) w.room.userData.tick(t); w.glow.material.opacity = w.glow.userData.op * (w.open ? 1.6 : 0.8 + 0.2 * Math.sin(t * 1.3 + i)); });
  }

  // Lo que está DENTRO del hueco del muro (puertitas, cuartos, puerta, recibidor) no recibe sombras:
  // ahí cae la sombra de la fachada y en iPhone se calcula con poca precisión → "estática" de puntitos.
  const sinSombra = o => o.traverse(n => { if (n.isMesh) n.receiveShadow = false; });
  wins.forEach(w => { sinSombra(w.L); sinSombra(w.R); sinSombra(w.room); });
  sinSombra(pivot); sinSombra(foyer);
  const setOutsideFx = (on) => { sparkles.forEach(s => s.visible = on); glows.forEach(g => g.visible = on); glitter.visible = on; };
  return { setOutsideFx, world, house, wins, door, pivot, doorX, doorB, doorH, W, H, roofH, tick, addSparkle, sparkles, foyer };
}
