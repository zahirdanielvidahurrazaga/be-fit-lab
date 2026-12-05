// Historias para Instagram (1080×1920). Se dibujan en un canvas 2D encima de una foto del 3D.
// Paleta sobria (2-dic): azul noche, marfil, oro de foil y toques de rojo. Letra: Cinzel (la del logo) + Inter.
const W = 1080, H = 1920;
const F = { display: '"Cinzel", Georgia, serif', sans: '"Inter", system-ui, sans-serif' };
const COL = { wine: '#A3192D', wineD: '#7A1020', paper: '#FFFDF9', cream: '#FBF6EE', gold: '#D9B45F', goldL: '#F6E2A6', ink: '#2B2620', warm: '#5E554B', muted: '#7A7064', ivory: '#E9DFCD' };

// oro de foil: degradado con brillo. `profundo` = más oscuro, para que se lea sobre papel blanco
function foil(x, x0, y0, x1, y1, profundo = false) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  (profundo
    ? [[0, '#5E420F'], [0.16, '#8F6622'], [0.3, '#C99A3E'], [0.38, '#F0D488'], [0.46, '#B58A36'], [0.62, '#7A5517'], [0.78, '#E2C070'], [0.88, '#F5E1A4'], [1, '#946A25']]
    : [[0, '#B8892F'], [0.16, '#E9CC82'], [0.3, '#FFF3CF'], [0.42, '#D6AE55'], [0.58, '#9A6F24'], [0.74, '#F6E2A6'], [0.84, '#FFF6DB'], [1, '#B58A36']]).forEach(([p, c]) => g.addColorStop(p, c));
  return g;
}
const foilTexto = (x, cx, y, size, ancho, profundo) => foil(x, cx - ancho / 2, y - size, cx + ancho / 2, y, profundo);

function fit(x, text, cx, y, maxW, { size, weight = 600, family = F.display, italic = false, spacing = 0, color, align = 'center' }) {
  let sz = size;
  for (; sz > 10; sz -= 2) { x.font = `${italic ? 'italic ' : ''}${weight} ${sz}px ${family}`; try { x.letterSpacing = `${spacing * sz}px`; } catch (e) {} if (x.measureText(text).width - spacing * sz <= maxW) break; }
  x.fillStyle = color; x.textAlign = align; x.fillText(text, cx + (align === 'center' ? spacing * sz / 2 : 0), y); try { x.letterSpacing = '0px'; } catch (e) {}
  return sz;
}
function wrap(x, text, cx, y, maxW, lh, maxLines, { size, family = F.sans, weight = 400, color }) {
  x.font = `${weight} ${size}px ${family}`; x.fillStyle = color; x.textAlign = 'center';
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => x.fillText(i === maxLines - 1 && lines.length > maxLines ? l + '…' : l, cx, y + i * lh));
  return Math.min(lines.length, maxLines);
}
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function sparkle(x, cx, cy, r, color) { x.fillStyle = color; x.beginPath(); x.moveTo(cx, cy - r); x.quadraticCurveTo(cx + r * .12, cy - r * .12, cx + r, cy); x.quadraticCurveTo(cx + r * .12, cy + r * .12, cx, cy + r); x.quadraticCurveTo(cx - r * .12, cy + r * .12, cx - r, cy); x.quadraticCurveTo(cx - r * .12, cy - r * .12, cx, cy - r); x.fill(); }
function sky(x, seed = 1) { let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 70; i++) { const r = 2 + rnd() * 4; x.globalAlpha = 0.35 + rnd() * 0.6; sparkle(x, rnd() * W, rnd() * H, r * (rnd() > 0.9 ? 4 : 1), rnd() > 0.5 ? COL.gold : '#FFF4E2'); } x.globalAlpha = 1; }

// lacre rojo con el durazno grabado
function lacre(x, cx, cy, r, logo) {
  x.save(); x.shadowColor = 'rgba(60,0,10,.4)'; x.shadowBlur = 16; x.shadowOffsetY = 6;
  const g = x.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, '#C8304A'); g.addColorStop(0.5, COL.wine); g.addColorStop(1, COL.wineD);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore();
  x.strokeStyle = 'rgba(163,25,45,.55)'; x.lineWidth = 7; x.beginPath(); x.arc(cx, cy, r + 4, 0, 7); x.stroke();
  if (logo) { const c = document.createElement('canvas'); c.width = c.height = 128; const t = c.getContext('2d'); t.drawImage(logo, 0, 0, 128, 128); t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgba(70,0,10,.62)'; t.fillRect(0, 0, 128, 128); const s = r * 1.15; x.drawImage(c, cx - s / 2, cy - s / 2, s, s); }
}

