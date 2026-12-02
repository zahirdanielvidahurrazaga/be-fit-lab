// Historias para Instagram (1080×1920). Se dibujan en un canvas 2D encima de una foto del 3D.
const W = 1080, H = 1920;
const F = { display: '"Bodoni Moda", Georgia, serif', script: '"Allura", cursive', sans: '"Jost", system-ui, sans-serif' };
const COL = { wine: '#8E2F3C', wineD: '#6E2230', paper: '#FFFBF6', cream: '#FBF5EE', gold: '#E0B45C', blush: '#F2C9C2', plum: '#4A2C34', ink: '#2A1E22', muted: '#6E5A5F' };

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

let ENC = 'MI TEMPORADA BE FIT';
function header(x, logo, dark = true) {
  const c = dark ? COL.cream : COL.wineD;
  x.fillStyle = 'rgba(251,245,238,.95)'; x.beginPath(); x.arc(W / 2, 128, 46, 0, 7); x.fill();
  if (logo) x.drawImage(logo, W / 2 - 36, 92, 72, 72);
  fit(x, ENC, W / 2, 232, 700, { size: 28, weight: 500, family: F.sans, spacing: 0.34, color: c });
}
function footer(x, dark = true) { fit(x, '@befitlab  ·  #MiTemporadaBeFit', W / 2, H - 92, 800, { size: 30, weight: 400, family: F.sans, spacing: 0.06, color: dark ? 'rgba(251,245,238,.85)' : COL.muted }); }

