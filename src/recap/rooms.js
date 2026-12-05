// Cuartos detrás de cada ventana. Cada uno es una mini escena hecha para su dato.
// Coordenadas locales: origen en el centro de la ventana sobre la cara interior del muro;
// el cuarto se extiende hacia -z. Piso en y = FLOOR, pared del fondo en z = BACK.
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import fontJson from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { C, T, G, toon, face, canvas, wallpaper, hex, fitText, SERIF, SCRIPT, oroCanvas, dotTex } from './toon.js';
// tintas de los carteles (paleta sobria): rojo, tinta oscura, marfil y azul noche
const ROJO = '#A3192D', TINTA = '#2B2620', MARFIL = '#FFFDF9', NOCHE = '#14213A', CHAMPAN = '#E3D7BF';

export const ROOM = { w: 1.04, h: 1.08, d: 1.9 };
const PUSH = -0.45; // el contenido se recorre al fondo para que la cámara tenga aire
const FLOOR = -ROOM.h / 2 + 0.02, BACK = -1.45, MID = -0.95;
const font = new FontLoader().parse(fontJson);

function shell(paper, floorColor, emissive = 0.28) { // con 0.1 la luz azul de la noche + la cálida del cuarto pintaban lilas las paredes marfil
  const g = new THREE.Group();
  const wall = new THREE.MeshToonMaterial({ map: paper, side: THREE.BackSide, emissive: 0xffffff, emissiveMap: paper, emissiveIntensity: emissive });
  const floor = toon(floorColor, { side: THREE.BackSide });
  const ceil = toon(C.cream, { side: THREE.BackSide });
  const box = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, ROOM.h, ROOM.d), [wall, wall, ceil, floor, wall, wall]);
  box.position.set(0, 0.02, -ROOM.d / 2); box.receiveShadow = true; g.add(box);
  // zoclo
  g.add(T(G.rbox(ROOM.w - 0.02, 0.06, 0.03, 0.01), C.white, { at: [0, FLOOR + 0.03, -ROOM.d + 0.02], outline: 0.006 }));
  // guirnalda navideña en la parte alta de la pared del fondo, con foquitos que titilan
  const zb = -ROOM.d + 0.06, yTop = ROOM.h / 2 - 0.05, bulbs = [];
  for (let i = 0; i <= 22; i++) { const p = i / 22, x = -ROOM.w / 2 + 0.04 + p * (ROOM.w - 0.08), y = yTop + 0.02 - Math.sin(p * Math.PI) * 0.05;
    g.add(T(G.sph(0.035, 10, 8), i % 2 ? C.pine : C.mintD, { at: [x, y, zb], scale: [1.3, 1, 0.7], outline: 0.006, shadow: false }));
    if (i % 3 === 1) { const bm = new THREE.Mesh(G.sph(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xffe7b0, 0xfff2d0][i % 3] })); bm.position.set(x, y - 0.035, zb + 0.02); bm.userData.ph = i; bm.userData.base = bm.material.color.clone(); bulbs.push(bm); g.add(bm); } }
  [-1, 1].forEach(sd => { const bow = new THREE.Group(); [-1, 1].forEach(d => bow.add(T(G.tor(0.03, 0.011, 8, 16), C.wine, { at: [d * 0.028, 0, 0], rot: [0, 0, d * 0.6], outline: 0.004 })));
    bow.add(T(G.rbox(0.012, 0.07, 0.008, 0.004), C.wine, { at: [-0.012, -0.045, 0], rot: [0, 0, 0.2], outline: 0.004 })); bow.add(T(G.rbox(0.012, 0.07, 0.008, 0.004), C.wine, { at: [0.012, -0.045, 0], rot: [0, 0, -0.2], outline: 0.004 }));
    bow.position.set(sd * (ROOM.w / 2 - 0.06), yTop, zb + 0.02); g.add(bow); });
  g.userData.update = t => bulbs.forEach(b => b.material.color.copy(b.userData.base).multiplyScalar(0.55 + 0.45 * Math.max(0, Math.sin(t * 2.6 + b.userData.ph))));
  g.userData.shell = true;
  return g;
}

function balloonNumber(text, colors, { size = 0.26, y = 0.12, z = MID - 0.1 } = {}) {
  const g = new THREE.Group(); let x = 0; const parts = [];
  for (const [i, ch] of [...text].entries()) {
    const geo = new TextGeometry(ch, { font, size, depth: 0.07, height: 0.07, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 5 });
    geo.computeBoundingBox(); const bb = geo.boundingBox; const w = bb.max.x - bb.min.x;
    geo.translate(-bb.min.x - w / 2, -(bb.max.y + bb.min.y) / 2, -0.035);
    const m = T(geo, colors[i % colors.length], { outline: 0.012, mat: { emissive: colors[i % colors.length], emissiveIntensity: 0.12 } });
    parts.push({ m, w }); x += w + 0.03;
  }
  let cx = -(x - 0.03) / 2;
  parts.forEach(({ m, w }, i) => {
    const holder = new THREE.Group(); holder.position.set(cx + w / 2, 0, 0); cx += w + 0.03;
    holder.add(m); const s = new THREE.Mesh(G.cyl(0.003, 0.003, 0.5, 6), toon(C.ink)); s.position.y = -size / 2 - 0.25; holder.add(s);
    holder.userData.phase = i * 1.3; g.add(holder);
  });
  g.position.set(0, y, z);
  g.userData.update = (t) => g.children.forEach(h => { h.rotation.z = Math.sin(t * 1.6 + h.userData.phase) * 0.07; h.position.y = Math.sin(t * 2 + h.userData.phase) * 0.015; });
  return g;
}

function poster(w, h, draw, at, frame = C.white, res = 600) {
  const g = new THREE.Group();
  g.add(T(G.rbox(w + 0.05, h + 0.05, 0.03, 0.012), frame, { outline: 0.008 }));
  const tex = canvas(Math.round(w * res), Math.round(h * res), draw);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }));
  p.position.z = 0.017; g.add(p); g.position.set(...at); return g;
}