let ENC = 'MI TEMPORADA BE FIT';
function header(x, logo, dark = true) {
  const c = dark ? COL.cream : COL.ink;
  x.fillStyle = 'rgba(255,253,249,.96)'; x.beginPath(); x.arc(W / 2, 128, 46, 0, 7); x.fill();
  x.strokeStyle = foil(x, W / 2 - 50, 80, W / 2 + 50, 176); x.lineWidth = 4; x.beginPath(); x.arc(W / 2, 128, 48, 0, 7); x.stroke();
  if (logo) x.drawImage(logo, W / 2 - 36, 92, 72, 72);
  fit(x, ENC, W / 2, 232, 700, { size: 28, weight: 500, family: F.sans, spacing: 0.34, color: c });
}
function footer(x, dark = true) { fit(x, '@befitlab  ·  #MiTemporadaBeFit', W / 2, H - 92, 800, { size: 30, weight: 400, family: F.sans, spacing: 0.06, color: dark ? 'rgba(251,246,238,.85)' : COL.muted }); }

// sobre marfil con carta y lacre (como la tarjeta de la app)
function letter(x, top, { eye, big, label, sub, logo }) {
  const L = 110, R = W - 110, pk = 200, bottom = H - 190;
  // fondo del sobre con el forro dorado asomando
  x.fillStyle = COL.ivory; rr(x, L - 30, bottom - pk - 140, R - L + 60, pk + 140, 26); x.fill();
  x.save(); x.globalAlpha = 0.6; x.fillStyle = foil(x, L, 0, R, 0); x.beginPath(); x.moveTo(L - 12, bottom - pk - 140); x.lineTo(R + 12, bottom - pk - 140); x.lineTo(W / 2, bottom - pk - 56); x.closePath(); x.fill(); x.restore();
  // carta con doble filo
  x.save(); x.shadowColor = 'rgba(20,20,40,.35)'; x.shadowBlur = 40; x.fillStyle = COL.paper; rr(x, L, top, R - L, bottom - top - 40, 10); x.fill(); x.restore();
  x.strokeStyle = foil(x, L, top, R, bottom); x.lineWidth = 4; rr(x, L + 18, top + 18, R - L - 36, bottom - top - 76, 6); x.stroke();
  x.strokeStyle = 'rgba(190,150,70,.3)'; x.lineWidth = 1.5; rr(x, L + 30, top + 30, R - L - 60, bottom - top - 100, 4); x.stroke();
  let y = top + 116;
  fit(x, eye.toUpperCase(), W / 2, y, 700, { size: 34, weight: 500, spacing: 0.28, color: COL.wine }); y += big.length > 9 ? 150 : 214;
  const sz = big.length > 9 ? 108 : 176;
  fit(x, big, W / 2, y, 760, { size: sz, weight: 600, color: foilTexto(x, W / 2, y, sz, 760, true) }); y += 72;
  fit(x, label.toUpperCase(), W / 2, y, 760, { size: 30, weight: 500, family: F.sans, spacing: 0.24, color: COL.warm }); y += 50;
  x.fillStyle = foil(x, W / 2 - 46, 0, W / 2 + 46, 0); x.fillRect(W / 2 - 46, y, 92, 3); y += 66;
  if (sub) wrap(x, sub, W / 2, y, 700, 50, 3, { size: 36, color: COL.muted });
  // bolsillo marfil
  const g = x.createLinearGradient(0, bottom - pk, 0, bottom); g.addColorStop(0, '#F3ECDF'); g.addColorStop(1, '#E6DCCB');
  x.fillStyle = g; x.beginPath(); x.moveTo(L - 30, bottom - pk); x.lineTo(W / 2, bottom - pk * 0.45); x.lineTo(R + 30, bottom - pk); x.lineTo(R + 30, bottom - 20); x.arcTo(R + 30, bottom + 6, R, bottom + 6, 26); x.lineTo(L, bottom + 6); x.arcTo(L - 30, bottom + 6, L - 30, bottom - 20, 26); x.closePath(); x.fill();
  lacre(x, W / 2, bottom - pk * 0.45, 44, logo);
}

