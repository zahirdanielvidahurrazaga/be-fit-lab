// Kit de caricatura: materiales toon de 3 tonos, contorno "inverted hull" y piezas redondeadas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Paleta SOBRIA (2-dic, pedido de Brenda): blancos y marfil, ORO que refleja (metal de verdad)
// y uno que otro detalle rojo. Los nombres viejos se conservan para no tocar cada pieza:
// pink/lilac/sky/butter/peach ahora son marfiles y champañas; rose y wine son el rojo.
export const C = {
  ink: 0x3a3029,      // contorno café tostado (antes ciruela)
  pink: 0xfbf8f2, pinkD: 0xeee6d8, rose: 0xa3192d,
  lilac: 0xf3ede3, lilacD: 0xd8cbb5,
  mint: 0xece4d4, mintD: 0x3a5547,      // mintD = verde pino apagado (follaje, guirnaldas)
  sky: 0xe9edf2, skyD: 0xb9c2cf,
  butter: 0xf4ead2, butterD: 0xd2b26a,
  peach: 0xf6efe4, orange: 0xd9822b,
  cream: 0xfbf6ee, white: 0xfffdf9,
  wood: 0xd8c3a5, woodD: 0xa98a68,
  gold: 0xe9c46a, skin: 0xf6d2bf, hair: 0x5e3a2e,
  wine: 0xa3192d, pine: 0x2f4a3d, pineD: 0x22382e, night: 0x1b2232,
};
export const ROJO = '#A3192D', ROJO_O = '#7A1020';
// Oro "impreso" para texturas de canvas (no reflejan, así que se simula el brillo con degradado)
export function oroCanvas(x, x0, y0, x1, y1) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  [[0, '#7C5A1C'], [0.16, '#B8892F'], [0.3, '#E9CC82'], [0.38, '#FFF3CF'], [0.46, '#D6AE55'], [0.62, '#9A6F24'], [0.78, '#E2C070'], [0.88, '#F6E2A6'], [1, '#8F6A28']].forEach(([p, c]) => g.addColorStop(p, c));
  return g;
}

const grad = (() => {
  const d = new Uint8Array([120, 200, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();

const mats = new Map();
// Oro de verdad: metal que refleja el entorno (scene.environment se pone en experiencia.js).
// Todo lo que pide C.gold sin textura sale de aquí, así cada pieza dorada brilla sin tocarla.
function oro(extra = {}) {
  return new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: 0.24, envMapIntensity: 1.15,
    emissive: extra.emissive ?? 0x000000, emissiveIntensity: extra.emissiveIntensity ?? 0 });
}
export function toon(color, extra = {}) {
  const key = color + '|' + JSON.stringify(extra, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (!mats.has(key)) mats.set(key, color === C.gold && !extra.map ? oro(extra) : new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra }));
  return mats.get(key);
}
// Al salir de la casa: cada visita crea texturas nuevas (uuid nuevo) y el caché crecería sin fin.
export function soltarMateriales() { mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); mats.clear(); }

const outlines = new Map();
function outlineMat(t) {
  if (!outlines.has(t)) {
    outlines.set(t, new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(C.ink) }, t: { value: t } },
      // con búfer de profundidad logarítmico (precisión en celulares): hay que incluir sus fragmentos
      vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform float t; void main(){ vec3 p = position + normal * t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 c; void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor = vec4(c, 1.0); }',
      side: THREE.BackSide,
    }));
  }
  return outlines.get(t);
}

// Malla toon con contorno. o: {outline, shadow, mat, at:[x,y,z], rot:[x,y,z], scale}
export function T(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, color && color.isMaterial ? color : toon(color, o.mat || {}));
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (o.outline !== 0) { const ol = new THREE.Mesh(geo, outlineMat(o.outline ?? 0.012)); ol.raycast = () => {}; m.add(ol); }
  if (o.at) m.position.set(...o.at);
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale);
  return m;
}

export const G = {
  rbox: (w, h, d, r = 0.04, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)),
  sph: (r, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h),
  cyl: (a, b, h, s = 28) => new THREE.CylinderGeometry(a, b, h, s),
  cone: (r, h, s = 28) => new THREE.ConeGeometry(r, h, s),
  tor: (r, t, rs = 14, ts = 36, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc),
  cap: (r, l, s = 10) => new THREE.CapsuleGeometry(r, l, s, 20),
};

