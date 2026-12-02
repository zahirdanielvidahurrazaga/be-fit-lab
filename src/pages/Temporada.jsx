// "Tu temporada Be Fit": la casa navideña en 3D con los números de la alumna.
// La experiencia (three.js) vive en src/recap/ y solo se descarga al entrar aquí.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useRecapAbierto, usarDemo } from '../lib/recap';

const FUENTES = 'https://fonts.googleapis.com/css2?family=Allura&family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..800;1,6..96,400..700&family=Jost:wght@300;400;500;600&display=swap';

// Solo en desarrollo: datos de ejemplo (archivo fuera de git) para ver la experiencia
// sin la función de la base o sin sesión. En producción este código ni existe.
const MODOS = {
  alumna: { rpc: 'mi_temporada', demo: 'stats', armar: 'armarTemporada', hay: s => s.total },
  coach: { rpc: 'temporada_coach', demo: 'coach', armar: 'armarCoach', hay: s => s.clases },
  estudio: { rpc: 'temporada_estudio', demo: 'estudio', armar: 'armarEstudio', hay: s => s.clases },
};

async function datosDemo(modo) {
  if (!import.meta.env.DEV) return null;
  const mods = import.meta.glob('../recap/demo-*.json');
  const k = Object.keys(mods).find(p => p.endsWith(`demo-${MODOS[modo].demo}.json`));
  return k ? (await mods[k]()).default : null;
}

async function cargarDatos(demo, modo) {
  if (demo) return datosDemo(modo);
  const { data, error } = await supabase.rpc(MODOS[modo].rpc);
  if (error) {
    if (import.meta.env.DEV) { console.warn(`[temporada] sin ${MODOS[modo].rpc} en la base; uso datos de ejemplo`, error.message); const d = await datosDemo(modo); if (d) return d; }
    throw error;
  }
  return data;
}

export default function Temporada({ demo: demoRuta = false, modo: modoProp = 'alumna' }) {
  const [modo] = useState(() => (import.meta.env.DEV && demoRuta && new URLSearchParams(window.location.search).get('modo')) || modoProp);
  const [demo] = useState(() => demoRuta || usarDemo());
  const raiz = useRef(null);
  const navigate = useNavigate();
  const abierto = useRecapAbierto(); // null = consultando el interruptor remoto
  const [estadoCarga, setEstado] = useState('cargando'); // cargando | lista | vacia | error
  const estado = !demo && abierto === false ? 'cerrada' : estadoCarga;

  useEffect(() => {
    if (!demo && abierto !== true) return;
    if (!document.querySelector(`link[href="${FUENTES}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FUENTES; document.head.appendChild(l); }
    let destruir = null, vivo = true;
    (async () => {
      try {
        const [stats, mod, armar, tpl] = await Promise.all([cargarDatos(demo, modo), import('../recap/experiencia.js'), import('../recap/armar.js'), import('../recap/plantilla.js')]);
        if (!vivo) return;
        if (!stats || !MODOS[modo].hay(stats)) { setEstado('vacia'); return; }
        raiz.current.innerHTML = tpl.PLANTILLA;
        setEstado('lista');
        destruir = await mod.iniciarTemporada(raiz.current, armar[MODOS[modo].armar](stats), { onClose: () => (demo ? window.location.reload() : navigate(-1)) });
        if (!vivo && destruir) destruir();
      } catch (e) {
        console.error('[temporada]', e);
        if (vivo) setEstado('error');
      }
    })();
    return () => { vivo = false; if (destruir) destruir(); };
  }, [navigate, demo, modo, abierto]);

  const aviso = (titulo, texto) => (
    <div style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', padding: 24, background: 'linear-gradient(180deg,#141833,#5A3A5E 70%,#C98E8E)', color: '#FBF5EE', textAlign: 'center' }}>
      <div style={{ maxWidth: 340 }}>
        <img src="/favicon_peach.png" alt="" style={{ width: 64, height: 64, borderRadius: '50%', background: '#FBF5EE', padding: 8 }} />
        <h1 style={{ fontFamily: "'Bodoni Moda', Georgia, serif", fontWeight: 600, fontSize: 30, margin: '16px 0 8px' }}>{titulo}</h1>
        <p style={{ fontFamily: "'Jost', system-ui, sans-serif", fontSize: 15, lineHeight: 1.5, opacity: 0.85, margin: '0 0 22px' }}>{texto}</p>
        <button onClick={() => navigate(-1)} style={{ border: 0, borderRadius: 999, padding: '12px 26px', background: '#FBF5EE', color: '#6E2230', fontWeight: 600, cursor: 'pointer' }}>Regresar</button>
      </div>
    </div>
  );

  return (
    <>
      <div ref={raiz} className="recap-root" style={estado === 'lista' ? undefined : { display: 'none' }} />
      {estado === 'cargando' && <div style={{ position: 'fixed', inset: 0, background: '#12091a' }} />}
      {estado === 'cerrada' && aviso('Ya casi…', 'Tu temporada Be Fit se abre el 20 de diciembre.')}
      {estado === 'vacia' && aviso('Tu temporada empieza ahora', 'Todavía no tienes clases en esta temporada. Reserva la primera y el año que viene esta casa será tuya.')}
      {estado === 'error' && aviso('No se pudo abrir', 'Revisa tu conexión e inténtalo de nuevo en un momento.')}
    </>
  );
}