// ---------- piezas de la historia "mis números" (árbol de Navidad) ----------
function moño(x, cx, cy, s, col, colD) {
  x.save(); x.translate(cx, cy);
  x.fillStyle = colD; [-1, 1].forEach(d => { x.beginPath(); x.moveTo(0, 0); x.lineTo(d * s * 0.62, s * 1.15); x.lineTo(d * s * 0.36, s * 1.02); x.lineTo(d * s * 0.22, s * 1.24); x.lineTo(d * s * 0.06, s * 0.1); x.closePath(); x.fill(); });
  x.fillStyle = col; [-1, 1].forEach(d => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(d * s * 0.35, -s * 0.8, d * s * 1.25, -s * 0.62, d * s * 1.05, 0); x.bezierCurveTo(d * s * 1.25, s * 0.6, d * s * 0.35, s * 0.55, 0, 0); x.fill(); });
  x.fillStyle = 'rgba(0,0,0,.18)'; [-1, 1].forEach(d => { x.beginPath(); x.ellipse(d * s * 0.5, s * 0.05, s * 0.16, s * 0.26, 0, 0, 7); x.fill(); });
  x.fillStyle = colD; rr(x, -s * 0.2, -s * 0.24, s * 0.4, s * 0.48, s * 0.14); x.fill();
  x.restore();
}
const TRAZO = '#2B2620';
// un piso del árbol: arriba angosto, abajo ancho con orilla de ondas (caricatura con contorno tostado)
function piso(x, cx, yT, yB, hwT, hwB, color, colorL, ondas) {
  const camino = () => { x.beginPath(); if (hwT < 1) { x.moveTo(cx - 14, yT + 16); x.quadraticCurveTo(cx, yT - 6, cx + 14, yT + 16); } else { x.moveTo(cx - hwT, yT + 14); x.quadraticCurveTo(cx - hwT, yT, cx - hwT + 18, yT); x.lineTo(cx + hwT - 18, yT); x.quadraticCurveTo(cx + hwT, yT, cx + hwT, yT + 14); } x.lineTo(cx + hwB, yB);
    const paso = (2 * hwB) / ondas; for (let k = 0; k < ondas; k++) { const x0 = cx + hwB - k * paso; x.quadraticCurveTo(x0 - paso / 2, yB + 34, x0 - paso, yB); } x.closePath(); };
  x.save(); x.shadowColor = 'rgba(40,36,28,.28)'; x.shadowBlur = 30; x.shadowOffsetY = 14;
  const g = x.createLinearGradient(0, yT, 0, yB + 30); g.addColorStop(0, colorL); g.addColorStop(1, color); x.fillStyle = g; camino(); x.fill(); x.restore();
  x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = TRAZO; camino(); x.stroke();
  // nieve en la parte de arriba del piso
  x.save(); camino(); x.clip(); x.fillStyle = 'rgba(255,255,255,.9)'; if (hwT < 1) { x.beginPath(); x.moveTo(cx - 80, yT); x.lineTo(cx + 80, yT); x.lineTo(cx + 80, yT + 70); x.quadraticCurveTo(cx + 40, yT + 110, cx + 10, yT + 80); x.quadraticCurveTo(cx - 20, yT + 112, cx - 80, yT + 76); x.closePath(); x.fill(); } else { x.beginPath(); x.moveTo(cx - hwT - 40, yT - 10); x.lineTo(cx + hwT + 40, yT - 10);
  const n = 5; for (let k = 0; k <= n; k++) { const px = cx + hwT + 20 - (k * (2 * hwT + 40)) / n; x.quadraticCurveTo(px + (2 * hwT + 40) / n / 2, yT + 30, px, yT + 16); } x.closePath(); x.fill(); } x.restore();
  // foquitos de luz cálida colgando de cada onda + esferas roja y dorada en las puntas
  const focos = ['#F2D27E', '#FFF4D6', '#E9C46A', '#FFF4D6'], paso = (2 * hwB) / ondas;
  for (let k = 1; k < ondas; k++) { const px = cx + hwB - k * paso, c = focos[k % 4];
    x.save(); x.shadowColor = c; x.shadowBlur = 24; x.fillStyle = c; x.beginPath(); x.ellipse(px, yB + 14, 8, 12, 0, 0, 7); x.fill(); x.restore(); x.fillStyle = '#8C7A6B'; x.fillRect(px - 5, yB - 2, 10, 6); }
  [[-1, COL.wine], [1, null]].forEach(([d, c]) => { const bx = cx + d * (hwB - 6), by = yB + 40;
    x.strokeStyle = TRAZO; x.lineWidth = 2.5; x.beginPath(); x.moveTo(bx, yB + 4); x.lineTo(bx, by - 22); x.stroke();
    x.fillStyle = c || foil(x, bx - 22, by - 22, bx + 22, by + 22); x.beginPath(); x.arc(bx, by, 22, 0, 7); x.fill(); x.lineWidth = 4; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(bx - 8, by - 8, 7, 4, -0.6, 0, 7); x.fill(); });
}
function estrella(x, cx, cy, R) {
  x.save(); const g = x.createRadialGradient(cx, cy, 10, cx, cy, R * 2.4); g.addColorStop(0, 'rgba(255,226,160,.75)'); g.addColorStop(1, 'rgba(255,226,160,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 2.4, 0, 7); x.fill();
  x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.48 : R, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath();
  x.fillStyle = foil(x, cx - R, cy - R, cx + R, cy + R); x.fill(); x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = TRAZO; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(cx - R * 0.22, cy - R * 0.28, R * 0.16, R * 0.07, -0.7, 0, 7); x.fill();
  x.restore();
}
function regalo(x, X, Y, w, h, caja, cinta, cintaD) {
  x.fillStyle = caja; rr(x, X, Y, w, h, 10); x.fill(); x.lineWidth = 5; x.strokeStyle = TRAZO; x.stroke();
  x.fillStyle = caja; rr(x, X - 8, Y - 22, w + 16, 30, 8); x.fill(); x.stroke();
  x.fillStyle = cinta; x.fillRect(X + w / 2 - 11, Y - 22, 22, h + 22); x.strokeRect(X + w / 2 - 11, Y - 22, 22, h + 22);
  moño(x, X + w / 2, Y - 24, 28, cinta, cintaD);
}
function nieve(x) {
  x.save(); x.fillStyle = '#FFFFFF'; x.shadowColor = 'rgba(150,130,90,.28)'; x.shadowBlur = 24;
  x.beginPath(); x.moveTo(0, H); x.lineTo(0, H - 300);
  [[200, H - 360, 420, H - 300], [640, H - 250, 820, H - 310], [960, H - 350, 1080, H - 290]].forEach(([a, b, c2, d]) => x.quadraticCurveTo(a, b, c2, d));
  x.lineTo(W, H); x.closePath(); x.fill(); x.restore();
}
// fondo marfil con destellos dorados (antes rosa)
function cielo(x) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFFDF9'); g.addColorStop(0.55, '#F7F1E6'); g.addColorStop(1, '#EDE4D4'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  let s = 21; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 14; i++) { const cx = rnd() * W, cy = rnd() * H * 0.8, r = 40 + rnd() * 110;
    const b = x.createRadialGradient(cx, cy, 0, cx, cy, r); b.addColorStop(0, 'rgba(217,180,95,.2)'); b.addColorStop(1, 'rgba(217,180,95,0)'); x.fillStyle = b; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(201,160,74,.55)'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + rnd() * 0.5; x.beginPath(); x.arc(rnd() * W, rnd() * H, 1.5 + rnd() * 3.5, 0, 7); x.fill(); } x.globalAlpha = 1;
  for (let i = 0; i < 12; i++) sparkle(x, rnd() * W, rnd() * H * 0.7, 6 + rnd() * 12, 'rgba(201,160,74,.75)');
}

