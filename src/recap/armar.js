// Convierte lo que regresa la RPC `mi_temporada` en las 12 ventanas de la casa.
// Todo el texto se arma aquí para que cada alumna vea SUS números y frases que
// tengan sentido aunque le falten datos (sin café, sin clases especiales, etc.).

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const ARRANQUE_APP = '2026-06-24';

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const fecha = iso => { if (!iso) return ''; const [, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m - 1]}`; };
const corta = iso => { if (!iso) return ''; const [, m, d] = iso.split('-').map(Number); return `${d} ${MESES[m - 1].slice(0, 3)}`; };
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
// Nombres que la dueña escribe en MAYÚSCULAS ("ROXANA VALENCIA DIAZ") → "Roxana"
const nombreBonito = n => {
  if (!n) return 'tu coach';
  const t = n.replace(/[^\p{L}\s.'-]/gu, '').trim() || n.trim(); // sin emojis ("Bren Flores💐")
  const primero = t === t.toUpperCase() ? t.split(/\s+/)[0] : t.split(/\s+/)[0];
  return t === t.toUpperCase() ? cap(primero.toLowerCase()) : (t.length <= 14 ? t : primero);
};
// Categorías de la base sin acentos / con guiones
const categoria = k => {
  const mapa = { relajacion: 'Relajación', resistencia: 'Resistencia', fuerza: 'Fuerza', 'resistencia-fuerza': 'Fuerza y resistencia', 'fuerza-resistencia': 'Fuerza y resistencia' };
  return mapa[(k || '').toLowerCase()] || cap(k || 'Pilates');
};
const hora = h => (h || '').replace(/\s*AM$/i, ' am').replace(/\s*PM$/i, ' pm');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const lista = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} y ${arr[arr.length - 1]}`;

