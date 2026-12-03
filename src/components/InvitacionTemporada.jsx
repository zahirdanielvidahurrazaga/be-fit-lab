// Día de lanzamiento del recap: la primera vez que la alumna abre la app desde el
// 20 de diciembre la lleva directo a su temporada (el telón ya es la invitación).
// Después queda la tarjeta-regalo en su pantalla de inicio (TarjetaTemporada).
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRecapAbierto, invitacionPendiente, marcarInvitacionVista, usarDemo } from '../lib/recap';
import { abrirVelo, veloLleno } from '../lib/veloTemporada';

const FUENTES = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@400..700&family=Inter:wght@300;400;500;600;700&display=swap';
const fuentes = () => { if (!document.querySelector(`link[href="${FUENTES}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FUENTES; document.head.appendChild(l); } };

const DESTINO = { CLIENT: '/temporada', COACH: '/coach/temporada', ADMIN: '/admin/temporada' };
const TEXTO = {
  // mismo título para todas (pedido de Zahir 2-dic); cambia solo el subtítulo
  CLIENT: ['Tu temporada Be Fit Lab', 'Abre tu casa · 11 ventanas', 'Abrir mi regalo'],
  COACH: ['Tu temporada Be Fit Lab', 'Abre tu casa · 8 ventanas', 'Abrir mi regalo'],
  ADMIN: ['Tu temporada Be Fit Lab', 'El año del estudio · 8 ventanas', 'Abrir'],
};

// Tarjeta-regalo (2-dic, idea de Zahir): papel blanco con un listón ancho de oro y su moño ilustrado
// (como su referencia), del tamaño del banner de la app y dentro del inicio (nada flotando).
// Estilos .tt-* en index.css. Al tocarla se desata el moño, se abre el listón y la luz crece hasta
// cubrir la pantalla con el satín del telón (veloTemporada.js): no se ve ninguna pantalla de carga.
export function TarjetaTemporada({ rol = 'CLIENT' }) {
  const navigate = useNavigate();
  const abierto = useRecapAbierto();
  const [abriendo, setAbriendo] = useState(false);
  const arte = useRef(null);
  useEffect(fuentes, []);
  if (!abierto || !DESTINO[rol]) return null;
  const abrir = () => {
    if (abriendo) return;
    setAbriendo(true);
    const r = arte.current?.getBoundingClientRect(); // la luz sale del nudo del moño
    setTimeout(() => abrirVelo(r ? r.left + r.width * 98 / 180 : window.innerWidth / 2, r ? r.top + r.height * 0.48 : window.innerHeight / 2), 260);
    setTimeout(() => { setAbriendo(false); navigate(DESTINO[rol]); }, 1100); // ya cubrió la pantalla
  };
  return (
    <button type="button" className={`tt${abriendo ? ' abre' : ''}`} onClick={abrir} aria-label={`Abrir ${TEXTO[rol][0]}`}>
      <ArteListon ref={arte} />
      <span className="tt-luz" aria-hidden="true" />
      <span className="tt-chispas" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <span className="tt-txt">
        <span className="tt-ceja">Ya llegó</span>
        <span className="tt-tit">Tu temporada<br />Be Fit Lab</span>
        <span className="tt-sub">{TEXTO[rol][1]}</span>
        <span className="tt-cta">{TEXTO[rol][2]} ›</span>
      </span>
    </button>
  );
}

// Día de lanzamiento: la PRIMERA vez que entra (desde el 20-dic) la app la lleva directo
// a su temporada. Ya no dibuja nada: para volver a verla está la TarjetaTemporada del inicio.
export default function InvitacionTemporada() {
  const { user, role } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const abierto = useRecapAbierto();
  usarDemo(); // recuerda ?demo=1 desde la primera pantalla (solo en desarrollo)
  const zona = { CLIENT: ['/portal', '/planes'], COACH: ['/coach'], ADMIN: ['/admin'] }[role]?.includes(pathname);
  const auto = !!user && !!DESTINO[role] && zona && abierto === true && invitacionPendiente();

  useEffect(() => {
    if (!auto) return;
    // directo, sin temporizador: si la pantalla se redibuja, un timeout cancelado dejaría a la alumna sin su recap
    marcarInvitacionVista();
    veloLleno(); // satín del telón en vez de ver la pantalla de carga
    navigate(DESTINO[role]);
  }, [auto, role, navigate]);

  return null;
}

// Listón ancho con su moño ilustrado (dorado mate con grano, pliegues con línea fina, canto claro
// y sombra desfasada) + un destello que lo cruza cada 6 s. Dos mitades de listón y el moño aparte
// para poder "desatarlo" al abrir.
function ArteListon({ ref }) {
  return (
    <svg ref={ref} className="tt-arte" viewBox="0 0 180 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="ttMotas" width="19" height="17" patternUnits="userSpaceOnUse">
          <g fill="#7E611B"><circle cx="1.2" cy="2.1" r=".38" opacity=".34"/><circle cx="5.8" cy="1" r=".3" opacity=".26"/><circle cx="14.2" cy="1.6" r=".32" opacity=".3"/><circle cx="17.5" cy="4.8" r=".36" opacity=".28"/><circle cx="7.7" cy="7.9" r=".36" opacity=".3"/><circle cx="12.4" cy="6.6" r=".3" opacity=".25"/><circle cx="1.9" cy="10.7" r=".36" opacity=".3"/><circle cx="6" cy="12.3" r=".3" opacity=".27"/><circle cx="14.9" cy="13.4" r=".32" opacity=".3"/><circle cx="18.2" cy="15.6" r=".3" opacity=".25"/><circle cx="9.3" cy="15.9" r=".32" opacity=".3"/><circle cx="11" cy="3.2" r=".26" opacity=".22"/></g>
          <g fill="#FFF4CC"><circle cx="9.6" cy="3.4" r=".42" opacity=".5"/><circle cx="3.1" cy="6.2" r=".34" opacity=".45"/><circle cx="16.1" cy="9" r=".42" opacity=".45"/><circle cx="10.8" cy="10.9" r=".36" opacity=".48"/><circle cx="4.4" cy="15.1" r=".42" opacity=".45"/><circle cx="13.6" cy="15" r=".3" opacity=".4"/></g>
        </pattern>
        <linearGradient id="ttBrillo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="180" y2="190">
          <stop offset="0" stopColor="#FFF8E0" stopOpacity="0"/><stop offset=".43" stopColor="#FFF8E0" stopOpacity="0"/><stop offset=".5" stopColor="#FFF8E0" stopOpacity=".7"/><stop offset=".57" stopColor="#FFF8E0" stopOpacity="0"/><stop offset="1" stopColor="#FFF8E0" stopOpacity="0"/>
          <animateTransform attributeName="gradientTransform" type="translate" values="-230 -230;-230 -230;230 230" keyTimes="0;.5;1" dur="6s" repeatCount="indefinite"/>
        </linearGradient>
        <path id="ttCa" d="M83 -4 L113 -4 C112.4 20 113.6 50 112.6 92 L83.6 92 C84.4 60 82.4 30 83 -4 Z"/>
        <path id="ttCb" d="M83.6 92 L112.6 92 C113.4 120 111.8 160 113 194 L83 194 C84 160 82.6 125 83.6 92 Z"/>
        <path id="ttLI" d="M88 82 C80 66 62 50 42 42 Q37 40.5 35 45 C28 58 20 71 15 81 Q13.5 85.5 18 86.5 C40 92 64 97 88 97 Z"/>
        <path id="ttLD" d="M108 82 C116 68 134 54 152 46 Q157 44 159 48.5 C164 59 169 70 171.5 80 Q172.5 85 168.5 86 C148 91 128 96 108 97 Z"/>
        <path id="ttPI" d="M90 100 C70 108 44 118 10 128 L26 136 L32 156 C54 142 76 124 95 107 Z"/>
        <path id="ttPD" d="M106 101 C126 114 148 127 173 139 L158 147.5 L155 163 C136 146 118 126 101 107 Z"/>
        <path id="ttN" d="M88 81 C92 77 104 77 108 81 C112 87 112 99 108 105 C104 110 92 110 88 105 C84 99 84 87 88 81 Z"/>
      </defs>
      {/* listón: dos mitades (al abrir se separan) */}
      <g className="tt-cA"><use href="#ttCa" className="b"/><use href="#ttCa" className="m"/><use href="#ttCa" className="s"/>
        <path className="l" d="M86 -4 C86.6 30 85.8 60 86.6 92 M110 -4 C109.4 30 110.4 60 109.6 92" opacity=".5"/></g>
      <g className="tt-cB"><use href="#ttCb" className="b"/><path className="h" d="M98 104 C100 130 97 155 99 194 L104 194 C102 158 105 130 101.5 104 Z"/><use href="#ttCb" className="m"/><use href="#ttCb" className="s"/>
        <path className="l" d="M86.6 92 C87.2 125 85.8 160 86.4 194 M109.6 92 C110.4 125 108.8 160 110 194" opacity=".5"/><path className="l" d="M97.5 104 C99.5 130 96.5 155 98.5 194" opacity=".45"/></g>
      {/* moño */}
      <g className="tt-lazo">
        <g className="sombra" transform="translate(3 4)"><use href="#ttPI"/><use href="#ttPD"/><use href="#ttLI"/><use href="#ttLD"/><use href="#ttN"/></g>
        {/* puntas */}
        <path className="r" d="M32 156 C54 142 76 124 95 107 L96 111.5 C78 127 57 145 36 159.5 Z"/>
        <path className="r" d="M155 163 C136 146 118 126 101 107 L99 111.5 C116 130 133 149 151.5 166.5 Z"/>
        <use href="#ttPI" className="b"/><use href="#ttPD" className="b"/>
        <path className="h" d="M90 100 C82 103 74 106 66 109 C75 109.5 84 107 92.5 104.5 Z"/>
        <path className="h" d="M106 101 C112 106 118 110 124 114 C117 113.5 111 110 104.5 106 Z" opacity=".4"/>
        <use href="#ttPI" className="m"/><use href="#ttPD" className="m"/><use href="#ttPI" className="s"/><use href="#ttPD" className="s"/>
        <path className="l" d="M88 104 C70 112 48 122 24 131"/><path className="l" d="M106 106 C122 120 140 136 157 150"/>
        <path className="lc" d="M86 101.8 C66 109.5 42 118.6 18 126"/><path className="lc" d="M108 103.2 C126 115 146 127 166 137.5" opacity=".5"/>
        {/* lazos */}
        <path className="r" d="M18 86.5 C40 92 64 97 88 97 L88 101.5 C64 101.5 40 97 20 91 Z"/>
        <path className="r" d="M168.5 86 C148 91 128 96 108 97 L108 101.5 C128 100.5 148 95.5 166.5 90.5 Z"/>
        <use href="#ttLI" className="b"/><use href="#ttLD" className="b"/>
        <path className="h" d="M41 45.5 C36 56 30 66 24 76 C31 72 38 62 44.5 50 Z"/>
        <path className="h" d="M110 84 C118 72 134 59 151 51 C146 61 131 73 113 91 Z" opacity=".38"/>
        <path className="h" d="M88 82 C84 86 82 90 84 96.5 C76 93 72 88 70 84 C76 85 82 84 88 82 Z" opacity=".35"/>
        <use href="#ttLI" className="m"/><use href="#ttLD" className="m"/><use href="#ttLI" className="s"/><use href="#ttLD" className="s"/>
        <path className="l" d="M86 86 C72 74 58 64 44 58"/><path className="l" d="M85 92 C68 88 50 86 30 85"/><path className="l" d="M40 48 C35.5 57 30 66.5 24 76"/>
        <path className="l" d="M110 87 C124 79 140 72 158 68"/><path className="l" d="M110 93 C128 91 146 88 164 84"/><path className="l" d="M155.5 51 C159.5 60.5 163.5 69.5 166.5 78"/>
        <path className="lc" d="M45 44.5 C62 51.5 76 63 85.5 78.5"/><path className="lc" d="M150 49 C134 56 120 66 110.5 79" opacity=".5"/>
        {/* nudo */}
        <use href="#ttN" className="b"/><use href="#ttN" className="m"/><use href="#ttN" className="s"/>
        <path className="l" d="M90 84 C95 88 97 97 94 107 M98 80 C102 87 103 97 100 108 M106 83 C108 90 108 99 105 106 M87 99 C92 103 102 103 108 99"/>
        <path className="lc" d="M92 81.5 C96 84 98 89 97.6 94"/>
      </g>
    </svg>
  );
}