function plant(at, s = 1) {
  const g = new THREE.Group();
  g.add(T(G.cyl(0.07, 0.055, 0.11), C.pinkD, { at: [0, 0.055, 0] }));
  [[0, 0.2, 0, 0], [-0.06, 0.16, 0.02, 0.6], [0.06, 0.17, -0.02, -0.6], [0.02, 0.24, 0.03, 0.2]].forEach(([x, y, z, r]) =>
    g.add(T(G.sph(0.06, 16, 12), C.mintD, { at: [x, y, z], scale: [0.7, 1.3, 0.5], rot: [0, 0, r] })));
  g.position.set(...at); g.scale.setScalar(s); return g;
}

const ups = [];
const bob = (o, amp = 0.02, sp = 2, ph = 0) => { const y0 = o.position.y; o.userData.update = t => { o.position.y = y0 + Math.sin(t * sp + ph) * amp; }; return o; };

/* ---------------- Temas ---------------- */
const THEMES = {
  gym(g, I = {}) { // 148 clases
    g.add(shell(wallpaper('snow', '#F7F3EC', '#E3D3B0'), C.wood));
    g.add(balloonNumber(String(I.total ?? 0), [C.gold], { size: String(I.total ?? 0).length > 3 ? 0.19 : 0.27, y: 0.13 }));
    const ref = new THREE.Group(); // mini reformer
    ref.add(T(G.rbox(0.7, 0.05, 0.22, 0.02), C.cream, { at: [0, 0.07, 0] }));
    ref.add(T(G.rbox(0.24, 0.06, 0.2, 0.025), C.lilac, { at: [-0.12, 0.12, 0] }));
    ref.add(T(G.rbox(0.1, 0.05, 0.18, 0.02), C.pink, { at: [-0.24, 0.16, 0] }));
    [-1, 1].forEach(s => { ref.add(T(G.cyl(0.012, 0.012, 0.16), C.ink, { at: [0.33, 0.14, s * 0.09], outline: 0 })); ref.add(T(G.cyl(0.02, 0.02, 0.06), C.white, { at: [s * 0.3, 0.025, 0.08] })); ref.add(T(G.cyl(0.02, 0.02, 0.06), C.white, { at: [s * 0.3, 0.025, -0.08] })); });
    ref.add(T(G.cyl(0.015, 0.015, 0.2), C.mintD, { at: [0.33, 0.22, 0], rot: [Math.PI / 2, 0, 0] }));
    ref.position.set(0, FLOOR, MID + 0.15); g.add(ref);
    g.add(T(G.cyl(0.07, 0.07, 0.34, 24), C.mint, { at: [-0.4, FLOOR + 0.07, -1.25], rot: [0, 0, Math.PI / 2] }));
    g.add(plant([0.4, FLOOR, -1.25]));
  },
  fuerza(g, I = {}) { // Fuerza
    g.add(shell(wallpaper('trees', '#F3F0E8', '#D9C9A6', ROJO), C.wood));
    // pesa rusa de oro con moño rojo
    const kb = new THREE.Group();
    kb.add(T(G.sph(0.17, 32, 24), C.gold, { scale: [1, 0.92, 1] }));
    kb.add(T(G.tor(0.1, 0.03, 14, 32), C.gold, { at: [0, 0.17, 0] }));
    // moño navideño en el asa
    kb.add(T(G.tor(0.1, 0.012, 8, 30), C.wine, { at: [0, 0.17, 0.0], rot: [0, Math.PI / 2, 0], outline: 0.004 }));
    [-1, 1].forEach(d => kb.add(T(G.tor(0.035, 0.012, 8, 16), C.wine, { at: [d * 0.032, 0.27, 0.02], rot: [0, 0, d * 0.6], outline: 0.004 })));
    kb.position.set(0, FLOOR + 0.16, MID); bob(kb, 0.025, 2.2); g.add(kb);
    // rack con mancuernas
    const rack = new THREE.Group();
    rack.add(T(G.rbox(0.95, 0.04, 0.16, 0.015), C.white, { at: [0, 0.3, 0] }));
    [-0.44, 0.44].forEach(x => rack.add(T(G.rbox(0.04, 0.3, 0.14, 0.012), C.white, { at: [x, 0.15, 0] })));
    [[-0.3, C.white], [-0.1, C.gold], [0.1, C.white], [0.3, C.gold]].forEach(([x, col]) => {
      const d = new THREE.Group(); d.add(T(G.cyl(0.012, 0.012, 0.14), C.ink, { rot: [0, 0, Math.PI / 2], outline: 0 }));
      [-1, 1].forEach(s => d.add(T(G.cyl(0.04, 0.04, 0.035), col, { at: [s * 0.06, 0, 0], rot: [0, 0, Math.PI / 2] }))); d.position.set(x, 0.35, 0); rack.add(d);
    });
    rack.position.set(0, FLOOR, -1.3); g.add(rack);
    g.add(poster(0.42, 0.2, (x, w, h) => { x.fillStyle = ROJO; x.fillRect(0, 0, w, h); x.strokeStyle = oroCanvas(x, 0, 0, w, h); x.lineWidth = h * 0.04; x.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); fitText(x, (I.cat || 'Fuerza').toUpperCase(), w / 2, h * 0.67, w * 0.8, { size: h * 0.5, weight: 700, spacing: 0.22, color: MARFIL }); }, [0, 0.33, BACK + 0.02], C.gold));
    g.add(T(G.rbox(0.3, 0.02, 0.5, 0.01), C.pink, { at: [-0.3, FLOOR + 0.01, -0.75] }));
  },
  coach(g, I = {}) { // Pili
    g.add(shell(wallpaper('holly', '#F8F4EE', '#C9B98F', ROJO), C.woodD));
    const p = new THREE.Group(); // coach caricatura
    [-1, 1].forEach(s => { p.add(T(G.cap(0.04, 0.16), C.lilacD, { at: [s * 0.05, 0.12, 0] })); p.add(T(G.rbox(0.07, 0.04, 0.11, 0.02), C.white, { at: [s * 0.05, 0.02, 0.02] })); });
    p.add(T(G.cap(0.09, 0.14), C.pink, { at: [0, 0.36, 0] }));
    const armL = T(G.cap(0.03, 0.15), C.skin, { at: [-0.12, 0.38, 0], rot: [0, 0, -0.35] }); p.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.11, 0.44, 0); armR.add(T(G.cap(0.03, 0.15), C.skin, { at: [0, 0.09, 0] })); p.add(armR);
    p.add(T(G.sph(0.12, 28, 22), C.skin, { at: [0, 0.6, 0] }));
    p.add(T(G.sph(0.125, 28, 22, ), C.hair, { at: [0, 0.64, -0.02], scale: [1, 0.85, 1] }));
    p.add(T(G.sph(0.06, 18, 14), C.hair, { at: [0, 0.7, -0.12], scale: [0.8, 1.3, 0.8] }));
    p.add(T(G.tor(0.12, 0.018, 8, 24, Math.PI), C.rose, { at: [0, 0.66, 0.0], rot: [0, 0, 0.1] }));
    const f = face(1.0); f.position.set(0, 0.58, 0.118); p.add(f);
    p.position.set(-0.12, FLOOR, MID); p.userData.update = t => { armR.rotation.z = -0.4 + Math.sin(t * 5) * 0.5; p.rotation.y = Math.sin(t * 0.8) * 0.15 + 0.2; }; g.add(p);
    // espejo y corazón
    g.add(T(G.rbox(0.36, 0.62, 0.03, 0.06), C.gold, { at: [0.28, 0.0, BACK + 0.02] }));
    { const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.54), toon(C.sky, { emissive: C.sky, emissiveIntensity: 0.4 })); mir.position.set(0.28, 0.0, BACK + 0.04); g.add(mir); }
    const hs = new THREE.Shape(); hs.moveTo(0, -0.1); hs.bezierCurveTo(-0.02, -0.07, -0.13, -0.02, -0.13, 0.04); hs.bezierCurveTo(-0.13, 0.1, -0.06, 0.12, 0, 0.07); hs.bezierCurveTo(0.06, 0.12, 0.13, 0.1, 0.13, 0.04); hs.bezierCurveTo(0.13, -0.02, 0.02, -0.07, 0, -0.1);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4 }); hg.center();
    const heart = T(hg, C.rose, { at: [0.25, 0.32, MID], mat: { emissive: C.rose, emissiveIntensity: 0.15 } }); heart.userData.update = t => { const s = 1 + Math.sin(t * 6) * 0.06; heart.scale.setScalar(s); heart.rotation.y = Math.sin(t) * 0.4; }; g.add(heart);
    g.add(poster(0.26, 0.12, (x, w, h) => { x.fillStyle = MARFIL; x.fillRect(0, 0, w, h); fitText(x, (I.coach || 'Coach').toUpperCase(), w / 2, h * 0.68, w * 0.8, { size: h * 0.5, family: SERIF, weight: 600, spacing: 0.08, color: ROJO }); }, [-0.28, 0.36, BACK + 0.02], C.gold));
  },
  manana(g, I = {}) { // 8:10 am
    g.add(shell(wallpaper('xstars', '#F7F1E6', '#E0C27A', '#E0C27A'), C.wood));
    // ventana redonda con sol
    g.add(T(G.tor(0.17, 0.03, 14, 40), C.gold, { at: [-0.25, 0.25, BACK + 0.03] }));
    { const win = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), toon(C.sky, { emissive: C.sky, emissiveIntensity: 0.5 })); win.position.set(-0.25, 0.25, BACK + 0.02); g.add(win); }
    const sun = T(G.sph(0.07, 20, 16), C.gold, { at: [-0.22, 0.2, BACK + 0.06], mat: { emissive: C.gold, emissiveIntensity: 0.5 } }); bob(sun, 0.02, 1.2); g.add(sun);
    // cama
    const bed = new THREE.Group();
    bed.add(T(G.rbox(0.42, 0.12, 0.6, 0.04), C.white, { at: [0, 0.1, 0] }));
    bed.add(T(G.rbox(0.44, 0.08, 0.42, 0.04), C.lilac, { at: [0, 0.18, 0.08] }));
    bed.add(T(G.rbox(0.3, 0.07, 0.14, 0.035), C.pink, { at: [0, 0.2, -0.2] }));
    bed.add(T(G.rbox(0.46, 0.3, 0.05, 0.03), C.woodD, { at: [0, 0.18, -0.31] }));
    bed.position.set(0.24, FLOOR, -1.0); g.add(bed);
    // despertador gigante marcando 8:10
    const ck = new THREE.Group();
    ck.add(T(G.cyl(0.17, 0.17, 0.08, 40), C.gold, { rot: [Math.PI / 2, 0, 0] }));
    { const dial = new THREE.Mesh(new THREE.CircleGeometry(0.14, 40), toon(C.cream)); dial.position.z = 0.041; ck.add(dial); }
    [-1, 1].forEach(s => { ck.add(T(G.sph(0.06, 18, 14), C.gold, { at: [s * 0.11, 0.15, 0], scale: [1, 0.7, 1] })); ck.add(T(G.cyl(0.01, 0.01, 0.07), C.ink, { at: [s * 0.1, -0.17, 0], rot: [0, 0, s * 0.4], outline: 0 })); });
    const hand = (len, ang, w) => { const h = new THREE.Group(); h.add(T(G.rbox(w, len, 0.01, 0.004), C.ink, { at: [0, len / 2, 0], outline: 0 })); h.rotation.z = -ang; h.position.z = 0.05; ck.add(h); return h; };
    const HH = I.h ?? 8, MM = I.m ?? 10; hand(0.08, ((HH % 12) + MM / 60) / 12 * Math.PI * 2, 0.018); const mh = hand(0.115, MM / 60 * Math.PI * 2, 0.012);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ck.add(T(G.sph(0.008, 8, 6), C.ink, { at: [Math.sin(a) * 0.115, Math.cos(a) * 0.115, 0.045], outline: 0 })); }
    ck.position.set(-0.12, FLOOR + 0.22, MID + 0.1); ck.rotation.y = 0.25;
    ck.userData.update = t => { const r = Math.sin(t * 30) * 0.05 * (Math.sin(t * 1.5) > 0.6 ? 1 : 0); ck.rotation.z = r; mh.rotation.z = -MM / 60 * Math.PI * 2 + Math.sin(t) * 0.02; };
    g.add(ck);
  },
  calendario(g, I = {}) { // Viernes
    g.add(shell(wallpaper('ornaments', '#F3F2EF', '#D6C9AC', ROJO), C.wood));
    const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], counts = I.dias || [0, 0, 0, 0, 0, 0, 0], top = I.diaTop ?? 4, maxC = Math.max(1, ...counts);
    g.add(poster(0.78, 0.5, (x, w, h) => {
      x.fillStyle = MARFIL; x.fillRect(0, 0, w, h); x.fillStyle = NOCHE; x.fillRect(0, 0, w, h * 0.22);
      fitText(x, I.titulo || 'MIS DÍAS', w / 2, h * 0.155, w * 0.7, { size: h * 0.13, weight: 700, spacing: 0.25, color: oroCanvas(x, w * 0.2, 0, w * 0.8, h * 0.22) });
      const bw = w / 7; days.forEach((d, i) => {
        const bh = Math.max(h * 0.02, (counts[i] / maxC) * h * 0.5), bx = i * bw + bw * 0.18, by = h * 0.86 - bh;
        x.fillStyle = i === top ? ROJO : CHAMPAN; x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw * 0.64, bh, 10) : x.rect(bx, by, bw * 0.64, bh); x.fill();
        fitText(x, d, i * bw + bw / 2, h * 0.96, bw * 0.8, { size: h * 0.09, weight: 700, color: TINTA });
      });
      x.strokeStyle = oroCanvas(x, 0, 0, w, h); x.lineWidth = 6; x.beginPath(); x.ellipse(top * bw + bw / 2, h * 0.93, bw * 0.42, h * 0.07, 0, 0, 7); x.stroke();
    }, [0, 0.12, BACK + 0.02], C.gold));
    // tenis
    const shoe = (x, col) => { const s = new THREE.Group(); s.add(T(G.rbox(0.1, 0.06, 0.2, 0.03), col, { at: [0, 0.04, 0] })); s.add(T(G.rbox(0.105, 0.02, 0.21, 0.01), C.white, { at: [0, 0.01, 0] })); s.add(T(G.rbox(0.08, 0.05, 0.08, 0.025), col, { at: [0, 0.08, -0.05] })); s.position.set(x, FLOOR, MID + 0.05); return s; };
    g.add(shoe(-0.08, C.wine)); const s2 = shoe(0.06, C.wine); s2.rotation.y = 0.3; g.add(s2);
    const bottle = new THREE.Group(); bottle.add(T(G.cyl(0.045, 0.045, 0.2), C.mint, { at: [0, 0.1, 0] })); bottle.add(T(G.cyl(0.03, 0.03, 0.04), C.lilacD, { at: [0, 0.22, 0] }));
    bottle.position.set(0.32, FLOOR, -1.05); g.add(bottle);
  },
  chimenea(g, I = {}) { // 9 semanas, 9 calcetines
    g.add(shell(wallpaper('canes', '#F7F2EE', '#E2D4BE', ROJO), C.woodD));
    const fp = new THREE.Group();
    fp.add(T(G.rbox(0.9, 0.5, 0.2, 0.03), C.pink, { at: [0, 0.25, 0] }));
    fp.add(T(G.rbox(0.98, 0.06, 0.26, 0.025), C.gold, { at: [0, 0.52, 0.02] }));
    fp.add(T(G.rbox(0.44, 0.32, 0.05, 0.08), 0x1f1a17, { at: [0, 0.18, 0.08], outline: 0 }));
    const flames = []; [[0, 0.2, C.orange], [-0.08, 0.15, C.gold], [0.08, 0.16, C.gold], [0, 0.12, 0xfff3c4]].forEach(([x, h, col], i) => {
      const f = T(G.cone(0.06, h, 16), col, { at: [x, 0.05 + h / 2, 0.1 + i * 0.01], outline: 0, mat: { emissive: col, emissiveIntensity: 0.8 } }); flames.push(f); fp.add(f); });
    fp.add(T(G.cyl(0.02, 0.02, 0.32), C.woodD, { at: [0, 0.05, 0.1], rot: [0, 0, Math.PI / 2] }));
    const cols = [C.wine, C.white, C.wine, C.lilacD, C.white]; // calcetines rojos y blancos
    const NS = Math.max(1, Math.min(12, I.semanas || 1)), sp = Math.min(0.1, 0.84 / NS);
    for (let i = 0; i < NS; i++) {
      const st = new THREE.Group(), col = cols[i % 5];
      st.add(T(G.rbox(0.07, 0.12, 0.04, 0.02), col, { at: [0, -0.06, 0] }));
      st.add(T(G.rbox(0.07, 0.05, 0.04, 0.02), col, { at: [0.025, -0.13, 0] }));
      st.add(T(G.rbox(0.08, 0.035, 0.05, 0.015), C.white, { at: [0, 0.0, 0] }));
      const lbl = canvas(64, 64, (x) => { fitText(x, String(i + 1), 32, 46, 50, { size: 44, weight: 700, color: col === C.wine ? MARFIL : ROJO }); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.045), new THREE.MeshBasicMaterial({ map: lbl, transparent: true })); p.position.set(0, -0.07, 0.022); st.add(p);
      st.position.set(-((NS - 1) * sp) / 2 + i * sp, 0.5, 0.15); st.userData.ph = i; fp.add(st);
    }
    fp.position.set(0, FLOOR, -1.22);
    fp.userData.update = t => { flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i) * 0.12, 1 + Math.sin(t * 11 + i * 2) * 0.2, 1); }); fp.children.forEach(c => { if (c.userData.ph !== undefined) c.rotation.z = Math.sin(t * 2 + c.userData.ph) * 0.12; }); };
    g.add(fp);
    g.add(plant([-0.42, FLOOR, -0.8], 0.9));
    const gift = new THREE.Group(); gift.add(T(G.rbox(0.16, 0.14, 0.16, 0.02), C.white)); gift.add(T(G.rbox(0.04, 0.145, 0.165, 0.01), C.gold)); gift.add(T(G.tor(0.035, 0.012), C.gold, { at: [0, 0.09, 0] }));
    gift.position.set(0.38, FLOOR + 0.07, -0.85); g.add(gift);
  },
  julio(g, I = {}) { // su mes más fuerte: globos con el número de clases + hoja de calendario con el mes
    g.add(shell(wallpaper('snow', '#EEF1F4', '#CFD6DF'), C.wood));
    g.add(balloonNumber(String(I.n ?? 0), [C.gold], { size: 0.3, y: 0.14 }));
    g.add(poster(0.3, 0.34, (x, w, h) => { x.fillStyle = MARFIL; x.fillRect(0, 0, w, h); x.fillStyle = ROJO; x.fillRect(0, 0, w, h * 0.3);
      fitText(x, (I.mes || '').toUpperCase(), w / 2, h * 0.21, w * 0.84, { size: h * 0.15, weight: 700, spacing: 0.14, color: MARFIL });
      x.fillStyle = CHAMPAN; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { x.beginPath(); x.arc(w * (0.15 + c * 0.14), h * (0.42 + r * 0.15), w * 0.035, 0, 7); x.fill(); }
      x.strokeStyle = oroCanvas(x, 0, 0, w, h); x.lineWidth = 5; x.beginPath(); x.ellipse(w * 0.71, h * 0.72, w * 0.08, h * 0.07, 0, 0, 7); x.stroke(); }, [0.3, 0.3, BACK + 0.02], C.gold));
    const chair = new THREE.Group(); chair.add(T(G.rbox(0.28, 0.06, 0.3, 0.025), C.wine, { at: [0, 0.14, 0] })); chair.add(T(G.rbox(0.28, 0.3, 0.06, 0.025), C.wine, { at: [0, 0.28, -0.14], rot: [-0.18, 0, 0] }));
    [-1, 1].forEach(d => chair.add(T(G.rbox(0.05, 0.12, 0.3, 0.02), C.wine, { at: [d * 0.15, 0.2, 0] })));
    [[-0.11, -0.12], [0.11, -0.12], [-0.11, 0.12], [0.11, 0.12]].forEach(([x, z]) => chair.add(T(G.cyl(0.012, 0.01, 0.11), C.woodD, { at: [x, 0.055, z] })));
    chair.position.set(-0.26, FLOOR, -1.05); chair.rotation.y = 0.35; g.add(chair);
    const gifts = new THREE.Group(); [[0, 0.07, 0.16, C.white, C.gold], [0.02, 0.19, 0.1, C.gold, C.wine]].forEach(([x, y, s2, a, b2]) => { gifts.add(T(G.rbox(s2, s2 * 0.85, s2, 0.015), a, { at: [x, y, 0] })); gifts.add(T(G.rbox(s2 * 0.22, s2 * 0.86, s2 + 0.004, 0.006), b2, { at: [x, y, 0] })); });
    gifts.position.set(0.3, FLOOR, -0.85); g.add(gifts);
  },
  cafe(g, I = {}) { // 13 pedidos
    g.add(shell(wallpaper('gifts', '#F6F0E6', '#E2CFA8', ROJO), C.woodD));
    g.add(poster(0.5, 0.27, (x, w, h) => {
      x.fillStyle = NOCHE; x.fillRect(0, 0, w, h); fitText(x, 'LO DE SIEMPRE', w / 2, h * 0.24, w * 0.8, { size: h * 0.13, weight: 700, spacing: 0.2, color: oroCanvas(x, w * 0.2, 0, w * 0.8, h * 0.3) });
      [...(I.favs && I.favs.length ? I.favs.slice(0, 2) : ['Matcha latte', 'Banana chai boost']).map(t => [t, false]), [I.opcion || 'a tu gusto', true]].forEach(([t, it], i) => fitText(x, t, w / 2, h * (0.47 + i * 0.19), w * 0.86, { size: h * 0.12, weight: it ? 500 : 600, family: '"Inter", system-ui, sans-serif', italic: it, color: it ? '#E9C46A' : MARFIL }));
    }, [0, 0.27, BACK + 0.02], C.gold));
    const bar = T(G.rbox(0.96, 0.32, 0.26, 0.03), C.pink, { at: [0, FLOOR + 0.16, -1.1] }); g.add(bar);
    g.add(T(G.rbox(1.0, 0.04, 0.3, 0.015), C.white, { at: [0, FLOOR + 0.34, -1.1] }));
    const cup = (x, col, s, big) => {
      const c = new THREE.Group(); c.add(T(G.cyl(0.07, 0.055, 0.2, 28), C.white, { mat: { transparent: false } }));
      c.add(T(G.cyl(0.066, 0.062, 0.12, 28), col, { at: [0, -0.02, 0], outline: 0 }));
      c.add(T(G.cyl(0.075, 0.075, 0.03, 28), C.lilacD, { at: [0, 0.11, 0] }));
      c.add(T(G.cyl(0.008, 0.008, 0.16), C.rose, { at: [0.02, 0.18, 0], rot: [0, 0, -0.2], outline: 0 }));
      for (let i = 0; i < 3; i++) c.add(T(G.rbox(0.03, 0.03, 0.03, 0.006), 0xe6f6ff, { at: [-0.02 + i * 0.02, 0.06, 0.02], outline: 0.004, mat: { transparent: true, opacity: 0.85 } }));
      c.scale.setScalar(s); c.position.set(x, FLOOR + 0.36 + 0.1 * s, -1.05); return c;
    };
    const main = cup(0, C.butterD, 1.2, true); bob(main, 0.02, 2.4); g.add(main);
    g.add(cup(-0.3, 0xd9b48a, 1.0)); g.add(cup(0.3, C.mintD, 1.0));
    const ice = []; for (let i = 0; i < 5; i++) { const cu = T(G.rbox(0.05, 0.05, 0.05, 0.01), 0xe6f6ff, { at: [-0.35 + i * 0.17, 0.05, -0.7], outline: 0.006 }); cu.userData.ph = i; ice.push(cu); g.add(cu); }
    g.userData.extra = t => ice.forEach(c => { c.position.y = 0.05 + Math.sin(t * 1.8 + c.userData.ph) * 0.05; c.rotation.set(t * 0.6 + c.userData.ph, t * 0.8, 0); });
  },
  podio(g, I = {}) { // #1 de 214
    g.add(shell(wallpaper('xstars', '#F6F0E2', '#E0C27A', '#C9A04A'), C.lilac));
    const pod = new THREE.Group();
    [[0, 0.24, C.gold, '1'], [-0.26, 0.15, C.white, '2'], [0.26, 0.1, C.lilacD, '3']].forEach(([x, h, col, n]) => {
      pod.add(T(G.rbox(0.24, h, 0.24, 0.025), col, { at: [x, h / 2, 0] }));
      const lbl = canvas(64, 64, (c) => { fitText(c, n, 32, 50, 50, { size: 52, weight: 700, color: col === C.gold ? MARFIL : TINTA }); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.08), new THREE.MeshBasicMaterial({ map: lbl, transparent: true })); p.position.set(x, h / 2, 0.123); pod.add(p);
    });
    const tr = new THREE.Group();
    tr.add(T(G.cyl(0.1, 0.05, 0.14, 28), C.gold, { at: [0, 0.2, 0], mat: { emissive: C.gold, emissiveIntensity: 0.25 } }));
    tr.add(T(G.cyl(0.02, 0.02, 0.08), C.gold, { at: [0, 0.1, 0] }));
    tr.add(T(G.rbox(0.12, 0.04, 0.08, 0.015), C.wine, { at: [0, 0.05, 0] }));
    [-1, 1].forEach(s => tr.add(T(G.tor(0.04, 0.012, 8, 18, Math.PI), C.gold, { at: [s * 0.1, 0.22, 0], rot: [0, 0, s * Math.PI / 2] })));
    tr.position.set(0, 0.24, 0); tr.userData.update = t => { tr.rotation.y = Math.sin(t * 1.2) * 0.5; tr.position.y = 0.24 + Math.abs(Math.sin(t * 2.4)) * 0.03; }; pod.add(tr);
    pod.position.set(0, FLOOR, MID - 0.05); g.add(pod);
    g.add(balloonNumber(String(I.de ?? ''), [C.gold, C.gold, C.gold], { size: 0.09, y: 0.26, z: BACK + 0.15 }));
  },
  niveles(g, I = {}) { // el ranking en tercios: el árbol se enciende hasta su nivel y el pizarrón lo marca en rojo
    g.add(shell(wallpaper('dots', '#F6F1E7', '#ECE1CB'), C.wood));
    const N =Math.max(0, Math.min(2, I.nivel ?? 0)), NOMBRES = ['PRINCIPIANTE', 'INTERMEDIO', 'AVANZADO'];
    // árbol de tres pisos: abajo Principiante, en medio Intermedio, arriba Avanzado (y medidas desde el piso)
    const tree = new THREE.Group(), bulbs = [];
    tree.add(T(G.cyl(0.045, 0.05, 0.1, 16), C.woodD, { at: [0, 0.05, 0] }));
    const PISOS = [{ r: 0.26, h: 0.28, y: 0.22, n: 10 }, { r: 0.2, h: 0.24, y: 0.42, n: 8 }, { r: 0.14, h: 0.22, y: 0.61, n: 6 }];
    PISOS.forEach((p, k) => {
      const prendido = k <= N;
      tree.add(T(G.cone(p.r, p.h, 32), prendido ? C.pine : C.pineD, { at: [0, p.y, 0], outline: 0.01 }));
      // foquitos en la orilla de cada piso: prendidos hasta su nivel, apagados de ahí para arriba
      const yb = -p.h / 2 + 0.035, rad = p.r * (1 - 0.035 / p.h) + 0.01;
      for (let i = 0; i < p.n; i++) {
        const a = (i / p.n) * Math.PI * 2 + k * 0.4, at = [Math.cos(a) * rad, p.y + yb, Math.sin(a) * rad];
        if (prendido) { const col = [0xffd27a, 0xfff2d0, 0xffe7b0][i % 3], b = new THREE.Mesh(G.sph(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: col })); b.position.set(...at); b.userData.base = b.material.color.clone(); b.userData.ph = i * 0.9 + k * 2;
          // halo cálido: adentro del cuarto el bloom es suave y sin esto el foco se ve beige
          const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); hl.scale.set(0.075, 0.075, 1); b.add(hl); b.userData.halo = hl;
          bulbs.push(b); tree.add(b); }
        else tree.add(T(G.sph(0.013, 10, 8), 0x6f685f, { at, outline: 0 })); // foco apagado: vidrio ahumado
      }
      // guirnalda de oro solo en los pisos encendidos
      if (prendido) tree.add(T(G.tor(p.r * 0.55 + 0.008, 0.008, 8, 40), C.gold, { at: [0, p.y - p.h * 0.05, 0], rot: [Math.PI / 2, 0, 0], outline: 0 }));
    });
    // moño rojo en el piso de SU nivel
    const P = PISOS[N], bow = new THREE.Group();
    [-1, 1].forEach(d => bow.add(T(G.sph(0.028, 14, 10), C.wine, { at: [d * 0.03, 0.006, 0], scale: [1.35, 0.72, 0.5], rot: [0, 0, d * 0.42], outline: 0.004 })));
    bow.add(T(G.sph(0.013, 10, 8), C.wine, { at: [0, 0, 0.006], outline: 0.004 }));
    [-1, 1].forEach(d => bow.add(T(G.rbox(0.013, 0.05, 0.006, 0.003), C.wine, { at: [d * 0.012, -0.032, 0], rot: [0, 0, -d * 0.28], outline: 0.004 })));
    bow.scale.setScalar(0.62 + P.r); // más chico en el piso de arriba, que es angosto
    bow.position.set(0, P.y - 0.02, P.r * (0.5 + 0.02 / P.h) + 0.018); tree.add(bow);
    // estrella: solo brilla (y late) si llegó a Avanzado
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.03 : 0.07, a = Math.PI / 2 + i * Math.PI / 5; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 }); sg.center();
    const star = T(sg, C.gold, { at: [0, 0.79, 0], outline: 0.006, mat: N === 2 ? { emissive: C.gold, emissiveIntensity: 0.55 } : {} });
    if (N === 2) star.userData.update = t => { star.rotation.y = Math.sin(t * 1.4) * 0.5; star.scale.setScalar(1 + Math.sin(t * 3) * 0.07); };
    tree.add(star);
    tree.userData.update = t => bulbs.forEach(b => { const k = Math.max(0, Math.sin(t * 2.6 + b.userData.ph)); b.material.color.copy(b.userData.base).multiplyScalar(0.85 + 0.15 * k); b.userData.halo.material.opacity = 0.35 + 0.45 * k; });
    tree.position.set(-0.15, FLOOR, MID - 0.05); g.add(tree);
    // regalos al pie del árbol
    [[-0.36, 0.1, 0.11, C.white, C.gold, 0.4], [0.04, 0.14, 0.09, C.wine, C.gold, -0.3]].forEach(([x, z, s, a, b, ry]) => {
      const gf = new THREE.Group(); gf.add(T(G.rbox(s, s * 0.85, s, 0.015), a)); gf.add(T(G.rbox(s * 0.22, s * 0.86, s + 0.004, 0.006), b)); gf.add(T(G.rbox(s + 0.004, s * 0.86, s * 0.22, 0.006), b));
      gf.position.set(x, FLOOR + s * 0.425, MID - 0.05 + z); gf.rotation.y = ry; g.add(gf); });
    // pizarrón en caballete con los tres niveles (de arriba abajo, como el árbol); el suyo en rojo
    const ea = new THREE.Group();
    [-1, 1].forEach(d => ea.add(T(G.cyl(0.011, 0.011, 0.7, 8), C.woodD, { at: [d * 0.1, 0.35, 0.02], rot: [0, 0, d * 0.07], outline: 0.004 })));
    ea.add(T(G.cyl(0.011, 0.011, 0.64, 8), C.woodD, { at: [0, 0.31, -0.1], rot: [0.32, 0, 0], outline: 0.004 }));
    ea.add(T(G.rbox(0.32, 0.022, 0.06, 0.008), C.woodD, { at: [0, 0.17, 0.04], outline: 0.004 }));
    ea.add(poster(0.28, 0.42, (x, w, h) => {
      x.fillStyle = MARFIL; x.fillRect(0, 0, w, h); x.fillStyle = NOCHE; x.fillRect(0, 0, w, h * 0.2);
      fitText(x, 'NIVELES', w / 2, h * 0.13, w * 0.74, { size: h * 0.075, weight: 700, spacing: 0.24, color: oroCanvas(x, w * 0.15, 0, w * 0.85, h * 0.2) });
      x.fillStyle = CHAMPAN; [1, 2].forEach(i => x.fillRect(w * 0.16, h * (0.225 + i * 0.25), w * 0.68, 3));
      [2, 1, 0].forEach((k, i) => {
        const y0 = h * (0.25 + i * 0.25), rh = h * 0.2, suyo = k === N;
        if (suyo) { x.fillStyle = ROJO; x.beginPath(); x.roundRect ? x.roundRect(w * 0.07, y0, w * 0.86, rh, 14) : x.rect(w * 0.07, y0, w * 0.86, rh); x.fill(); x.strokeStyle = oroCanvas(x, 0, y0, w, y0 + rh); x.lineWidth = 5; x.stroke(); }
        fitText(x, NOMBRES[k], w / 2, y0 + rh * 0.64, w * 0.74, { size: rh * 0.36, weight: suyo ? 700 : 600, spacing: 0.1, color: suyo ? MARFIL : 'rgba(43,38,32,.42)' });
      });
    }, [0, 0.4, 0.04], C.gold, 1400));
    ea.position.set(0.25, FLOOR, MID + 0.08); ea.rotation.y = -0.28; g.add(ea);
  },
  fiesta(g, I = {}) { // 3 clases especiales
    g.add(shell(wallpaper('xstars', '#14213A', '#3A4A6A', '#E0C27A'), C.lilacD, 0.35));
    const tiles = canvas(256, 128, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const v = 200 + Math.random() * 55; x.fillStyle = `rgb(${v},${v - 10},${v + 5})`; x.fillRect(i * 16, j * 16, 15, 15); } });
    const disco = T(G.sph(0.16, 32, 24), C.white, { mat: { map: tiles, emissive: 0xffffff, emissiveMap: tiles, emissiveIntensity: 0.5 } });
    disco.position.set(0, 0.22, MID); g.add(T(G.cyl(0.004, 0.004, 0.2, 6), C.ink, { at: [0, 0.44, MID], outline: 0 }));
    disco.userData.update = t => { disco.rotation.y = t * 1.2; }; g.add(disco);
    g.add(balloonNumber(String(I.n ?? 0), [C.gold], { size: String(I.n ?? 0).length > 2 ? 0.16 : 0.34, y: -0.08, z: MID - 0.2 }));
    const beams = []; [0xffe2a0, 0xffffff, 0xffd27a, 0xfff2d0].forEach((col) => { const geo = G.cone(0.16, 0.9, 20); geo.translate(0, -0.45, 0); const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.09, depthWrite: false })); b.position.set(0, 0.22, MID); beams.push(b); g.add(b); });
    g.userData.extra = t => beams.forEach((b, i) => { const a = t * 0.9 + i * Math.PI / 2; b.rotation.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); });
    const cone = (x, col) => { const c = T(G.cone(0.05, 0.14, 18), col, { at: [x, FLOOR + 0.07, -0.75] }); c.add(T(G.sph(0.018, 10, 8), C.white, { at: [0, 0.075, 0] })); return c; };
    g.add(cone(-0.35, C.gold)); g.add(cone(0.36, C.white));
  },
  bienvenida(g, I = {}) { // 27 de junio
    g.add(shell(wallpaper('trees', '#F4F2EC', '#D8CCB2', '#C9A04A'), C.wood));
    const pol = new THREE.Group(); pol.add(T(G.rbox(0.42, 0.48, 0.02, 0.01), C.white));
    // la "foto" de la polaroid: la casita de noche
    const ph = canvas(400, 340, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0B1528'); gr.addColorStop(1, '#2C3E5C'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = oroCanvas(x, 0, h * .25, w, h * .5); x.beginPath(); x.moveTo(w * .14, h * .52); x.lineTo(w * .5, h * .22); x.lineTo(w * .86, h * .52); x.fill();
      x.fillStyle = '#FBF8F2'; x.fillRect(w * .2, h * .5, w * .6, h * .5); x.fillStyle = '#A3192D'; x.fillRect(w * .43, h * .7, w * .14, h * .3);
      x.fillStyle = '#FFE2A0'; [[.27, .58], [.62, .58]].forEach(([a, b]) => x.fillRect(w * a, h * b, w * .11, h * .12)); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.31), new THREE.MeshToonMaterial({ map: ph, emissive: 0xffffff, emissiveMap: ph, emissiveIntensity: 0.25 })); pm.position.set(0, 0.04, 0.012); pol.add(pm);
    const cap = canvas(600, 120, (x, w, h) => { fitText(x, I.caption || `${I.fecha || ''} · mi primera clase`, w / 2, h * 0.68, w * 0.92, { size: h * 0.45, weight: 600, family: SERIF, color: TINTA }); });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.08), new THREE.MeshBasicMaterial({ map: cap, transparent: true })); cm.position.set(0, -0.19, 0.012); pol.add(cm);
    pol.add(T(G.rbox(0.12, 0.04, 0.01, 0.005), 0xfff1b5, { at: [0, 0.24, 0.01], rot: [0, 0, 0.1], outline: 0.004, mat: { transparent: true, opacity: 0.85 } }));
    pol.position.set(0, 0.16, BACK + 0.03); pol.rotation.z = -0.04; g.add(pol);
    const mat = canvas(400, 200, (x, w, h) => { x.fillStyle = ROJO; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, 40) : x.rect(0, 0, w, h); x.fill(); x.strokeStyle = oroCanvas(x, 0, 0, w, h); x.lineWidth = 6; x.beginPath(); x.roundRect ? x.roundRect(14, 14, w - 28, h - 28, 30) : x.rect(14, 14, w - 28, h - 28); x.stroke(); fitText(x, 'BIENVENIDA', w / 2, h * 0.6, w * 0.78, { size: h * 0.26, weight: 700, spacing: 0.22, color: MARFIL }); });
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), toon(0xffffff, { map: mat })); mm.rotation.x = -Math.PI / 2; mm.position.set(0, FLOOR + 0.006, MID + 0.15); g.add(mm);
    g.add(plant([-0.38, FLOOR, -1.2], 1.1)); g.add(plant([0.38, FLOOR, -1.2], 0.9));
    const gift = new THREE.Group(); gift.add(T(G.rbox(0.2, 0.18, 0.2, 0.02), C.white)); gift.add(T(G.rbox(0.05, 0.185, 0.205, 0.01), C.gold)); gift.add(T(G.rbox(0.205, 0.185, 0.05, 0.01), C.gold));
    [-1, 1].forEach(s => gift.add(T(G.tor(0.045, 0.015), C.wine, { at: [s * 0.04, 0.12, 0], rot: [0, 0, s * 0.6] })));
    gift.position.set(0.05, FLOOR + 0.09, MID - 0.1); bob(gift, 0.015, 3); g.add(gift);
  },
};