// sobre con carta (como la tarjeta de la app)
function letter(x, top, { eye, big, label, sub }) {
  const L = 110, R = W - 110, pk = 200, bottom = H - 190;
  // fondo del sobre
  x.fillStyle = COL.wineD; rr(x, L - 30, bottom - pk - 140, R - L + 60, pk + 140, 26); x.fill();
  // carta
  x.save(); x.shadowColor = 'rgba(40,10,20,.35)'; x.shadowBlur = 40; x.fillStyle = COL.paper; rr(x, L, top, R - L, bottom - top - 40, 14); x.fill(); x.restore();
  x.strokeStyle = 'rgba(224,180,92,.8)'; x.lineWidth = 2.5; rr(x, L + 18, top + 18, R - L - 36, bottom - top - 76, 8); x.stroke();
  let y = top + 120;
  fit(x, eye, W / 2, y, 700, { size: 76, weight: 400, family: F.script, color: COL.wine }); y += big.length > 9 ? 140 : 200;
  fit(x, big, W / 2, y, 760, { size: big.length > 9 ? 120 : 190, ...( /^(\d|Nº|Top)/.test(big) ? { weight: 300, family: F.sans } : { weight: 600 }), color: COL.wineD }); y += 70;
  fit(x, label.toUpperCase(), W / 2, y, 760, { size: 30, weight: 500, family: F.sans, spacing: 0.24, color: COL.plum }); y += 60;
  sparkle(x, W / 2, y - 8, 12, COL.gold); y += 56;
  if (sub) wrap(x, sub, W / 2, y, 700, 50, 3, { size: 36, color: COL.muted });
  // bolsillo del sobre
  const g = x.createLinearGradient(0, bottom - pk, 0, bottom); g.addColorStop(0, '#9A3443'); g.addColorStop(1, COL.wineD);
  x.fillStyle = g; x.beginPath(); x.moveTo(L - 30, bottom - pk); x.lineTo(W / 2, bottom - pk * 0.45); x.lineTo(R + 30, bottom - pk); x.lineTo(R + 30, bottom - 20); x.arcTo(R + 30, bottom + 6, R, bottom + 6, 26); x.lineTo(L, bottom + 6); x.arcTo(L - 30, bottom + 6, L - 30, bottom - 20, 26); x.closePath(); x.fill();
  // sello de lacre con el durazno
  x.fillStyle = COL.gold; x.beginPath(); x.arc(W / 2, bottom - pk * 0.4, 34, 0, 7); x.fill();
  x.fillStyle = COL.wineD; x.font = `600 34px ${F.display}`; x.textAlign = 'center'; x.fillText('BF', W / 2, bottom - pk * 0.4 + 12);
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
const TRAZO = '#4A2C34';
// un piso del árbol: arriba angosto, abajo ancho con orilla de ondas (caricatura con contorno ciruela)
function piso(x, cx, yT, yB, hwT, hwB, color, colorL, ondas) {
  const camino = () => { x.beginPath(); if (hwT < 1) { x.moveTo(cx - 14, yT + 16); x.quadraticCurveTo(cx, yT - 6, cx + 14, yT + 16); } else { x.moveTo(cx - hwT, yT + 14); x.quadraticCurveTo(cx - hwT, yT, cx - hwT + 18, yT); x.lineTo(cx + hwT - 18, yT); x.quadraticCurveTo(cx + hwT, yT, cx + hwT, yT + 14); } x.lineTo(cx + hwB, yB);
    const paso = (2 * hwB) / ondas; for (let k = 0; k < ondas; k++) { const x0 = cx + hwB - k * paso; x.quadraticCurveTo(x0 - paso / 2, yB + 34, x0 - paso, yB); } x.closePath(); };
  x.save(); x.shadowColor = 'rgba(60,30,40,.28)'; x.shadowBlur = 30; x.shadowOffsetY = 14;
  const g = x.createLinearGradient(0, yT, 0, yB + 30); g.addColorStop(0, colorL); g.addColorStop(1, color); x.fillStyle = g; camino(); x.fill(); x.restore();
  x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = TRAZO; camino(); x.stroke();
  // nieve en la parte de arriba del piso
  x.save(); camino(); x.clip(); x.fillStyle = 'rgba(255,255,255,.9)'; if (hwT < 1) { x.beginPath(); x.moveTo(cx - 80, yT); x.lineTo(cx + 80, yT); x.lineTo(cx + 80, yT + 70); x.quadraticCurveTo(cx + 40, yT + 110, cx + 10, yT + 80); x.quadraticCurveTo(cx - 20, yT + 112, cx - 80, yT + 76); x.closePath(); x.fill(); } else { x.beginPath(); x.moveTo(cx - hwT - 40, yT - 10); x.lineTo(cx + hwT + 40, yT - 10);
  const n = 5; for (let k = 0; k <= n; k++) { const px = cx + hwT + 20 - (k * (2 * hwT + 40)) / n; x.quadraticCurveTo(px + (2 * hwT + 40) / n / 2, yT + 30, px, yT + 16); } x.closePath(); x.fill(); } x.restore();
  // foquitos colgando de cada onda + esferas en las puntas
  const focos = ['#E0B45C', '#F2A7AE', '#F08A7E', '#D9828C'], paso = (2 * hwB) / ondas;
  for (let k = 1; k < ondas; k++) { const px = cx + hwB - k * paso, c = focos[k % 4];
    x.save(); x.shadowColor = c; x.shadowBlur = 24; x.fillStyle = c; x.beginPath(); x.ellipse(px, yB + 14, 8, 12, 0, 0, 7); x.fill(); x.restore(); x.fillStyle = '#8C7A6B'; x.fillRect(px - 5, yB - 2, 10, 6); }
  [[-1, '#F2A7AE'], [1, COL.gold]].forEach(([d, c]) => { const bx = cx + d * (hwB - 6), by = yB + 40;
    x.strokeStyle = TRAZO; x.lineWidth = 2.5; x.beginPath(); x.moveTo(bx, yB + 4); x.lineTo(bx, by - 22); x.stroke();
    x.fillStyle = c; x.beginPath(); x.arc(bx, by, 22, 0, 7); x.fill(); x.lineWidth = 4; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(bx - 8, by - 8, 7, 4, -0.6, 0, 7); x.fill(); });
}
function estrella(x, cx, cy, R, logo) {
  x.save(); const g = x.createRadialGradient(cx, cy, 10, cx, cy, R * 2.4); g.addColorStop(0, 'rgba(255,226,160,.75)'); g.addColorStop(1, 'rgba(255,226,160,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 2.4, 0, 7); x.fill();
  x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.48 : R, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath();
  const sg = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); sg.addColorStop(0, '#F7DC95'); sg.addColorStop(1, '#D59E3E'); x.fillStyle = sg; x.fill(); x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = TRAZO; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(cx - R * 0.22, cy - R * 0.28, R * 0.16, R * 0.07, -0.7, 0, 7); x.fill();
  x.restore();
}
function regalo(x, X, Y, w, h, caja, cinta) {
  x.fillStyle = caja; rr(x, X, Y, w, h, 10); x.fill(); x.lineWidth = 5; x.strokeStyle = TRAZO; x.stroke();
  x.fillStyle = caja; rr(x, X - 8, Y - 22, w + 16, 30, 8); x.fill(); x.stroke();
  x.fillStyle = cinta; x.fillRect(X + w / 2 - 11, Y - 22, 22, h + 22); x.strokeRect(X + w / 2 - 11, Y - 22, 22, h + 22);
  moño(x, X + w / 2, Y - 24, 28, cinta, COL.wineD);
}
function nieve(x) {
  x.save(); x.fillStyle = '#FFFFFF'; x.shadowColor = 'rgba(180,120,130,.3)'; x.shadowBlur = 24;
  x.beginPath(); x.moveTo(0, H); x.lineTo(0, H - 300);
  [[200, H - 360, 420, H - 300], [640, H - 250, 820, H - 310], [960, H - 350, 1080, H - 290]].forEach(([a, b, c2, d]) => x.quadraticCurveTo(a, b, c2, d));
  x.lineTo(W, H); x.closePath(); x.fill(); x.restore();
}
function cielo(x) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FBEFEA'); g.addColorStop(0.55, '#F5D6D2'); g.addColorStop(1, '#EDC0C2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  let s = 21; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 14; i++) { const cx = rnd() * W, cy = rnd() * H * 0.8, r = 40 + rnd() * 110, c = rnd() > 0.5 ? '242,167,174' : '224,180,92';
    const b = x.createRadialGradient(cx, cy, 0, cx, cy, r); b.addColorStop(0, `rgba(${c},.22)`); b.addColorStop(1, `rgba(${c},0)`); x.fillStyle = b; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.5 + rnd() * 0.5; x.beginPath(); x.arc(rnd() * W, rnd() * H, 2 + rnd() * 5, 0, 7); x.fill(); } x.globalAlpha = 1;
  for (let i = 0; i < 12; i++) sparkle(x, rnd() * W, rnd() * H * 0.7, 6 + rnd() * 12, 'rgba(224,180,92,.7)');
}

