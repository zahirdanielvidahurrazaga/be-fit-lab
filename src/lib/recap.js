// "Tu temporada Be Fit" (recap de diciembre). Se abre SOLO por fecha de México,
// igual que las temporadas de Halloween/Muertos, y se puede apagar al instante
// con app_config.temporadas = false (mismo interruptor).
//
// Para verla antes del lanzamiento: ?recap=1 en la dirección (se recuerda en
// localStorage 'befit_recap'; ?recap=0 la apaga, ?recap=auto vuelve a la fecha).
import { useEffect, useState } from 'react';
import { mexicoTodayStr } from './dates';
import { leerInterruptor } from './temporada';

export const RECAP_ABRE = '2026-12-20';
export const RECAP_CIERRA = '2027-01-15';

function forzado() {
  try {
    const q = new URLSearchParams(window.location.search).get('recap');
    if (q === '1' || q === '0') localStorage.setItem('befit_recap', q);
    if (q === 'auto') localStorage.removeItem('befit_recap');
    const v = localStorage.getItem('befit_recap');
    return v === '1' ? true : v === '0' ? false : null;
  } catch { return null; }
}

/** ¿Ya se puede abrir la temporada? (fecha de México, no la del teléfono) */
export function recapAbierto(hoy = mexicoTodayStr()) {
  const f = forzado();
  if (f !== null) return f;
  return hoy >= RECAP_ABRE && hoy <= RECAP_CIERRA;
}

/** Fecha + interruptor remoto (app_config.temporadas). null mientras se consulta la base:
 *  no se abre nada sola hasta saber que las dueñas no la apagaron. ?recap=1|0 manda sobre todo. */
export function useRecapAbierto() {
  const f = forzado();
  const porFecha = recapAbierto();
  const [prendida, setPrendida] = useState(f !== null || !porFecha ? true : null);
  useEffect(() => {
    if (f !== null || !porFecha) return;
    let vivo = true;
    leerInterruptor().then(v => { if (vivo) setPrendida(v); });
    return () => { vivo = false; };
  }, [f, porFecha]);
  if (!porFecha) return false;
  return prendida;
}

// La invitación de pantalla completa sale UNA vez por aparato.
const CLAVE_INVITACION = 'befit_recap_invitacion_vista';
export function invitacionPendiente() {
  try {
    // ?invitacion=1 (para revisarla otra vez) cuenta UNA vez por pestaña; si no, al salir de la casa
    // y regresar a /portal con la misma dirección se volvería a abrir sola en ciclo.
    if (new URLSearchParams(window.location.search).get('invitacion') === '1' && !sessionStorage.getItem('befit_inv_usada')) return true;
    return !localStorage.getItem(CLAVE_INVITACION);
  } catch { return false; }
}
export function marcarInvitacionVista() { try { localStorage.setItem(CLAVE_INVITACION, mexicoTodayStr()); sessionStorage.setItem('befit_inv_usada', '1'); } catch { /* sin storage */ } }

// SOLO en desarrollo: ?demo=1 (se recuerda; ?demo=0 lo quita) hace que /temporada use
// los números de ejemplo aunque la cuenta no tenga clases. En producción siempre es false.
export function usarDemo() {
  if (!import.meta.env.DEV) return false;
  try {
    const q = new URLSearchParams(window.location.search).get('demo');
    if (q === '1') localStorage.setItem('befit_recap_demo', '1');
    if (q === '0') localStorage.removeItem('befit_recap_demo');
    return localStorage.getItem('befit_recap_demo') === '1';
  } catch { return false; }
}
