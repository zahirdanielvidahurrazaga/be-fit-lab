// SQL contra la base de PRODUCCIÓN de Be Fit Lab (Supabase fifaowaiokauhuqklzwe)
// con la Management API. Sirve igual en Windows y en Mac (no necesita jq ni el llavero).
//
//   node scripts/sql.mjs leer "select …"              solo lectura (transacción read-only)
//   node scripts/sql.mjs leer -f consulta.sql
//   node scripts/sql.mjs escribir -f a.sql -f b.sql    ESCRIBE en producción (se juntan en orden
//   node scripts/sql.mjs escribir -e "update …"        y van en una sola petición)
//   node scripts/sql.mjs guardar-token                 guarda el token que está en el portapapeles
//
// Token = Personal Access Token (sbp_…) de la cuenta de Supabase dueña de Be Fit:
// variable BEFIT_SUPABASE_TOKEN, archivo ~/.supabase-befit-token o, en Mac, el llavero
// ("Supabase CLI"). NUNCA en el repo. El ref va fijo: no puede tocar otra base.
//
// "leer" lo puede correr Claude (regla de permiso `Bash(befit-sql-leer:*)`, el envoltorio de
// ~/.local/bin llama a este archivo). "escribir" lo corre Zahir con `!`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const REF = 'fifaowaiokauhuqklzwe';
const API = 'https://api.supabase.com/v1';
const ARCHIVO_TOKEN = path.join(os.homedir(), '.supabase-befit-token');

const salir = (msg) => { console.error(msg); process.exit(1); };
const limpiar = (t) => String(t || '').replace(/^﻿/, '').trim();

function leerToken() {
  if (process.env.BEFIT_SUPABASE_TOKEN) return limpiar(process.env.BEFIT_SUPABASE_TOKEN);
  if (fs.existsSync(ARCHIVO_TOKEN)) return limpiar(fs.readFileSync(ARCHIVO_TOKEN, 'utf8'));
  if (process.platform === 'darwin') {
    try {
      return limpiar(execFileSync('security', ['find-generic-password', '-s', 'Supabase CLI', '-w'], { encoding: 'utf8' }));
    } catch { /* no está en el llavero */ }
  }
  salir(`Falta el token. Copia tu token sbp_… y corre:  node scripts/sql.mjs guardar-token`);
}

const cabeceras = (token) => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });

async function proyecto(token) {
  const res = await fetch(`${API}/projects/${REF}`, { headers: cabeceras(token) });
  if (!res.ok) salir(`No pude leer el proyecto ${REF} (${res.status}): ${await res.text()}`);
  return res.json();
}

async function correr(sql, { soloLectura }) {
  const res = await fetch(`${API}/projects/${REF}/database/query`, {
    method: 'POST',
    headers: cabeceras(leerToken()),
    body: JSON.stringify(soloLectura ? { query: sql, read_only: true } : { query: sql }),
  });
  const texto = await res.text();
  if (!res.ok) salir(`Error ${res.status}: ${texto}`);
  return texto ? JSON.parse(texto) : [];
}

// -f archivo  |  -e "sql"  |  "sql suelto"  (se pueden repetir; se juntan en orden)
function juntarSql(args) {
  const partes = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-f') partes.push(limpiar(fs.readFileSync(args[++i] ?? salir('Falta el archivo después de -f'), 'utf8')));
    else if (args[i] === '-e') partes.push(limpiar(args[++i] ?? salir('Falta el SQL después de -e')));
    else partes.push(limpiar(args[i]));
  }
  const sql = partes.filter(Boolean).map((p) => (/;\s*$/.test(p) ? p : `${p}\n;`)).join('\n');
  if (!sql) salir('No hay SQL que correr.');
  return sql;
}

// Candado extra para "leer" (el de verdad es read_only en la API): sin comentarios ni textos
// entre comillas, no debe aparecer nada que escriba o que cambie la sesión.
const PROHIBIDAS = /\b(insert|update|delete|merge|upsert|drop|alter|create|grant|revoke|truncate|copy|call|do|execute|vacuum|reindex|cluster|refresh|begin|commit|rollback|savepoint|start|set|reset|discard|prepare|cron\.\w*schedule\w*|cron\.alter_job|net\.http_\w+|dblink|set_config|nextval|setval|pg_terminate_backend|pg_cancel_backend|pg_(?:try_)?advisory\w*|pg_notify|listen|lo_import|lo_export)\b|(?:^|;)\s*(?:end|abort)\b/i;
function revisarLectura(sql) {
  const sinTextos = sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, "''")
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/"(?:[^"]|"")*"/g, '""');
  const m = sinTextos.match(PROHIBIDAS);
  if (m) salir(`"leer" es solo lectura y la consulta trae "${(m[1] || m[0]).replace(/[;\s]/g, '')}". Para escribir: node scripts/sql.mjs escribir …`);
}

const [, , modo, ...resto] = process.argv;

if (modo === 'guardar-token') {
  let t = '';
  try {
    t = process.platform === 'win32'
      ? execFileSync('powershell', ['-NoProfile', '-Command', 'Get-Clipboard -Raw'], { encoding: 'utf8' })
      : execFileSync('pbpaste', { encoding: 'utf8' });
  } catch { salir('No pude leer el portapapeles.'); }
  t = limpiar(t);
  if (!/^sbp_\w{20,}$/.test(t)) salir('En el portapapeles no hay un token sbp_… (copia el token, no el comando).');
  const { name } = await proyecto(t);
  fs.writeFileSync(ARCHIVO_TOKEN, t, { encoding: 'utf8', mode: 0o600 });
  console.log(`Token guardado en ${ARCHIVO_TOKEN} · proyecto "${name}" (${REF}). Ya puedes borrar el portapapeles.`);
} else if (modo === 'leer') {
  const sql = juntarSql(resto);
  revisarLectura(sql);
  console.log(JSON.stringify(await correr(sql, { soloLectura: true }), null, 2));
} else if (modo === 'escribir') {
  const sql = juntarSql(resto);
  const { name } = await proyecto(leerToken());
  console.log(`Escribiendo en PRODUCCIÓN: "${name}" (${REF}), ${sql.length} caracteres de SQL…`);
  const filas = await correr(sql, { soloLectura: false });
  if (Array.isArray(filas) && filas.length) console.log(JSON.stringify(filas, null, 2));
  console.log('Listo.');
} else {
  salir('uso: node scripts/sql.mjs leer "<sql>" | leer -f archivo.sql | escribir -f archivo.sql [-e "<sql>"] | guardar-token');
}
