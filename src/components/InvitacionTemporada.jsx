// Día de lanzamiento del recap: la primera vez que la alumna abre la app desde el
// 20 de diciembre le llega "una carta" a pantalla completa. Sale una sola vez por
// aparato; después queda la tarjeta en el Portal (TarjetaTemporada).
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRecapAbierto, invitacionPendiente, marcarInvitacionVista, usarDemo } from '../lib/recap';

const VINO = '#8E2F3C', VINO_O = '#6E2230', PAPEL = '#FFFBF6', ORO = '#E0B45C';
const FUENTES = 'https://fonts.googleapis.com/css2?family=Allura&family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..800;1,6..96,400..700&family=Jost:wght@300;400;500;600&display=swap';
const fuentes = () => { if (!document.querySelector(`link[href="${FUENTES}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FUENTES; document.head.appendChild(l); } };

const DESTINO = { CLIENT: '/temporada', COACH: '/coach/temporada', ADMIN: '/admin/temporada' };
const TEXTO = {
  CLIENT: ['Tu temporada Be Fit', 'Abre tu casa · 11 ventanas'],
  COACH: ['Tu temporada como coach', 'Abre tu casa · 8 ventanas'],
  ADMIN: ['La temporada de Be Fit Lab', 'El año del estudio · 8 ventanas'],
};

export function TarjetaTemporada({ rol = 'CLIENT' }) {
  const navigate = useNavigate();
  const abierto = useRecapAbierto();
  useEffect(fuentes, []);
  if (!abierto) return null;
  return (
    <button onClick={() => navigate(DESTINO[rol])} style={{
      width: '100%', border: 0, cursor: 'pointer', textAlign: 'left', marginBottom: 20, borderRadius: 24, padding: '18px 20px', position: 'relative', overflow: 'hidden',
      background: `radial-gradient(circle at 85% 20%, rgba(224,180,92,.35), transparent 40%), linear-gradient(135deg, ${VINO}, ${VINO_O})`, color: PAPEL,
      boxShadow: '0 14px 30px -14px rgba(110,34,48,.6)', display: 'flex', alignItems: 'center', gap: 14 }}>
      <span style={{ width: 54, height: 54, flex: 'none', borderRadius: '50%', background: PAPEL, display: 'grid', placeItems: 'center', boxShadow: `0 0 0 2px ${ORO}` }}>
        <img src="/favicon_peach.png" alt="" style={{ width: 38, height: 38 }} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontFamily: "'Allura', cursive", fontSize: 26, lineHeight: 1, color: '#F2C9C2' }}>Ya llegó</span>
        <span style={{ display: 'block', fontFamily: "'Bodoni Moda', Georgia, serif", fontWeight: 600, fontSize: 21, lineHeight: 1.15 }}>{TEXTO[rol][0]}</span>
        <span style={{ display: 'block', fontFamily: "'Jost', system-ui, sans-serif", fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', opacity: 0.85, marginTop: 4 }}>{TEXTO[rol][1]}</span>
      </span>
      <span aria-hidden style={{ fontSize: 22, color: ORO }}>›</span>
    </button>
  );
}

// Día de lanzamiento: la PRIMERA vez que entra (desde el 20-dic) la app la lleva directo
// a su temporada (el telón ya es la invitación). Después queda un regalo 3D flotando
// en su pantalla de inicio para volver a verla.
export default function InvitacionTemporada() {
  const { user, role } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [abriendo, setAbriendo] = useState(false);
  const abierto = useRecapAbierto();
  usarDemo(); // recuerda ?demo=1 desde la primera pantalla (solo en desarrollo)
  const zona = { CLIENT: ['/portal', '/planes'], COACH: ['/coach'], ADMIN: ['/admin'] }[role]?.includes(pathname);
  const activo = !!user && !!DESTINO[role] && zona && abierto === true;
  const auto = activo && invitacionPendiente();

  useEffect(() => {
    if (!auto) return;
    // directo, sin temporizador: si la pantalla se redibuja, un timeout cancelado dejaría a la alumna sin su recap
    marcarInvitacionVista();
    navigate(DESTINO[role]);
  }, [auto, role, navigate]);

  if (!activo || auto) return null;
  const abrir = () => { if (abriendo) return; setAbriendo(true); setTimeout(() => { setAbriendo(false); navigate(DESTINO[role]); }, 750); };
  return (
    <button className={`rg${abriendo ? ' abre' : ''}${role === 'ADMIN' ? ' rg-admin' : ''}`} onClick={abrir} aria-label={`Volver a ver ${TEXTO[role][0]}`}>
      <span className="rg-halo" aria-hidden="true" />
      <span className="rg-escena" aria-hidden="true">
        <span className="rg-caja">
          <i className="rg-c f" /><i className="rg-c b" /><i className="rg-c l" /><i className="rg-c r" /><i className="rg-c d" /><i className="rg-c t" />
          <span className="rg-tapa">
            <i className="rg-p f" /><i className="rg-p b" /><i className="rg-p l" /><i className="rg-p r" /><i className="rg-p t" />
            <span className="rg-lazo"><i /><i /></span>
          </span>
        </span>
      </span>
      <span className="rg-chispas" aria-hidden="true"><i /><i /><i /><i /></span>
      <span className="rg-et">{role === 'ADMIN' ? 'Nuestra temporada' : 'Tu temporada'}</span>
    </button>
  );
}
