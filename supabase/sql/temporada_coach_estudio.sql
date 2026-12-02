-- ============================================================================
-- RECAP de diciembre para COACHES y para las DUEÑAS (complementa mi_temporada.sql)
-- Solo LECTURA. Temporada = 24-jun-2026 → p_hasta (por defecto hoy, tope 19-dic).
--
-- temporada_coach(p_coach)  → la coach ve la suya (clases donde ella es classes.coach_id);
--                             solo ADMIN puede pedir la de otra coach (antes is_any_staff; corregido 22-nov).
--                             De sus alumnas solo sale el PRIMER NOMBRE de las 3 más fieles
--                             (ya las ve en su lista de cada clase).
-- temporada_estudio()       → solo ADMIN. Números de todo el estudio.
-- ============================================================================
create or replace function public.temporada_coach(p_coach uuid default null, p_hasta date default null)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := coalesce(p_coach, auth.uid());
  v_hasta date := coalesce(p_hasta, least((now() at time zone 'America/Mexico_City')::date, date '2026-12-19'));
  v json;
begin
  if v_uid is null then raise exception 'NO_AUTENTICADA'; end if;
  if v_uid is distinct from auth.uid() and not coalesce(public.is_admin(), false) then raise exception 'NO_AUTORIZADO'; end if;

  with cl as (
    select c.*, coalesce(c.date, c.class_date) d from classes c
    where c.coach_id = v_uid and coalesce(c.date, c.class_date) between date '2026-06-24' and v_hasta
  ),
  rs as (select r.*, cl.d, cl.title, cl.time, cl.max_spots, cl.spots from reservations r join cl on cl.id = r.class_id where r.status = 'confirmed'),
  por_clase as (select cl.id, cl.title, cl.time, extract(isodow from cl.d)::int dow, coalesce(nullif(cl.max_spots, 0), nullif(cl.spots, 0)) cupo,
                       (select count(*) from rs where rs.class_id = cl.id) n from cl)
  select json_build_object(
    'nombre', (select split_part(trim(full_name), ' ', 1) from users where id = v_uid),
    'hasta', v_hasta,
    'clases', (select count(*) from cl),
    'lugares', (select count(*) from rs),
    'alumnas', (select count(distinct user_id) from rs),
    'con_checkin', (select count(*) filter (where checked_in) from rs),
    'primera', (select min(d) from cl),
    'llena', (select row_to_json(x) from (
        select title, time, dow, count(*) sesiones, round(avg(n)::numeric, 1) promedio, count(*) filter (where cupo is not null and n >= cupo) llenas
        from por_clase group by 1, 2, 3 having count(*) >= 2 order by llenas desc, promedio desc limit 1) x),
    'fieles', (select coalesce(json_agg(x), '[]') from (
        select split_part(trim(u.full_name), ' ', 1) k, count(*) n from rs join users u on u.id = rs.user_id
        group by u.id, u.full_name order by 2 desc limit 3) x),
    'horas', (select coalesce(json_agg(x), '[]') from (select time k, count(*) n from rs group by 1 order by 2 desc limit 3) x),
    'dias', (select coalesce(json_agg(x), '[]') from (select extract(isodow from d)::int k, count(*) n from rs group by 1 order by 1) x),
    'meses', (select coalesce(json_agg(x), '[]') from (select to_char(d, 'YYYY-MM') k, count(*) n from rs group by 1 order by 1) x),
    'categorias', (select coalesce(json_agg(x), '[]') from (select coalesce(nullif(trim(category), ''), title) k, count(*) n from cl group by 1 order by 2 desc limit 3) x)
  ) into v;
  return v;
end; $$;

create or replace function public.temporada_estudio(p_hasta date default null)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  v_hasta date := coalesce(p_hasta, least((now() at time zone 'America/Mexico_City')::date, date '2026-12-19'));
  v json;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'NO_AUTORIZADO'; end if;

  with cl as (select c.*, coalesce(c.date, c.class_date) d from classes c where coalesce(c.date, c.class_date) between date '2026-06-24' and v_hasta),
  rs as (select r.*, cl.d, cl.title, cl.time, cl.category, cl.coach_id, cl.instructor from reservations r join cl on cl.id = r.class_id join users u on u.id = r.user_id
         where r.status = 'confirmed' and u.role = 'CLIENT'),
  cafe as (select * from cafe_orders where status = 'completed' and created_at < (v_hasta + 1)),
  cafe_items as (select it->>'name' k, coalesce((it->>'qty')::int, 1) q from cafe, jsonb_array_elements(cafe.items) it)
  select json_build_object(
    'nombre', 'Be Fit Lab',
    'hasta', v_hasta,
    'clases', (select count(*) from cl),
    'lugares', (select count(*) from rs),
    'alumnas', (select count(distinct user_id) from rs),
    'nuevas', (select count(*) from users where role = 'CLIENT' and created_at::date between date '2026-06-24' and v_hasta),
    'con_checkin', (select count(*) filter (where checked_in) from rs),
    'categorias', (select coalesce(json_agg(x), '[]') from (select coalesce(nullif(trim(category), ''), title) k, count(*) n from rs group by 1 order by 2 desc limit 3) x),
    'horas', (select coalesce(json_agg(x), '[]') from (select time k, count(*) n from rs group by 1 order by 2 desc limit 3) x),
    'dias', (select coalesce(json_agg(x), '[]') from (select extract(isodow from d)::int k, count(*) n from rs group by 1 order by 1) x),
    'meses', (select coalesce(json_agg(x), '[]') from (select to_char(d, 'YYYY-MM') k, count(*) n from rs group by 1 order by 1) x),
    'coaches', (select coalesce(json_agg(x), '[]') from (
        select coalesce(nullif(trim(u.full_name), ''), 'Coach') k, count(distinct cl.id) clases,
               (select count(*) from rs where rs.coach_id = u.id) n
        from cl join users u on u.id = cl.coach_id group by u.id, u.full_name order by 2 desc limit 3) x),
    'constante', (select row_to_json(x) from (select split_part(trim(u.full_name), ' ', 1) k, count(*) n from rs join users u on u.id = rs.user_id group by u.id, u.full_name order by 2 desc limit 1) x),
    'cafe', json_build_object(
        'pedidos', (select count(*) from cafe),
        'total', (select coalesce(sum(total), 0) from cafe),
        'favoritos', (select coalesce(json_agg(x), '[]') from (select k, sum(q) n from cafe_items group by 1 order by 2 desc, 1 limit 3) x))
  ) into v;
  return v;
end; $$;

revoke all on function public.temporada_coach(uuid, date) from public, anon;
revoke all on function public.temporada_estudio(date) from public, anon;
grant execute on function public.temporada_coach(uuid, date) to authenticated;
grant execute on function public.temporada_estudio(date) to authenticated;