export function armarTemporada(st) {
  const total = st.total || 0;
  const nombre = st.nombre || 'Tú';
  const W = [];

  // 1 · clases
  W.push({ id: 'clases', room: 'gym', big: String(total), label: total === 1 ? 'clase en tu temporada' : 'clases en tu temporada',
    sub: `Desde el ${fecha(st.primera)}.` + (st.con_checkin ? ` ${plural(st.con_checkin, 'de ellas con check-in', 'de ellas con check-in')} en recepción.` : ''),
    info: { total } });

  // 2 · disciplina
  const c0 = st.categorias?.[0], cl = st.clases || [];
  const favs = cl.length > 1 && cl[0].n === cl[1].n ? `${cl[0].k} y ${cl[1].k}, ${cl[0].n} de cada una` : cl[0] ? `${cl[0].k}, ${plural(cl[0].n, 'vez', 'veces')}` : '';
  W.push({ id: 'disciplina', room: 'fuerza', big: categoria(c0?.k), label: 'tu disciplina',
    sub: c0 ? `${c0.n} de tus ${total} clases.${favs ? ` Tu favorita: ${favs}.` : ''}` : 'Pruébalas todas en 2027.', info: {} });

  // 3 · coach
  const co = st.coaches || [], co0 = co[0];
  const siguen = co.slice(1).map(c => `${nombreBonito(c.k)} con ${c.n}`);
  W.push({ id: 'coach', room: 'coach', big: nombreBonito(co0?.k), label: 'tu coach de cabecera',
    sub: co0 ? `${plural(co0.n, 'clase', 'clases')} con ella.${siguen.length ? ` Le ${siguen.length === 1 ? 'sigue' : 'siguen'} ${lista(siguen)}.` : ''}` : '', info: { coach: nombreBonito(co0?.k) } });

  // 4 · hora
  const h0 = st.horas?.[0], hh = hora(h0?.k), esPM = /pm/.test(hh), num = parseInt(hh, 10) || 0;
  const frase = !esPM ? 'Las mañanas son tuyas.' : num >= 7 && num < 12 ? 'Las noches son tuyas.' : 'Las tardes son tuyas.';
  W.push({ id: 'hora', room: 'manana', big: hh || '—', label: 'tu hora', sub: h0 ? `Fuiste ${plural(h0.n, 'vez', 'veces')} a esa hora. ${frase}` : '', info: {} });

  // 5 · día
  const porDia = [0, 0, 0, 0, 0, 0, 0]; (st.dias || []).forEach(d => { porDia[d.k - 1] = d.n; });
  const top = porDia.indexOf(Math.max(...porDia)), entre = porDia.slice(0, 5), minEntre = Math.min(...entre);
  const parejo = minEntre > 0 && minEntre >= Math.max(...entre) * 0.8;
  W.push({ id: 'dia', room: 'calendario', big: cap(DIAS[top]), label: 'tu día favorito',
    sub: `${plural(porDia[top], 'clase', 'clases')} en ${DIAS[top]}.` + (parejo ? ` Y de lunes a viernes vas parejísima: ningún día baja de ${minEntre}.` : ''), info: { dias: porDia, diaTop: top } });

  // 6 · racha
  const ra = st.racha || { semanas: 0 };
  W.push({ id: 'racha', room: 'chimenea', big: plural(ra.semanas || 0, 'semana', 'semanas'), label: 'tu racha más larga',
    sub: ra.semanas > 1 ? `Del ${fecha(ra.desde)} al ${fecha(ra.hasta)} sin faltar una sola semana.` : 'La racha que viene la empiezas tú.', info: { semanas: ra.semanas || 1 } });

  // 7 · mes
  const m0 = (st.meses || []).slice().sort((a, b) => b.n - a.n)[0];
  const [yy, mm] = (m0?.k || '2026-07').split('-').map(Number), diasMes = new Date(yy, mm, 0).getDate();
  W.push({ id: 'mes', room: 'julio', big: cap(MESES[mm - 1]), label: 'tu mes más fuerte',
    sub: m0 ? `${plural(m0.n, 'clase', 'clases')} en ${diasMes} días.${m0.n > diasMes ? ' Más de una diaria.' : ''}` : '', info: { n: m0?.n || 0, mes: MESES[mm - 1] } });

  // 8 · cafetería
  const cf = st.cafe || { pedidos: 0 };
  if (cf.pedidos > 0) {
    const op = (cf.opciones || []).filter(o => o.n >= cf.pedidos / 2).map(o => o.k.toLowerCase());
    const fv = (cf.favoritos || []).slice(0, 2).map(f => f.k);
    W.push({ id: 'cafe', room: 'cafe', big: String(cf.pedidos), label: cf.pedidos === 1 ? 'pedido en la cafetería' : 'pedidos en la cafetería',
      sub: `${op.length ? `Casi siempre ${lista(op.slice(0, 2))}. ` : ''}${fv.length ? `${fv.length > 1 ? 'Tus favoritos' : 'Tu favorito'}: ${lista(fv)}.` : ''}`,
      info: { favs: fv, opcion: op.slice(0, 2).join(' · ') } });
  } else {
    W.push({ id: 'cafe', room: 'cafe', big: 'Pendiente', label: 'tu primer café', sub: 'Todavía no estrenas Coffee Lab. Tu primer latte de 2027 te está esperando.', info: {} });
  }

  // 9 · lugar
  const lu = st.lugar || { pos: 0, de: 0 };
  if (lu.pos && lu.pos <= 3) {
    W.push({ id: 'ranking', room: 'podio', big: `Nº ${lu.pos}`, label: `de ${lu.de} alumnas`, sub: lu.pos === 1 ? 'Nadie tomó más clases que tú esta temporada.' : 'Estás en el podio de la temporada.', info: { de: lu.de } });
  } else {
    const pct = lu.de ? Math.max(1, Math.ceil((lu.pos / lu.de) * 100)) : 100;
    const redondeo = [5, 10, 15, 20, 25, 30, 40, 50].find(p => pct <= p);
    W.push({ id: 'ranking', room: 'podio', big: redondeo ? `Top ${redondeo}%` : 'En la lista', label: redondeo ? 'de las más constantes' : 'de la temporada', sub: `Entre ${lu.de} alumnas de Be Fit Lab.`, info: { de: lu.de } });
  }

  // 10 · nivel (pedido de Brenda, 4-dic): el mismo ranking partido en tercios.
  // Tercio de arriba = Avanzado, el de en medio = Intermedio, el de abajo = Principiante.
  // `pos` viene con empates (cuántas tomaron más clases + 1), así que las empatadas caen juntas.
  const nivel = !lu.pos || !lu.de ? 0 : lu.pos <= Math.ceil(lu.de / 3) ? 2 : lu.pos <= Math.ceil((lu.de * 2) / 3) ? 1 : 0;
  const reparto = `Repartimos a ${lu.de ? `las ${lu.de}` : 'las'} alumnas en tres niveles según sus clases.`;
  W.push({ id: 'nivel', room: 'niveles', big: ['Principiante', 'Intermedio', 'Avanzado'][nivel], label: 'tu nivel de la temporada',
    sub: `${reparto} ${['Aquí empieza tu camino: 2027 es para subir.', 'Tú estás en el de en medio, a un paso del más alto.', 'Tú estás en el más alto.'][nivel]}`,
    info: { nivel } });

  // 11 · clases especiales
  W.push(st.especiales > 0
    ? { id: 'especiales', room: 'fiesta', big: String(st.especiales), label: st.especiales === 1 ? 'clase especial' : 'clases especiales', sub: 'No te perdiste las fiestas del estudio.', info: { n: st.especiales } }
    : { id: 'especiales', room: 'fiesta', big: '2027', label: 'tu primera clase especial', sub: 'Las clases temáticas te esperan el año que viene.', info: { n: 0 } });

  // 12 · primera clase
  const dDesde = st.primera ? diasEntre(ARRANQUE_APP, st.primera) : 0;
  const semanas = st.primera && st.hasta ? Math.floor(diasEntre(st.primera, st.hasta) / 7) : 0;
  W.push({ id: 'inicio', room: 'bienvenida', big: cap(fecha(st.primera)) || '—', label: 'tu primera clase',
    sub: dDesde <= 7 ? `Llegaste a los ${plural(Math.max(dDesde, 0), 'día', 'días')} de que abrió la app. Estás desde el principio.` : `Desde entonces van ${plural(semanas, 'semana', 'semanas')} juntas.`,
    info: { fecha: fecha(st.primera) } });

  return {
    name: nombre,
    range: `${corta(st.primera)} – ${corta(st.hasta)} 2026`,
    windows: W,
    story: { k: 'Mi temporada', big: String(total), bigl: 'clases en Be Fit Lab' },
    lugar: lu, modo: 'alumna', saludo: 'Bienvenida,', encabezado: 'MI TEMPORADA BE FIT', destacados: ['coach', 'disciplina', 'hora', 'racha', 'mes', 'cafe'],
  };
}

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const miles = n => Number(n || 0).toLocaleString('es-MX');
const reloj = h => { const m = /(\d+):(\d+)\s*(AM|PM)?/i.exec(h || ''); if (!m) return { h: 8, m: 0 }; let hh = +m[1] % 12; if (/pm/i.test(m[3] || '')) hh += 12; return { h: hh, m: +m[2] }; };
const mejorMes = meses => { const m0 = (meses || []).slice().sort((a, b) => b.n - a.n)[0]; const [, mm] = (m0?.k || '2026-07').split('-').map(Number); return { n: m0?.n || 0, mes: MESES[mm - 1] }; };
const porDiaDe = dias => { const p = [0, 0, 0, 0, 0, 0, 0]; (dias || []).forEach(d => { p[d.k - 1] = d.n; }); return p; };