export function roomStoryText(win, i) { return { eye: `Ventana ${i + 1}`, big: win.big, label: win.label, sub: win.sub }; }

export function makeStory(kind, o) {
  ENC = o.encabezado || 'MI TEMPORADA BE FIT';
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  if (kind === 'room') {
    x.drawImage(o.bg, 0, 0, W, H);
    let g = x.createLinearGradient(0, 0, 0, 440); g.addColorStop(0, 'rgba(5,10,22,.88)'); g.addColorStop(0.55, 'rgba(5,10,22,.55)'); g.addColorStop(1, 'rgba(5,10,22,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 440);
    g = x.createLinearGradient(0, 820, 0, H); g.addColorStop(0, 'rgba(5,10,22,0)'); g.addColorStop(1, 'rgba(5,10,22,.78)'); x.fillStyle = g; x.fillRect(0, 820, W, H - 820);
    header(x, o.logo); letter(x, 900, o); footer(x);
  }
  if (kind === 'house') {
    x.drawImage(o.bg, 0, 0, W, H);
    // degradado oscuro más largo detrás del título para que se lea aunque haya foquitos detrás
    const g = x.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(5,10,22,.9)'); g.addColorStop(0.55, 'rgba(5,10,22,.62)'); g.addColorStop(1, 'rgba(5,10,22,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 720);
    header(x, o.logo);
    x.save(); x.shadowColor = 'rgba(5,10,22,.85)'; x.shadowBlur = 18;
    fit(x, 'LA CASA DE', W / 2, 360, 800, { size: 40, weight: 500, spacing: 0.32, color: COL.goldL });
    fit(x, o.name.toUpperCase(), W / 2, 500, 940, { size: 120, weight: 600, spacing: 0.03, color: foilTexto(x, W / 2, 500, 120, 940) });
    fit(x, `${o.opened} DE ${o.total} VENTANAS ABIERTAS`, W / 2, 576, 800, { size: 30, weight: 500, family: F.sans, spacing: 0.24, color: COL.cream });
    x.restore();
    const b = x.createLinearGradient(0, H - 260, 0, H); b.addColorStop(0, 'rgba(5,10,22,0)'); b.addColorStop(1, 'rgba(5,10,22,.82)'); x.fillStyle = b; x.fillRect(0, H - 260, W, 260);
    footer(x);
  }
  if (kind === 'numbers') {
    // árbol de Navidad: cada piso trae un dato; estrella dorada y regalos abajo
    cielo(x);
    // logo arriba como sello: medallón marfil con aro de oro y una ramita de pino a cada lado
    x.save(); x.shadowColor = 'rgba(90,70,30,.25)'; x.shadowBlur = 22; x.shadowOffsetY = 6; x.fillStyle = COL.paper; x.beginPath(); x.arc(W / 2, 92, 50, 0, 7); x.fill(); x.restore();
    x.strokeStyle = foil(x, W / 2 - 52, 40, W / 2 + 52, 144); x.lineWidth = 4; x.beginPath(); x.arc(W / 2, 92, 50, 0, 7); x.stroke();
    if (o.logo) x.drawImage(o.logo, W / 2 - 34, 58, 68, 68);
    [-1, 1].forEach(d => { x.save(); x.translate(W / 2 + d * 62, 96); x.scale(d, 1); x.strokeStyle = '#3A5547'; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(40, -6, 78, 4); x.stroke();
      for (let k = 0; k < 5; k++) { const t = 10 + k * 15; x.beginPath(); x.moveTo(t, -1); x.lineTo(t + 12, -14); x.moveTo(t, 1); x.lineTo(t + 12, 13); x.stroke(); }
      x.fillStyle = COL.wine; x.beginPath(); x.arc(80, 4, 6, 0, 7); x.fill(); x.restore(); });
    fit(x, 'BE FIT LAB', W / 2, 186, 600, { size: 24, weight: 500, family: F.sans, spacing: 0.42, color: '#8F6A28' });
    fit(x, (o.story.k || 'Mi temporada').toUpperCase(), W / 2, 262, 900, { size: 40, weight: 500, spacing: 0.26, color: COL.wine });
    fit(x, o.name.toUpperCase(), W / 2, 360, 940, { size: 92, weight: 600, spacing: 0.03, color: foilTexto(x, W / 2, 360, 92, 940, true) });
    const cx = W / 2;
    nieve(x);
    // tronco y regalos (detrás de los pisos de abajo)
    x.fillStyle = '#8A5A48'; rr(x, cx - 60, 1480, 120, 130, 12); x.fill(); x.lineWidth = 6; x.strokeStyle = TRAZO; x.stroke();
    // pisos de abajo hacia arriba para que el de arriba tape al de abajo
    const P = [
      { yT: 1230, yB: 1490, hwT: 340, hwB: 470, c: '#2C4536', l: '#425E4C', ondas: 9 },
      { yT: 995, yB: 1255, hwT: 270, hwB: 425, c: '#324C3C', l: '#486552', ondas: 8 },
      { yT: 765, yB: 1020, hwT: 195, hwB: 370, c: '#385342', l: '#4F6C58', ondas: 7 },
      { yT: 470, yB: 800, hwT: 0, hwB: 310, c: '#3E5A48', l: '#56735E', ondas: 6 },
    ];
    P.forEach(p => piso(x, cx, p.yT, p.yB, p.hwT, p.hwB, p.c, p.l, p.ondas));
    const oroR = foil(x, 0, 1500, W, 1700);
    regalo(x, 150, 1560, 170, 120, COL.paper, COL.wine, COL.wineD); regalo(x, 340, 1600, 120, 90, oroR, COL.paper, '#CFC3AA');
    regalo(x, 640, 1595, 130, 95, COL.wine, oroR, '#8F6A28'); regalo(x, 790, 1550, 160, 130, '#F3ECDF', oroR, '#8F6A28');
    estrella(x, cx, 462, 70);
    // datos: número grande arriba; los demás de dos en dos
    const crema = '#FFF8F0', oro = '#F6E2A6';
    x.save(); x.shadowColor = 'rgba(20,20,15,.35)'; x.shadowBlur = 14; x.shadowOffsetY = 3;
    fit(x, o.story.big, cx, 728, 330, { size: 120, weight: 500, color: foilTexto(x, cx, 728, 120, 330) });
    fit(x, o.story.bigl.toUpperCase(), cx, 774, 440, { size: 21, weight: 600, family: F.sans, spacing: 0.16, color: oro });
    const pick = (o.destacados || ['coach', 'disciplina', 'hora', 'racha', 'mes', 'cafe']).map(id => o.windows.find(w => w.id === id)).filter(Boolean).slice(0, 6);
    const filas = [{ y: 930, dx: 145, mw: 240 }, { y: 1160, dx: 190, mw: 290 }, { y: 1395, dx: 225, mw: 320 }];
    pick.forEach((w, i) => { const f = filas[Math.floor(i / 2)], px = cx + (i % 2 ? f.dx : -f.dx);
      fit(x, w.big, px, f.y, f.mw, { size: 58, weight: 600, color: crema });
      fit(x, w.label.toUpperCase(), px, f.y + 44, f.mw, { size: 20, weight: 600, family: F.sans, spacing: 0.12, color: oro }); });
    x.restore();
    fit(x, '@befitlab  ·  #MiTemporadaBeFit', W / 2, H - 104, 800, { size: 28, weight: 500, family: F.sans, spacing: 0.06, color: COL.wine });
    fit(x, 'Una experiencia de KaiZen', W / 2, H - 58, 600, { size: 24, weight: 400, family: F.sans, spacing: 0.14, color: COL.muted });
  }
  if (kind === 'rank') {
    const g = x.createRadialGradient(W / 2, 760, 50, W / 2, 760, 1100); g.addColorStop(0, '#24365A'); g.addColorStop(0.5, '#0E1830'); g.addColorStop(1, '#050A14'); x.fillStyle = g; x.fillRect(0, 0, W, H); sky(x, 7);
    header(x, o.logo);
    fit(x, 'LA NÚMERO', W / 2, 500, 800, { size: 48, weight: 500, spacing: 0.32, color: COL.goldL });
    x.save(); x.shadowColor = 'rgba(255,210,140,.5)'; x.shadowBlur = 60; fit(x, String(o.pos || 1), W / 2, 1000, 900, { size: 500, weight: 500, color: foilTexto(x, W / 2, 1000, 500, 700) }); x.restore();
    fit(x, (o.win ? o.win.label : '').toUpperCase(), W / 2, 1100, 800, { size: 40, weight: 500, family: F.sans, spacing: 0.24, color: COL.cream });
    wrap(x, o.win ? o.win.sub : '', W / 2, 1240, 760, 70, 2, { size: 52, family: F.sans, weight: 300, color: COL.goldL });
    fit(x, o.name.toUpperCase(), W / 2, 1500, 940, { size: 104, weight: 600, spacing: 0.03, color: foilTexto(x, W / 2, 1500, 104, 940) });
    footer(x);
  }
  return c.toDataURL('image/jpeg', 0.9);
}