// Carita de caricatura (ojos, mejillas y sonrisa) mirando a +z
export function face(s = 1, { cheeks = true } = {}) {
  const g = new THREE.Group();
  [-1, 1].forEach(x => {
    g.add(T(G.sph(0.022 * s, 12, 10), C.ink, { outline: 0, at: [x * 0.06 * s, 0.02 * s, 0], shadow: false }));
    g.add(T(G.sph(0.007 * s, 8, 6), C.white, { outline: 0, at: [x * 0.06 * s + 0.006 * s, 0.03 * s, 0.018 * s], shadow: false }));
    if (cheeks) g.add(T(G.sph(0.02 * s, 12, 8), 0xeea39a, { outline: 0, at: [x * 0.1 * s, -0.025 * s, -0.004 * s], scale: [1, 0.6, 0.3], shadow: false }));
  });
  g.add(T(G.tor(0.032 * s, 0.008 * s, 8, 16, Math.PI), C.ink, { outline: 0, at: [0, -0.02 * s, 0], rot: [0, 0, Math.PI], shadow: false }));
  return g;
}

// Texturas de canvas
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const hex = n => '#' + n.toString(16).padStart(6, '0');

export function wallpaper(kind, a, b, c = '#A3192D') {
  return canvas(512, 512, (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.strokeStyle = b; x.lineCap = 'round'; x.lineJoin = 'round';
    const grid = (n, fn) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cw = w / n; fn(cw * (i + 0.5) + (j % 2) * cw / 2, cw * (j + 0.5), cw, (i + j) % 3); } };
    if (kind === 'snow') grid(5, (cx, cy, cw, k) => { const r = cw * (k === 0 ? 0.26 : 0.18); x.lineWidth = 5; for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3, ex = cx + Math.cos(an) * r, ey = cy + Math.sin(an) * r; x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();
      const mx = cx + Math.cos(an) * r * 0.6, my = cy + Math.sin(an) * r * 0.6; [-1, 1].forEach(d => { x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(an + d * 0.7) * r * 0.32, my + Math.sin(an + d * 0.7) * r * 0.32); x.stroke(); }); } });
    if (kind === 'trees') grid(5, (cx, cy, cw, k) => { const s = cw * 0.32; x.fillStyle = b; [[0, 0.55], [0.25, 0.75], [0.5, 1]].forEach(([o, f]) => { x.beginPath(); x.moveTo(cx, cy - s + o * s * 0.9); x.lineTo(cx - s * 0.62 * f, cy - s * 0.2 + o * s * 0.9); x.lineTo(cx + s * 0.62 * f, cy - s * 0.2 + o * s * 0.9); x.fill(); });
      x.fillRect(cx - s * 0.08, cy + s * 0.68, s * 0.16, s * 0.22); x.fillStyle = c; x.beginPath(); x.arc(cx, cy - s - 4, 6, 0, 7); x.fill(); });
    if (kind === 'ornaments') grid(4, (cx, cy, cw, k) => { const r = cw * 0.17; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - cw * 0.5); x.lineTo(cx, cy - r - 6); x.stroke();
      x.fillStyle = k === 1 ? c : b; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = a; x.fillRect(cx - r * 0.35, cy - r - 8, r * 0.7, 9); x.globalAlpha = 0.35; x.beginPath(); x.arc(cx - r * 0.35, cy - r * 0.35, r * 0.25, 0, 7); x.fill(); x.globalAlpha = 1; });
    if (kind === 'holly') grid(5, (cx, cy, cw) => { const s = cw * 0.2; x.fillStyle = b; [-1, 1].forEach(d => { x.beginPath(); x.ellipse(cx + d * s * 0.7, cy, s * 0.75, s * 0.32, d * 0.5, 0, 7); x.fill(); });
      x.fillStyle = c; [[0, -0.25], [-0.25, 0.12], [0.25, 0.12]].forEach(([ox, oy]) => { x.beginPath(); x.arc(cx + ox * s, cy + oy * s - s * 0.1, s * 0.2, 0, 7); x.fill(); }); });
    if (kind === 'canes') grid(4, (cx, cy, cw, k) => { const s = cw * 0.24; x.lineWidth = 11; x.strokeStyle = k === 1 ? c : b; x.beginPath(); x.moveTo(cx + s * 0.4, cy + s); x.lineTo(cx + s * 0.4, cy - s * 0.4); x.arc(cx, cy - s * 0.4, s * 0.4, 0, Math.PI, true); x.stroke(); });
    if (kind === 'gifts') grid(4, (cx, cy, cw, k) => { const s = cw * 0.2; x.fillStyle = k === 1 ? c : b; x.fillRect(cx - s, cy - s * 0.8, s * 2, s * 1.7); x.fillStyle = a; x.fillRect(cx - s * 0.15, cy - s * 0.8, s * 0.3, s * 1.7); x.fillRect(cx - s, cy - s * 0.1, s * 2, s * 0.25);
      x.strokeStyle = k === 1 ? c : b; x.lineWidth = 5; [-1, 1].forEach(d => { x.beginPath(); x.ellipse(cx + d * s * 0.35, cy - s, s * 0.35, s * 0.2, d * 0.5, 0, 7); x.stroke(); }); });
    if (kind === 'xstars') grid(5, (cx, cy, cw, k) => { const r = cw * (k === 0 ? 0.2 : 0.12); x.fillStyle = k === 2 ? c : b; x.beginPath(); x.moveTo(cx, cy - r); x.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy); x.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r); x.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy); x.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r); x.fill();
      x.beginPath(); x.arc(cx + cw * 0.35, cy + cw * 0.3, 4, 0, 7); x.fill(); });
    if (kind === 'dots') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(32 + i * 64 + (j % 2) * 32, 32 + j * 64, 11, 0, 7); x.fill(); } }
    if (kind === 'stripes') { for (let i = 0; i < 8; i++) if (i % 2) x.fillRect(i * 64, 0, 64, h); }
    if (kind === 'check') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64); }
    if (kind === 'hearts' || kind === 'stars') {
      x.font = '44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const cx = 42 + i * 86 + (j % 2) * 43, cy = 42 + j * 86;
        if (kind === 'hearts') { x.beginPath(); x.moveTo(cx, cy + 12); x.bezierCurveTo(cx - 22, cy - 2, cx - 12, cy - 20, cx, cy - 8); x.bezierCurveTo(cx + 12, cy - 20, cx + 22, cy - 2, cx, cy + 12); x.fill(); }
        else { x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, an = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } x.fill(); }
      }
    }
    if (kind === 'waves') { x.lineWidth = 14; for (let j = 0; j < 8; j++) { x.beginPath(); for (let i = 0; i <= w; i += 8) x.lineTo(i, 32 + j * 64 + Math.sin(i / 32) * 12); x.stroke(); } }
    if (kind === 'diamond') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { x.beginPath(); x.moveTo(i * 64 + 32, j * 64); x.lineTo(i * 64 + 64, j * 64 + 32); x.lineTo(i * 64 + 32, j * 64 + 64); x.lineTo(i * 64, j * 64 + 32); x.fill(); } }
  });
}