// ---------- COACH: 8 ventanas ----------
export function armarCoach(st) {
  const W = [], h0 = st.horas?.[0], hh = hora(h0?.k), mm = mejorMes(st.meses), dias = porDiaDe(st.dias), top = dias.indexOf(Math.max(...dias));
  const asis = pct(st.con_checkin, st.lugares), ll = st.llena, fi = st.fieles || [];
  W.push({ id: 'clases', room: 'gym', big: miles(st.clases), label: st.clases === 1 ? 'clase dada' : 'clases dadas', sub: `Desde el ${fecha(st.primera)}. Cada una con su playlist, su energía y su cierre.`, info: { total: st.clases } });
  W.push({ id: 'lugares', room: 'fiesta', big: miles(st.lugares), label: 'lugares ocupados', sub: 'Todas las veces que alguien reservó un lugar en tu clase.', info: { n: st.lugares } });
  W.push({ id: 'alumnas', room: 'bienvenida', big: miles(st.alumnas), label: 'alumnas distintas', sub: 'Mujeres que tomaron al menos una clase contigo esta temporada.', info: { caption: `${miles(st.alumnas)} alumnas · mi temporada` } });
  W.push({ id: 'asistencia', room: 'podio', big: `${asis}%`, label: 'de asistencia', sub: `De cada 10 que reservan contigo, ${Math.round(asis / 10)} llegan y hacen check-in.`, info: { de: `${asis}%` } });
  W.push({ id: 'dia', room: 'calendario', big: cap(DIAS[top]), label: 'tu día más lleno', sub: `${miles(dias[top])} lugares ocupados en ${DIAS[top]}.`, info: { dias, diaTop: top, titulo: 'MIS DÍAS' } });
  W.push({ id: 'fieles', room: 'coach', big: fi[0]?.k || '—', label: 'tu alumna más fiel', sub: fi.length ? `${plural(fi[0].n, 'clase', 'clases')} contigo.${fi.length > 1 ? ` Le siguen ${lista(fi.slice(1).map(f => `${f.k} con ${f.n}`))}.` : ''}` : '', info: { coach: fi[0]?.k || '' } });
  W.push({ id: 'hora', room: 'manana', big: hh || '—', label: 'tu horario estrella', sub: h0 ? `${miles(h0.n)} lugares ocupados a esa hora.${ll ? ` Tu clase más llena: ${ll.title}, ${DIAS[ll.dow - 1]} ${hora(ll.time)}.` : ''}` : '', info: reloj(h0?.k) });
  W.push({ id: 'mes', room: 'julio', big: cap(mm.mes), label: 'tu mes más fuerte', sub: `${miles(mm.n)} lugares ocupados en tus clases.`, info: { n: mm.n, mes: mm.mes } });
  return {
    modo: 'coach', name: st.nombre || 'Coach', saludo: 'Bienvenida,', encabezado: 'MI TEMPORADA COMO COACH',
    range: `${corta(st.primera)} – ${corta(st.hasta)} 2026`, windows: W, lugar: null,
    story: { k: 'Mi temporada como coach', big: miles(st.clases), bigl: 'clases dadas en Be Fit Lab' }, destacados: ['lugares', 'alumnas', 'asistencia', 'hora', 'dia', 'mes'],
  };
}