export function roomStoryText(win, i) { return { eye: `Ventana ${i + 1}`, big: win.big, label: win.label, sub: win.sub }; }

export function makeStory(kind, o) {
  ENC = o.encabezado || 'MI TEMPORADA BE FIT';
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  if (kind === 'room') {
    x.drawImage(o.bg, 0, 0, W, H);
    let g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, 'rgba(30,12,24,.75)'); g.addColorStop(1, 'rgba(30,12,24,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 360);
    g = x.createLinearGradient(0, 820, 0, H); g.addColorStop(0, 'rgba(30,12,24,0)'); g.addColorStop(1, 'rgba(30,12,24,.75)'); x.fillStyle = g; x.fillRect(0, 820, W, H - 820);
    header(x, o.logo); letter(x, 900, o); footer(x);
  }
  if (kind === 'house') {
    x.drawImage(o.bg, 0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(20,14,40,.85)'); g.addColorStop(1, 'rgba(20,14,40,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 640);
    header(x, o.logo);
    fit(x, 'La casa de', W / 2, 390, 800, { size: 110, weight: 400, family: F.script, color: '#FFF4E2' });
    fit(x, o.name, W / 2, 530, 900, { size: 150, weight: 600, color: COL.blush });
    fit(x, `${o.opened} DE ${o.total} VENTANAS ABIERTAS`, W / 2, 600, 800, { size: 30, weight: 500, family: F.sans, spacing: 0.24, color: COL.gold });
    const b = x.createLinearGradient(0, H - 260, 0, H); b.addColorStop(0, 'rgba(20,14,40,0)'); b.addColorStop(1, 'rgba(20,14,40,.8)'); x.fillStyle = b; x.fillRect(0, H - 260, W, 260);
    footer(x);
  }
  if (kind === 'numbers') {
    // árbol de Navidad: cada piso trae un dato; estrella con el durazno y regalos abajo
    cielo(x);
    // logo arriba como sello: medallón crema con aro dorado y una ramita de pino a cada lado
    x.save(); x.shadowColor = 'rgba(110,34,48,.22)'; x.shadowBlur = 22; x.shadowOffsetY = 6; x.fillStyle = COL.paper; x.beginPath(); x.arc(W / 2, 92, 50, 0, 7); x.fill(); x.restore();
    x.strokeStyle = COL.gold; x.lineWidth = 3.5; x.beginPath(); x.arc(W / 2, 92, 50, 0, 7); x.stroke();
    if (o.logo) x.drawImage(o.logo, W / 2 - 34, 58, 68, 68);
    [-1, 1].forEach(d => { x.save(); x.translate(W / 2 + d * 62, 96); x.scale(d, 1); x.strokeStyle = '#4F6B55'; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(40, -6, 78, 4); x.stroke();
      for (let k = 0; k < 5; k++) { const t = 10 + k * 15; x.beginPath(); x.moveTo(t, -1); x.lineTo(t + 12, -14); x.moveTo(t, 1); x.lineTo(t + 12, 13); x.stroke(); }
      x.fillStyle = '#C25A69'; x.beginPath(); x.arc(80, 4, 6, 0, 7); x.fill(); x.restore(); });
    fit(x, 'BE FIT LAB', W / 2, 186, 600, { size: 24, weight: 500, family: F.sans, spacing: 0.42, color: COL.wine });
    fit(x, o.story.k || 'Mi temporada', W / 2, 268, 900, { size: 86, weight: 400, family: F.script, color: COL.wine });
    fit(x, o.name, W / 2, 366, 900, { size: 100, weight: 600, color: COL.wineD });
    const cx = W / 2;
    nieve(x);
    // tronco y regalos (detrás de los pisos de abajo)
    x.fillStyle = '#8A5A48'; rr(x, cx - 60, 1480, 120, 130, 12); x.fill(); x.lineWidth = 6; x.strokeStyle = TRAZO; x.stroke();
    // pisos de abajo hacia arriba para que el de arriba tape al de abajo
    const P = [
      { yT: 1230, yB: 1490, hwT: 340, hwB: 470, c: '#344D3C', l: '#4A6652', ondas: 9 },
      { yT: 995, yB: 1255, hwT: 270, hwB: 425, c: '#3A5442', l: '#506D58', ondas: 8 },
      { yT: 765, yB: 1020, hwT: 195, hwB: 370, c: '#405B48', l: '#57745E', ondas: 7 },
      { yT: 470, yB: 800, hwT: 0, hwB: 310, c: '#46624E', l: '#5E7B64', ondas: 6 },
    ];
    P.forEach(p => piso(x, cx, p.yT, p.yB, p.hwT, p.hwB, p.c, p.l, p.ondas));
    regalo(x, 150, 1560, 170, 120, '#F2C9C2', COL.wine); regalo(x, 340, 1600, 120, 90, COL.gold, '#F2A7AE');
    regalo(x, 640, 1595, 130, 95, COL.wine, COL.gold); regalo(x, 790, 1550, 160, 130, '#E9EFE6', '#D9828C');
    estrella(x, cx, 462, 70);
    // datos: número grande arriba; los demás de dos en dos
    const crema = '#FFF8F0', oro = '#F9DFA6';
    x.save(); x.shadowColor = 'rgba(40,20,25,.35)'; x.shadowBlur = 14; x.shadowOffsetY = 3;
    fit(x, o.story.big, cx, 728, 330, { size: 128, weight: 300, family: F.sans, color: crema });
    fit(x, o.story.bigl.toUpperCase(), cx, 774, 440, { size: 21, weight: 600, family: F.sans, spacing: 0.16, color: oro });
    const pick = (o.destacados || ['coach', 'disciplina', 'hora', 'racha', 'mes', 'cafe']).map(id => o.windows.find(w => w.id === id)).filter(Boolean).slice(0, 6);
    const filas = [{ y: 930, dx: 145, mw: 240 }, { y: 1160, dx: 190, mw: 290 }, { y: 1395, dx: 225, mw: 320 }];
    pick.forEach((w, i) => { const f = filas[Math.floor(i / 2)], px = cx + (i % 2 ? f.dx : -f.dx);
      fit(x, w.big, px, f.y, f.mw, { size: 66, weight: 600, color: crema });
      fit(x, w.label.toUpperCase(), px, f.y + 44, f.mw, { size: 20, weight: 600, family: F.sans, spacing: 0.12, color: oro }); });
    x.restore();
    fit(x, '@befitlab  ·  #MiTemporadaBeFit', W / 2, H - 104, 800, { size: 28, weight: 500, family: F.sans, spacing: 0.06, color: COL.wine });
    fit(x, 'Una experiencia de KaiZen', W / 2, H - 58, 600, { size: 24, weight: 400, family: F.sans, spacing: 0.14, color: COL.muted });
  }
  if (kind === 'rank') {
    const g = x.createRadialGradient(W / 2, 760, 50, W / 2, 760, 1100); g.addColorStop(0, '#B4495A'); g.addColorStop(0.5, COL.wine); g.addColorStop(1, '#3A1424'); x.fillStyle = g; x.fillRect(0, 0, W, H); sky(x, 7);
    header(x, o.logo);
    fit(x, 'la número', W / 2, 520, 800, { size: 120, weight: 400, family: F.script, color: COL.blush });
    x.save(); x.shadowColor = 'rgba(255,210,140,.55)'; x.shadowBlur = 60; fit(x, String(o.pos || 1), W / 2, 1010, 900, { size: 560, weight: 300, family: F.sans, color: COL.gold }); x.restore();
    fit(x, (o.win ? o.win.label : '').toUpperCase(), W / 2, 1100, 800, { size: 40, weight: 500, family: F.sans, spacing: 0.24, color: COL.cream });
    wrap(x, o.win ? o.win.sub : '', W / 2, 1250, 760, 96, 2, { size: 80, family: F.script, color: COL.blush });
    fit(x, o.name, W / 2, 1520, 900, { size: 110, weight: 600, color: '#FFF4E2' });
    footer(x);
  }
  return c.toDataURL('image/jpeg', 0.9);
}