export function buildRoom(theme, info = {}) {
  const g = new THREE.Group();
  (THEMES[theme] || THEMES.gym)(g, info);
  const content = new THREE.Group(); content.position.z = PUSH;
  [...g.children].forEach(c => { if (!c.userData.shell) content.add(c); }); g.add(content);
  if (g.userData.extra) content.userData.update = g.userData.extra, g.userData.extra = null;
  g.userData.tick = (t) => { g.traverse(o => o.userData.update && o.userData.update(t)); g.userData.extra && g.userData.extra(t); };
  return g;
}

export function buildFoyer(name, saludo = 'Bienvenida,') {
  const g = new THREE.Group();
  const paper = wallpaper('holly', '#F8F4EE', '#C9B98F', ROJO);
  const wall = new THREE.MeshToonMaterial({ map: paper, side: THREE.BackSide, emissive: 0xffffff, emissiveMap: paper, emissiveIntensity: 0.3 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.3, 1.7), [wall, wall, toon(C.cream, { side: THREE.BackSide }), toon(C.woodD, { side: THREE.BackSide }), wall, wall]);
  box.position.set(0, 0.65, -0.85); g.add(box);
  g.add(poster(0.7, 0.42, (x, w, h) => {
    x.fillStyle = MARFIL; x.fillRect(0, 0, w, h); x.textAlign = 'center';
    fitText(x, saludo.toUpperCase(), w / 2, h * 0.4, w * 0.8, { size: h * 0.16, family: SERIF, weight: 500, spacing: 0.24, color: ROJO });
    fitText(x, name.toUpperCase(), w / 2, h * 0.78, w * 0.86, { size: h * 0.28, weight: 700, spacing: 0.1, color: oroCanvas(x, w * 0.1, h * 0.5, w * 0.9, h * 0.85) });
  }, [0, 0.78, -1.68], C.gold));
  g.add(plant([-0.36, 0, -1.4], 1.2)); g.add(plant([0.36, 0, -1.4], 1.2));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), toon(C.wine)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, -0.9); g.add(rug);
  return g;
}
export { hex };