// Estrellita de 4 puntas para los brillos
export const sparkleTex = (() => canvas(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.beginPath();
  x.moveTo(64, 0); x.quadraticCurveTo(70, 58, 128, 64); x.quadraticCurveTo(70, 70, 64, 128); x.quadraticCurveTo(58, 70, 0, 64); x.quadraticCurveTo(58, 58, 64, 0); x.fill();
}))();
export const dotTex = (() => canvas(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
}))();

// Texto en canvas que nunca se sale: mide y encoge la letra hasta que quepa
export function fitText(x, text, cx, y, maxW, { size = 40, weight = 600, family = '"Cinzel", Georgia, serif', italic = false, spacing = 0, color } = {}) {
  let sz = size;
  for (; sz > 8; sz -= 1) {
    x.font = `${italic ? 'italic ' : ''}${weight} ${sz}px ${family}`;
    try { x.letterSpacing = `${spacing * sz}px`; } catch (e) {}
    const w = x.measureText(text).width - spacing * sz;
    if (w <= maxW) break;
  }
  if (color) x.fillStyle = color;
  x.textAlign = 'center';
  // con letterSpacing el texto se corre a la izquierda medio espaciado: se compensa
  x.fillText(text, cx + (spacing * sz) / 2, y);
  try { x.letterSpacing = '0px'; } catch (e) {}
  return sz;
}
// Cinzel = la letra del logo ("BE FIT LAB"). Ya no hay manuscrita: SCRIPT queda como alias.
export const SERIF = '"Cinzel", Georgia, serif';
export const SCRIPT = SERIF;
