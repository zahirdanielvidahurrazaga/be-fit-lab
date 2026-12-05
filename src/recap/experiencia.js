import './recap.css';
import { Capacitor } from '@capacitor/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildWorld } from './house.js';
import { canvas, sparkleTex, dotTex, soltarMateriales } from './toon.js';
import { makeStory, roomStoryText } from './share.js';
import { initAudio, startMusic, SFX, setMuted, isMuted, apagarAudio } from './audio.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

// Monta la experiencia dentro de `root` (ya con la PLANTILLA adentro). Regresa una función para desmontarla.
export async function iniciarTemporada(root, data, { onClose } = {}) {
  const $ = id => root.querySelector('#' + id);
  let vivo = true; const quitar = [];
  const escuchar = (t, ev, fn) => { t.addEventListener(ev, fn); quitar.push(() => t.removeEventListener(ev, fn)); };
  try { await Promise.all(['500 100px "Cinzel"', '600 100px "Cinzel"', '700 100px "Cinzel"', '300 100px "Inter"', '400 100px "Inter"', '500 100px "Inter"', '600 100px "Inter"'].map(f => document.fonts.load(f))); } catch (e) {}
  data.logo = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = '/favicon_peach.png'; });

  /* ---------- render ---------- */
  const el = $('scene');
  // logarithmicDepthBuffer: en iPhone la profundidad normal no alcanza y las superficies cercanas
  // (cuartos, puertitas, puerta) se ven como estática de puntitos.
  const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  // en celular, sombra sencilla (la suave da ruido con la precisión de las GPUs móviles)
  const esCel = matchMedia('(pointer: coarse)').matches;
  renderer.shadowMap.type = esCel ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  // la casa no se mueve: el mapa de sombras se calcula una vez (y mientras se abre la puerta o una ventana),
  // no en cada cuadro. Antes era una pasada extra de toda la escena en cada cuadro.
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const scene = new THREE.Scene();
  // noche azul profunda (sin morado): casi negro arriba y una bruma azul en el horizonte
  scene.background = canvas(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050A14'); g.addColorStop(0.4, '#0B1528'); g.addColorStop(0.72, '#15243C'); g.addColorStop(0.9, '#23344F'); g.addColorStop(1, '#344662'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog(0x1a2740, 22, 62);
  // entorno para que el oro REFLEJE (solo lo usan los materiales metálicos; los de caricatura lo ignoran)
  const pmrem = new THREE.PMREMGenerator(renderer), envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 200);
  scene.add(new THREE.HemisphereLight(0xc2ceff, 0x1c2433, 0.8));
  const sun = new THREE.DirectionalLight(0xc8d2ff, 1.1); sun.position.set(-7, 13, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -4, near: 1, far: 40 }); sun.shadow.bias = esCel ? -0.002 : -0.0006; sun.shadow.normalBias = esCel ? 0.05 : 0.02; scene.add(sun);
  const porch = new THREE.DirectionalLight(0xffc48a, 0.55); porch.position.set(2, 3, 12); scene.add(porch);
  // luna y estrellas
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff4dc, fog: false })); moon.position.set(-16, 19, -38); scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xffe8c0, transparent: true, opacity: 0.22, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.scale.set(7, 7, 1); halo.position.copy(moon.position); scene.add(halo);
  { const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.2, r = 70; pos.set([Math.cos(a) * Math.cos(e) * r, 4 + Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r - 10], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.35, map: dotTex, color: 0xfff6e6, transparent: true, depthWrite: false, fog: false }))); }
  const roomLight = new THREE.PointLight(0xfff6e2, 0, 2.8, 2); roomLight.position.set(0, -50, 0); scene.add(roomLight); // blanco cálido neutro: el durazno de antes + la luz azul de la noche daban paredes lilas

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.55, 0.72); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const W0 = buildWorld(scene, data);
  // Interruptores de diagnóstico (solo para revisar en celular): ?sin=sombras,brillo,destellos
  const sin = (new URLSearchParams(location.search).get('sin') || '').split(',');
  if (sin.includes('sombras')) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); }
  if (sin.includes('brillo')) bloom.enabled = false;
  if (sin.includes('destellos')) setTimeout(() => W0.setOutsideFx(false), 100);
  const wins = W0.wins;

  const controls = new OrbitControls(camera, el);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, rotateSpeed: 0.6, minPolarAngle: 0.95, maxPolarAngle: 1.62, minAzimuthAngle: -0.75, maxAzimuthAngle: 0.75 });
  controls.enabled = false;

  /* ---------- confeti ---------- */
  const CN = 420, cpos = new Float32Array(CN * 3), cvel = new Float32Array(CN * 3), ccol = new Float32Array(CN * 3);
  const pal = [0xe9c46a, 0xffffff, 0xf3ead8, 0xa3192d, 0xffd98a, 0xd4af37].map(c => new THREE.Color(c));
  for (let i = 0; i < CN; i++) ccol.set(pal[i % 6].toArray(), i * 3);
  const cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', new THREE.BufferAttribute(cpos, 3)); cgeo.setAttribute('color', new THREE.BufferAttribute(ccol, 3));
  const confetti = new THREE.Points(cgeo, new THREE.PointsMaterial({ size: 0.16, map: dotTex, vertexColors: true, transparent: true, depthWrite: false })); confetti.visible = false; scene.add(confetti);
  function burstConfetti(at, spread = 1) { for (let i = 0; i < CN; i++) { cpos.set([at.x + (Math.random() - .5) * spread, at.y, at.z + (Math.random() - .5) * spread], i * 3); cvel.set([(Math.random() - .5) * 7, 3 + Math.random() * 5, (Math.random() - .1) * 4], i * 3); } cgeo.attributes.position.needsUpdate = true; confetti.visible = true; }

  /* ---------- destellos temporales ---------- */
  const fx = [];
  function sparkBurst(center, n = 18, inward = false) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTex, color: [0xffffff, 0xfff1b5, 0xffe2a0, 0xfff8ea][i % 4], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const a = Math.random() * Math.PI * 2, r = 0.5 + Math.random() * 0.5, dir = V(Math.cos(a) * r, Math.sin(a) * r, 0.25 + Math.random() * 0.3);
      m.position.copy(center).add(inward ? dir : V(0, 0, 0.1)); scene.add(m);
      fx.push({ m, dir, inward, life: 0, max: inward ? 1.3 : 0.9 + Math.random() * 0.4, size: 0.18 + Math.random() * 0.25, center: center.clone() });
    }
  }

  /* ---------- cámara: tweens ---------- */
  const view = { pos: V(0, 0, 0), look: V(0, 0, 0), fov: 40, offX: 0, offY: 0 };
  const wide = { pos: V(), look: V() };
  function fitWide() {
    const w = innerWidth, h = innerHeight, asp = w / h, tan = Math.tan(20 * Math.PI / 180), tot = W0.H + W0.roofH;
    // en celular (vertical) la casa llena el ancho; los árboles de los lados se pueden cortar
    const padW = asp < 0.8 ? 0.9 : 3.6, padH = asp < 0.8 ? 2.4 : 2.6;
    const dist = Math.max((tot + padH) / 2 / tan, (W0.W + padW) / 2 / tan / asp);
    // en celular se deja aire arriba para la barra de vidrio
    const lift = asp < 0.8 ? 0.55 : -0.1;
    wide.look.set(0, tot / 2 + lift, 0.3); wide.pos.set(0, tot / 2 + 1.2 + lift, dist);
    controls.minDistance = dist * 0.55; controls.maxDistance = dist * 1.25;
  }
  const tweens = {};
  const eio = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const eob = p => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  function tween(name, dur, apply, ease = eio) { return new Promise(res => { if (tweens[name]) tweens[name].res(); tweens[name] = { t0: performance.now(), dur: Math.max(1, dur * 1000 * (REDUCED ? 0.4 : 1)), apply, ease, res }; }); }
  function camTo(pos, look, fov, dur) { const fp = view.pos.clone(), fl = view.look.clone(), ff = view.fov; return tween('cam', dur, e => { view.pos.lerpVectors(fp, pos, e); view.look.lerpVectors(fl, look, e); view.fov = ff + (fov - ff) * e; }); }
  // brillo (bloom): fuerte afuera para que luzcan los foquitos, suave adentro para no deslavar los cuartos
  function bloomTo(inside, dur = 0.8) { const s0 = bloom.strength, t0 = bloom.threshold, s1 = inside ? 0.22 : 0.75, t1 = inside ? 0.9 : 0.72; return tween('bloom', dur, e => { bloom.strength = s0 + (s1 - s0) * e; bloom.threshold = t0 + (t1 - t0) * e; }); }
  function offsetTo(x, y, dur = 0.6) { const fx0 = view.offX, fy0 = view.offY; return tween('off', dur, e => { view.offX = fx0 + (x - fx0) * e; view.offY = fy0 + (y - fy0) * e; }); }
  const roomFov = () => innerWidth / innerHeight < 0.8 ? 74 : 46;
  const roomLookY = () => innerWidth / innerHeight < 0.8 ? -0.06 : -0.2;
  const isDesk = () => innerWidth >= 900;
  function cardOffset() { return isDesk() ? [(400 + 34) / 2, 0] : [0, Math.min(innerHeight * 0.5, $('card').offsetHeight || 380) * 0.34]; }

  /* ---------- estado ---------- */
  // oculto: mientras el telón está cerrado no se dibuja nada (nadie lo ve y así el celular llega descansado)
  const S = { phase: 'intro', busy: false, current: -1, guided: false, celebrated: false, run: 0, inside: null, oculto: true };
  const opened = () => wins.filter(w => w.open).length;
  function setProgress() { $('prog').textContent = `${opened()}/${wins.length}`; }
  let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2600); }
  const roomMode = on => root.classList.toggle('in-room', on);

  function openShutters(w) { w.open = 1; return tween('sh' + w.i, 0.75, e => { w.L.rotation.y = 1.9 * e; w.R.rotation.y = -1.9 * e; }, eob); }

  // sobre: entra cerrado, se abre la solapa y sube la carta
  let envT = {};
  function showEnv(id) { const e = $(id); clearTimeout(envT[id]); e.classList.add('show'); e.setAttribute('aria-hidden', 'false'); envT[id] = setTimeout(() => e.classList.add('open'), 380); }
  function hideEnv(id) { const e = $(id); clearTimeout(envT[id]); e.classList.remove('open'); envT[id] = setTimeout(() => { e.classList.remove('show'); e.setAttribute('aria-hidden', 'true'); }, 220); }

  function showCard(i) {
    const d = data.windows[i], v = $('cVal');
    $('cEye').textContent = `Ventana ${i + 1}`; $('cLab').textContent = d.label; $('cSub').textContent = d.sub; v.classList.toggle('long', d.big.length > 9);
    v.textContent = d.big; v.classList.toggle('num', /^(\d|Nº|Top)/.test(d.big));
    const m = d.big.match(/^(\D*)([\d,]+)(.*)$/);
    if (m && !REDUCED && !d.big.includes(':') && !d.big.includes('de ')) { const target = parseInt(m[2].replace(/,/g, ''), 10);
      setTimeout(() => { const t0 = performance.now(); (function tick(now) { const p = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - p, 3); v.textContent = m[1] + Math.round(target * e).toLocaleString('es-MX') + m[3]; if (p < 1 && $('card').classList.contains('show')) requestAnimationFrame(tick); else v.textContent = d.big; })(t0); }, 700);
    }
    $('btnNext').textContent = S.guided ? 'Detener' : (nextIndex(i) === -1 ? 'Salir' : 'Siguiente');
    showEnv('card');
  }
  const hideCard = () => hideEnv('card');
  function nextIndex(i) { for (let k = 1; k <= wins.length; k++) { const j = (i + k) % wins.length; if (!wins[j].open) return j; } return -1; }

  async function openWindow(i) {
    if (S.busy) return; S.busy = true; const my = ++S.run; S.phase = 'anim'; controls.enabled = false; $('hint').classList.add('hide'); roomMode(true);
    const w = wins[i]; S.current = i; w.room.visible = true; roomLight.position.set(w.cx, w.cy + 0.3, -0.55); roomLight.intensity = 1.1;
    if (S.inside != null && S.inside !== i) { const p = wins[S.inside]; hideCard(); W0.setOutsideFx(true); bloomTo(false, 0.5); offsetTo(0, 0, 0.5); await camTo(V(p.cx, p.cy + 0.05, 2.5), V(p.cx, p.cy, -0.4), 40, 0.6); }
    S.inside = null; hideCard(); offsetTo(0, 0, 0.5); bloomTo(false, 0.6); W0.setOutsideFx(true);
    SFX.whoosh(1.0);
    await camTo(V(w.cx, w.cy + 0.05, 2.7), V(w.cx, w.cy, -0.4), 40, 1.1);
    if (my !== S.run) return;
    if (!w.open) {
      SFX.drumroll(1.5); buzz([8, 40, 8, 40, 8, 40, 8, 40, 8, 40, 8]); w.rattle = performance.now() + 1500;
      sparkBurst(V(w.cx, w.cy, 0.2), 16, true);
      await wait(REDUCED ? 500 : 1500); if (my !== S.run) return;
      openShutters(w); SFX.crash(); buzz(70); sparkBurst(V(w.cx, w.cy, 0.25), 26, false); setProgress();
      await wait(350);
    }
    showCard(i); $('card').classList.remove('open');
    const [ox, oy] = cardOffset(); offsetTo(ox, oy, 1.0); bloomTo(true, 1.0); setTimeout(() => W0.setOutsideFx(false), 500);
    await camTo(V(w.cx, w.cy + 0.03, -0.1), V(w.cx, w.cy + roomLookY(), -1.8), roomFov(), 1.0);
    if (my !== S.run) return;
    S.inside = i; S.phase = 'room'; S.busy = false; SFX.chime(); $('card').classList.add('open');
  }

  async function backToHouse() {
    if (S.busy) return; S.busy = true; const my = ++S.run; S.phase = 'anim'; hideCard(); offsetTo(0, 0, 0.6); bloomTo(false, 0.8); W0.setOutsideFx(true);
    if (S.inside != null) { const w = wins[S.inside]; SFX.whoosh(0.8); await camTo(V(w.cx, w.cy + 0.05, 2.5), V(w.cx, w.cy, -0.4), 40, 0.7); S.inside = null; }
    roomMode(false);
    await camTo(wide.pos, wide.look, 40, 1.1); if (my !== S.run) return;
    controls.target.copy(wide.look); camera.position.copy(view.pos); controls.update(); controls.enabled = true;
    S.phase = 'house'; S.busy = false; $('hint').textContent = 'Toca la ventana que quieras'; $('hint').classList.toggle('hide', opened() > 0);
    if (opened() === wins.length && !S.celebrated) celebrate();
  }

  async function guided() {
    S.guided = true; $('btnGuide').classList.add('on');
    // con ventanas sin abrir recorre esas; con todas abiertas da un REPASO completo (antes no hacía nada)
    const repaso = opened() === wins.length;
    let i = S.inside ?? -1, vistas = 0; const total = S.inside != null ? wins.length - 1 : wins.length;
    while (S.guided) {
      let j;
      if (repaso) { if (vistas >= total) break; j = (i + 1) % wins.length; }
      else { j = nextIndex(i); if (j === -1) break; }
      await openWindow(j); if (!S.guided) return;
      i = j; vistas++;
      await wait(5600); if (!S.guided) return;
    }
    stopGuided(); await backToHouse();
  }
  function stopGuided() { S.guided = false; $('btnGuide').classList.remove('on'); }

  async function celebrate() {
    S.celebrated = true; S.busy = true; controls.enabled = false;
    await camTo(wide.pos.clone().add(V(0, 0.6, 2)), wide.look, 40, 1.4);
    burstConfetti(V(0, W0.H + W0.roofH + 0.6, 0.8), 2); SFX.fanfare(); buzz(90);
    W0.sparkles.forEach(s => s.userData.size *= 1.6); setTimeout(() => W0.sparkles.forEach(s => s.userData.size /= 1.6), 3500);
    await wait(2600); S.busy = false; controls.target.copy(wide.look); camera.position.copy(view.pos); controls.enabled = true; openShare('final');
  }

  /* ---------- fotos para historias (1080×1920) ---------- */
  function snap(w, h, pose) {
    const pr = renderer.getPixelRatio();
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(w, h);
    const keep = { pos: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, asp: camera.aspect };
    camera.aspect = w / h; camera.clearViewOffset();
    pose(); camera.updateProjectionMatrix();
    composer.render();
    const img = renderer.domElement.toDataURL('image/jpeg', 0.92);
    renderer.setPixelRatio(pr); composer.setPixelRatio && composer.setPixelRatio(pr); camera.position.copy(keep.pos); camera.quaternion.copy(keep.q); camera.fov = keep.fov; resize();
    return img;
  }
  const loadImg = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.src = src; });
  // con 12 ventanas la casa es más alta: más aire arriba y un poco más abajo, para que el techo no choque con el título
  function housePose(lift = 0) { return () => { const tan = Math.tan(20 * Math.PI / 180), tot = W0.H + W0.roofH, asp = 9 / 16; const dist = Math.max((tot + 7.6) / 2 / tan, (W0.W + 2.6) / 2 / tan / asp);
    camera.fov = 40; camera.position.set(0, tot / 2 + 1.4 + lift, dist); camera.lookAt(0, tot / 2 + lift, 0.3); camera.setViewOffset(1080, 1920, 0, -1920 * 0.14, 1080, 1920); }; }
  function roomPose(i) { const w = wins[i]; return () => { camera.fov = 70; camera.position.set(w.cx, w.cy + 0.03, -0.1); camera.lookAt(w.cx, w.cy - 0.02, -1.8); camera.setViewOffset(1080, 1920, 0, 1920 * 0.24, 1080, 1920); }; }

  async function buildStories(kind) {
    const out = [];
    const wasInside = S.inside;
    if (kind === 'window' && S.inside != null) {
      const i = S.inside; W0.setOutsideFx(false); bloom.strength = 0.22; bloom.threshold = 0.9;
      const bg = await loadImg(snap(1080, 1920, roomPose(i)));
      out.push({ label: `Ventana ${i + 1}`, url: makeStory('room', { encabezado: data.encabezado, bg, logo: data.logo, name: data.name, ...roomStoryText(data.windows[i], i) }) });
    }
    // portada: la casa de noche con las ventanas abiertas encendidas
    // sin los destellos grandes (en la foto salían en su punto más brillante y tapaban el título) y con menos bloom;
    // se quedan los foquitos, el brillo de las ventanas y la escarcha
    W0.setOutsideFx(true); W0.sparkles.forEach(s => { s.visible = false; }); bloom.strength = 0.55; bloom.threshold = 0.74;
    wins.forEach(w => { w.room.visible = w.open ? true : w.room.visible; });
    const houseUrl = snap(1080, 1920, housePose(0));
    // se restaura en cuanto sale la foto, antes de esperar a que se decodifique (si no, la escena en vivo se dibuja sin destellos unos ms)
    W0.sparkles.forEach(s => { s.visible = true; }); bloom.strength = 0.75; bloom.threshold = 0.72;
    const houseBg = await loadImg(houseUrl);
    out.push({ label: 'Mi casa', url: makeStory('house', { encabezado: data.encabezado, bg: houseBg, logo: data.logo, name: data.name, opened: opened(), total: wins.length }) });
    out.push({ label: 'Mis números', url: makeStory('numbers', { encabezado: data.encabezado, destacados: data.destacados, logo: data.logo, name: data.name, story: data.story, windows: data.windows }) });
    if (data.lugar && data.lugar.pos && data.lugar.pos <= 3) out.push({ label: `Nº ${data.lugar.pos} de ${data.lugar.de}`, url: makeStory('rank', { encabezado: data.encabezado, logo: data.logo, name: data.name, pos: data.lugar.pos, win: data.windows.find(w => w.id === 'ranking') }) });
    if (wasInside != null) { W0.setOutsideFx(false); bloom.strength = 0.22; bloom.threshold = 0.9; }
    return out;
  }
  let shareSel = 0, shareList = [];
  async function openShare(kind) {
    $('shTitle').textContent = kind === 'window' ? 'Comparte esta ventana' : kind === 'final' ? '¡Abriste toda tu casa!' : 'Comparte tu temporada';
    $('shStrip').innerHTML = '<figure><img alt="" style="background:#eee"><figcaption>Preparando…</figcaption></figure>';
    $('share').classList.add('show'); $('share').setAttribute('aria-hidden', 'false');
    await wait(60);
    shareList = await buildStories(kind); shareSel = 0;
    $('shStrip').innerHTML = shareList.map((s, i) => `<figure><img src="${s.url}" alt="Historia ${s.label}" data-i="${i}" class="${i === 0 ? 'sel' : ''}"><figcaption>${s.label}</figcaption></figure>`).join('');
    $('shStrip').querySelectorAll('img').forEach(im => im.addEventListener('click', () => { shareSel = +im.dataset.i; $('shStrip').querySelectorAll('img').forEach(x => x.classList.toggle('sel', x === im)); }));
  }
  function closeShare() { $('share').classList.remove('show'); $('share').setAttribute('aria-hidden', 'true'); }
  async function shareFile(save) {
    const s = shareList[shareSel]; if (!s) return;
    const b64 = s.url.split(',')[1], nombre = `mi-temporada-befit-${shareSel + 1}.jpg`;
    if (Capacitor.isNativePlatform()) {
      try {
        const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
        const { uri } = await Filesystem.writeFile({ path: nombre, data: b64, directory: Directory.Cache });
        await Share.share({ title: 'Mi temporada Be Fit', text: '#MiTemporadaBeFit @befitlab', files: [uri] });
      } catch (e) { if (!/cancel/i.test(String(e?.message || e))) toast('No se pudo compartir, intenta de nuevo'); }
      return;
    }
    const bin = atob(b64), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], nombre, { type: 'image/jpeg' });
    if (!save && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Mi temporada Be Fit', text: '#MiTemporadaBeFit @befitlab' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(save ? 'Imagen guardada' : 'Se guardó la imagen: súbela a tus historias');
  }

  /* ---------- puerta y recibidor ---------- */
  async function enterDoor() {
    S.phase = 'anim'; S.busy = true; initAudio(); startMusic(); SFX.door(); buzz(20);
    $('hint').classList.add('hide'); controls.enabled = false;
    W0.foyer.visible = true;
    tween('door', 1.2, e => { W0.pivot.rotation.y = 1.8 * e; }, eob); roomLight.position.set(W0.doorX, 0.95, -0.7); roomLight.intensity = 1.1;
    await camTo(V(W0.doorX, 0.85, 2.6), V(W0.doorX, 0.7, -0.5), 44, 1.2);
    SFX.whoosh(1.2);
    bloomTo(true, 1.2); setTimeout(() => W0.setOutsideFx(false), 600);
    if (!isDesk()) offsetTo(0, innerHeight * 0.18, 1.4);
    await camTo(V(W0.doorX, 0.72, -0.15), V(W0.doorX, 0.74, -1.68), roomFov() - 4, 1.4);
    showEnv('welcome'); S.busy = false; S.phase = 'foyer';
  }
  async function leaveFoyer() {
    hideEnv('welcome'); S.busy = true; SFX.whoosh(1.0); bloomTo(false, 1.0); W0.setOutsideFx(true); offsetTo(0, 0, 0.8);
    await camTo(V(W0.doorX, 0.8, 2.8), V(W0.doorX, 0.7, -0.4), 44, 0.9);
    tween('door', 0.8, e => { W0.pivot.rotation.y = 1.8 * (1 - e); }).then(() => { W0.foyer.visible = false; });
    $('top').classList.add('show'); root.classList.add('house'); setProgress();
    await camTo(wide.pos, wide.look, 40, 1.2);
    controls.target.copy(wide.look); camera.position.copy(view.pos); controls.update(); controls.enabled = true;
    S.phase = 'house'; S.busy = false; $('hint').textContent = 'Toca la ventana que quieras'; $('hint').classList.remove('hide');
  }

  /* ---------- entradas ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null, hover = -1;
  const pick = (e) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(W0.house, true)[0]; };
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointerup', e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null; if (moved > 8 || S.busy) return;
    const hit = pick(e); if (!hit) return; let o = hit.object; while (o && o.userData.win === undefined && !o.userData.door) o = o.parent;
    if (S.phase === 'door') { if (o && o.userData.door) enterDoor(); else toast('Toca la puerta para entrar'); return; }
    if (S.phase === 'house' && o && o.userData.win !== undefined) { stopGuided(); openWindow(o.userData.win); }
  });
  el.addEventListener('pointermove', e => {
    if (S.phase !== 'house' || e.pointerType === 'touch') return;
    const hit = pick(e); let o = hit && hit.object; while (o && o.userData.win === undefined) o = o.parent;
    const h = o ? o.userData.win : -1; if (h !== hover) { hover = h; el.style.cursor = h >= 0 ? 'pointer' : ''; if (h >= 0) SFX.twinkle(); }
  });
  $('btnFoyer').addEventListener('click', leaveFoyer);
  $('btnBack').addEventListener('click', () => { stopGuided(); backToHouse(); });
  $('btnNext').addEventListener('click', () => { if (S.guided) { stopGuided(); backToHouse(); return; } const j = nextIndex(S.inside ?? -1); j === -1 ? backToHouse() : openWindow(j); });
  $('btnGuide').addEventListener('click', () => { if (S.guided) { stopGuided(); return; } if (S.phase === 'house' || S.phase === 'room') guided(); });
  $('btnStory').addEventListener('click', () => { if (!S.busy) openShare('pack'); });
  $('btnShareWin').addEventListener('click', () => { stopGuided(); openShare('window'); });
  $('shClose').addEventListener('click', closeShare);
  $('shGo').addEventListener('click', () => shareFile(false));
  $('shSave').addEventListener('click', () => shareFile(true));
  // Salir: el telón se vuelve a cerrar ("Gracias por tu temporada") y luego regresa a la app
  let saliendo = false;
  async function salir() {
    if (saliendo) return; saliendo = true; root.classList.add('saliendo'); stopGuided(); hideCard(); closeShare();
    const c = $('curtain'); const t = c.querySelector('.txt');
    t.querySelector('.a').textContent = 'Gracias'; t.querySelector('.b').textContent = data.modo === 'estudio' ? 'por este año' : 'por tu temporada';
    c.style.display = 'block'; c.classList.add('cerrando');
    void c.offsetWidth; // que el navegador pinte el estado abierto antes de cerrarlo
    c.classList.remove('open'); c.classList.add('negro');
    try { SFX.whoosh(1.6); } catch (e) {}
    await wait(REDUCED ? 300 : 2400);
    if (onClose) onClose();
  }
  $('btnClose').addEventListener('click', salir);
  $('mute').addEventListener('click', () => { setMuted(!isMuted()); $('mute').classList.toggle('off', isMuted()); });
  escuchar(window, 'keydown', e => { if (e.key === 'Escape') { if ($('share').classList.contains('show')) closeShare(); else if (S.phase === 'room') { stopGuided(); backToHouse(); } } });

  /* ---------- tamaño ---------- */
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); composer.setSize(w, h); bloom.setSize(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); fitWide(); }
  escuchar(window, 'resize', resize); resize();
  view.pos.copy(wide.pos).add(V(0, 2, 8)); view.look.copy(wide.look);

  /* ---------- precalentado (detrás del telón) ----------
     three.js compila los shaders y sube texturas/geometrías la PRIMERA vez que algo entra a cuadro.
     Al abrir el telón la cámara se aleja y entra de golpe toda la casa, el bosque y el cielo: ese era el
     tropezón. Aquí se compila todo con el mismo destino que usa el composer y se dibuja un cuadro
     "fantasma" desde la vista amplia con todos los cuartos visibles, para que al abrir ya esté listo. */
  async function precalentar() {
    camera.position.copy(wide.pos); camera.lookAt(wide.look); camera.updateMatrixWorld();
    try {
      renderer.setRenderTarget(composer.readBuffer); // el RenderPass dibuja ahí: mismas variantes de shader
      const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
      await Promise.race([p, wait(4000)]);
    } catch (e) { renderer.setRenderTarget(null); }
    if (!vivo) return;
    // todo en un solo bloque síncrono: el loop nunca ve los cuartos encendidos ni la cámara movida
    const antes = wins.map(w => w.room.visible), foyer = W0.foyer.visible;
    try {
      wins.forEach(w => { w.room.visible = true; }); W0.foyer.visible = true;
      camera.position.copy(wide.pos); camera.lookAt(wide.look);
      renderer.shadowMap.needsUpdate = true; composer.render();
    } finally {
      wins.forEach((w, i) => { w.room.visible = antes[i]; }); W0.foyer.visible = foyer;
      renderer.shadowMap.needsUpdate = true; // la sombra buena, ya sin los cuartos
    }
  }
  // el precalentado es opcional: si algo falla, se compila al vuelo como antes, pero el telón NUNCA se queda pegado
  const listo = precalentar().catch(e => console.warn('[temporada] precalentado', e));
  const cuadro = () => new Promise(r => requestAnimationFrame(() => r()));
  let ventanaT = 0;

  // nitidez adaptable: si el celular no aguanta de forma sostenida (mediana de >36 ms por cuadro, menos de ~28 fps)
  // baja la resolución un escalón. Nunca la sube de regreso (para que no esté brincando) ni baja de 1.25.
  let cuadros = [], lentas = 0;
  function medirCuadro(ms) {
    if (S.oculto || document.hidden) return;
    cuadros.push(ms); if (cuadros.length < 90) return;
    const med = cuadros.sort((a, b) => a - b)[45]; cuadros = [];
    lentas = med > 36 ? lentas + 1 : 0;
    const pr = renderer.getPixelRatio();
    if (lentas >= 2 && pr > 1.25) { renderer.setPixelRatio(Math.max(1.25, pr - 0.25)); composer.setPixelRatio && composer.setPixelRatio(renderer.getPixelRatio()); resize(); lentas = 0; }
  }

  /* ---------- loop ---------- */
  let last = performance.now(), T0 = 0;
  function loop(now) {
    const ms = now - last, dt = Math.min(0.033, ms / 1000); last = now; T0 += dt; medirCuadro(ms);
    // sombras: solo se recalculan mientras se mueve la puerta o una puertita
    for (const k in tweens) if (k === 'door' || k.startsWith('sh')) { renderer.shadowMap.needsUpdate = true; break; }
    for (const k in tweens) { const tw = tweens[k], p = Math.min(1, (now - tw.t0) / tw.dur); tw.apply(tw.ease(p)); if (p >= 1) { delete tweens[k]; tw.res(); } }
    W0.tick(T0, dt);
    wins.forEach(w => { if (!w.open && w.rattle > now) { const a = Math.sin(T0 * 55) * 0.08; w.L.rotation.y = Math.max(0, a); w.R.rotation.y = Math.min(0, -a); }
      const s = (!w.open && w.i === hover) ? 1.06 + Math.sin(T0 * 8) * 0.02 : 1; w.L.scale.setScalar(s); w.R.scale.setScalar(s); });
    if (S.phase === 'door' && !REDUCED) W0.door.children[0].scale.setScalar(1 + Math.sin(T0 * 4) * 0.06);
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.life += dt; const p = f.life / f.max;
      if (f.inward) f.m.position.copy(f.center).addScaledVector(f.dir, 1 - p); else f.m.position.addScaledVector(f.dir, dt * 2.2);
      const sc = f.size * Math.sin(Math.min(1, p) * Math.PI); f.m.scale.set(sc, sc, 1); f.m.material.rotation += dt * 3;
      if (p >= 1) { scene.remove(f.m); f.m.material.dispose(); fx.splice(i, 1); } }
    if (confetti.visible) { let alive = 0; for (let i = 0; i < CN; i++) { cvel[i * 3 + 1] -= 6 * dt; cvel[i * 3] *= 0.99; cpos[i * 3] += cvel[i * 3] * dt; cpos[i * 3 + 1] += Math.max(cvel[i * 3 + 1], -1.4) * dt; cpos[i * 3 + 2] += cvel[i * 3 + 2] * dt; if (cpos[i * 3 + 1] > -2) alive++; } cgeo.attributes.position.needsUpdate = true; if (!alive) confetti.visible = false; }

    if (controls.enabled) { controls.update(); view.pos.copy(camera.position); view.look.copy(controls.target); }
    else { const hx = REDUCED ? 0 : Math.sin(T0 * 0.7) * 0.01, hy = REDUCED ? 0 : Math.cos(T0 * 0.9) * 0.008; camera.position.set(view.pos.x + hx, view.pos.y + hy, view.pos.z); camera.lookAt(view.look); }
    // plano cercano según dónde esté la cámara: lejos de la casa no hace falta que sea diminuto
    const near = view.pos.z > 1.2 ? 0.25 : 0.02;
    if (camera.fov !== view.fov || camera.near !== near) { camera.fov = view.fov; camera.near = near; camera.updateProjectionMatrix(); }
    if (view.offX || view.offY) camera.setViewOffset(innerWidth, innerHeight, view.offX, view.offY, innerWidth, innerHeight); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    if (!S.oculto) composer.render(); if (vivo) raf = requestAnimationFrame(loop);
  }
  let raf = requestAnimationFrame(loop);

  const destroy = () => {
    vivo = false; cancelAnimationFrame(raf); clearTimeout(ventanaT); quitar.forEach(f => f()); apagarAudio();
    controls.dispose(); composer.dispose && composer.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
    soltarMateriales(); envTex.dispose(); pmrem.dispose();
  };
  /* ---------- intro: telón ---------- */
  $('tTitle').textContent = data.name;
  $('wRange').textContent = `Be Fit Lab · ${data.range}`;
  const nV = wins.length;
  if (data.modo === 'coach') { $('wEye').textContent = 'Pasa, esta casa es tuya'; $('wTit').textContent = 'Tu temporada como coach'; $('wSub').textContent = `${nV} ventanas con lo que dejaste en el estudio. Ábrelas en el orden que quieras.`; }
  else if (data.modo === 'estudio') { $('wEye').textContent = 'Pasen, están en casa'; $('wTit').textContent = 'La temporada de Be Fit Lab'; $('wSub').textContent = `${nV} ventanas con lo que construyeron este año. Ábranlas en el orden que quieran.`; }
  else $('wSub').textContent = `Esta casa tiene ${nV} ventanas y cada una guarda algo tuyo. Ábrelas en el orden que quieras.`;
  { const d = $('dust'); for (let i = 0; i < 36; i++) { const p = document.createElement('i'); p.style.left = (8 + Math.random() * 84) + '%'; p.style.top = (35 + Math.random() * 60) + '%'; p.style.animationDuration = (4 + Math.random() * 5) + 's'; p.style.animationDelay = (-Math.random() * 8) + 's'; d.appendChild(p); } }
  const qs = new URLSearchParams(location.search);
  // atajo de revisión: ?ventana=N salta el telón y abre ese cuarto directo
  if (qs.has('ventana')) {
    $('curtain').classList.add('open'); $('curtain').style.display = 'none'; $('top').classList.add('show'); root.classList.add('house'); setProgress();
    view.pos.copy(wide.pos); view.look.copy(wide.look); S.phase = 'house'; initAudio();
    listo.then(async () => {
      if (!vivo) return; S.oculto = false; await cuadro(); await cuadro(); if (!vivo) return;
      ventanaT = setTimeout(() => { if (vivo) openWindow(Math.max(0, Math.min(wins.length - 1, (+qs.get('ventana') || 1) - 1))); }, 300);
    });
    return destroy;
  }
  // la cámara espera muy cerca de la puerta, detrás del telón
  view.pos.set(W0.doorX, 2.2, 7); view.look.set(W0.doorX, 1.6, 0);
  let opening = false;
  async function openCurtain() {
    if (opening) return; opening = true; initAudio(); setMuted(isMuted());
    $('btnOpen').classList.add('hide'); SFX.drumroll(1.4); buzz([10, 40, 10, 40, 10, 40, 10]);
    // durante el redoble se vuelve a dibujar (todavía detrás del telón) para que al abrir ya vaya fluido
    const redoble = wait(REDUCED ? 200 : 1400);
    await listo; if (!vivo) return; S.oculto = false;
    // al menos dos cuadros reales detrás del telón (con la sombra ya recalculada) antes de abrir, aunque el precalentado
    // haya terminado después del redoble en un celular lento
    await Promise.all([redoble, cuadro().then(cuadro)]);
    if (saliendo || !vivo) return; // tocó "Salir" mientras sonaba el redoble
    SFX.crash(); startMusic(); buzz(60);
    $('curtain').classList.add('open');
    camTo(wide.pos, wide.look, 40, 3.2).then(() => { S.phase = 'door'; $('hint').textContent = 'Toca la puerta para entrar'; $('hint').classList.remove('hide'); });
    setTimeout(() => { if (!saliendo) $('curtain').style.display = 'none'; }, 2600);
  }
  $('btnOpen').addEventListener('click', openCurtain);
  $('curtain').addEventListener('click', e => { if (e.target.id !== 'btnOpen' && performance.now() > 2500) openCurtain(); });
  return destroy;
}
