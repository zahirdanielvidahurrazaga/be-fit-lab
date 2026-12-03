// Velo de satín marfil (estilos .tt-velo en index.css) que une la tarjeta-regalo del inicio con el
// telón del recap, y de regreso: así nunca se ve una pantalla de carga y se siente como app.
// Vive en document.body para sobrevivir al cambio de ruta; Temporada.jsx lo quita cuando ya
// está el telón (y al salir).
const ID = 'tt-velo';
let reloj = null;

function crear(clases) {
  document.getElementById(ID)?.remove();
  const v = document.createElement('div');
  v.id = ID; v.className = clases; v.setAttribute('aria-hidden', 'true');
  v.appendChild(document.createElement('i')); // sello con el durazno mientras carga la casa
  document.body.appendChild(v);
  clearTimeout(reloj); reloj = setTimeout(quitarVelo, 12000); // por si algo falla, nunca se queda tapando la app
  return v;
}

/** La luz del moño crece en círculo desde (x, y) hasta cubrir la pantalla. */
export function abrirVelo(x, y) {
  const v = crear('tt-velo');
  v.style.setProperty('--x', `${Math.round(x)}px`); v.style.setProperty('--y', `${Math.round(y)}px`);
  void v.offsetWidth; // que pinte el círculo en cero antes de crecer
  v.classList.add('llena');
}

/** Cubre la pantalla de golpe (mismo color que el telón cerrado). Al salir va sin el sello de "cargando". */
export function veloLleno(sello = true) { crear(`tt-velo ya llena${sello ? '' : ' sin-sello'}`); }

/** Se desvanece y se quita. */
export function quitarVelo() {
  clearTimeout(reloj);
  const v = document.getElementById(ID);
  if (!v || v.classList.contains('fuera')) return;
  v.classList.add('ya', 'fuera');
  setTimeout(() => v.remove(), 550);
}