// ---------- ESTUDIO (dueñas): 8 ventanas ----------
export function armarEstudio(st) {
  const W = [], c0 = st.categorias?.[0], h0 = st.horas?.[0], hh = hora(h0?.k), mm = mejorMes(st.meses), co = st.coaches || [], cf = st.cafe || {}, k = st.constante;
  const totalCat = (st.categorias || []).reduce((a, c) => a + c.n, 0);
  W.push({ id: 'clases', room: 'gym', big: miles(st.clases), label: 'clases impartidas', sub: `Con ${miles(st.lugares)} lugares ocupados y ${miles(st.con_checkin)} check-ins en recepción.`, info: { total: st.clases } });
  W.push({ id: 'alumnas', room: 'bienvenida', big: miles(st.alumnas), label: 'alumnas tomaron clase', sub: `${miles(st.nuevas)} cuentas nuevas se abrieron en la app desde junio.`, info: { caption: `${miles(st.alumnas)} alumnas · temporada 2026` } });
  W.push({ id: 'disciplina', room: 'fuerza', big: categoria(c0?.k), label: 'la disciplina más pedida', sub: c0 ? `${pct(c0.n, st.lugares)}% de todas las reservas.` : '', info: { cat: categoria(c0?.k) } });
  W.push({ id: 'hora', room: 'manana', big: hh || '—', label: 'el horario más lleno', sub: h0 ? `${miles(h0.n)} lugares ocupados.${st.horas?.[1] ? ` Le sigue ${hora(st.horas[1].k)}.` : ''}` : '', info: reloj(h0?.k) });
  W.push({ id: 'mes', room: 'julio', big: cap(mm.mes), label: 'el mes más fuerte', sub: `${miles(mm.n)} lugares ocupados en el mes.`, info: { n: mm.n, mes: mm.mes } });
  W.push({ id: 'coach', room: 'coach', big: nombreBonito(co[0]?.k), label: 'la coach con más clases', sub: co[0] ? `${plural(co[0].clases, 'clase', 'clases')} y ${miles(co[0].n)} lugares ocupados.${co[1] ? ` Le sigue ${nombreBonito(co[1].k)} con ${co[1].clases}.` : ''}` : '', info: { coach: nombreBonito(co[0]?.k) } });
  W.push({ id: 'cafe', room: 'cafe', big: miles(cf.pedidos), label: 'pedidos en Coffee Lab', sub: `${cf.favoritos?.[0] ? `El favorito: ${cf.favoritos[0].k}. ` : ''}$${miles(cf.total)} en la cafetería.`, info: { favs: (cf.favoritos || []).slice(0, 2).map(f => f.k), opcion: 'lo más pedido' } });
  W.push({ id: 'constante', room: 'podio', big: k?.k || '—', label: 'la alumna más constante', sub: k ? `${plural(k.n, 'clase', 'clases')} en la temporada. Ninguna fue más que ella.` : '', info: { de: k ? String(k.n) : '' } });
  return {
    modo: 'estudio', name: 'Be Fit Lab', saludo: 'Bienvenidas,', encabezado: 'NUESTRA TEMPORADA',
    range: `24 jun – ${corta(st.hasta)} 2026`, windows: W, lugar: null,
    story: { k: 'Nuestra temporada', big: miles(st.clases), bigl: 'clases impartidas' }, destacados: ['alumnas', 'disciplina', 'hora', 'mes', 'coach', 'cafe'],
    totalCat,
  };
}
