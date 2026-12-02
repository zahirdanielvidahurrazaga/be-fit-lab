-- ============================================================================
-- RECAP "Tu temporada Be Fit" (diciembre 2026)
-- mi_temporada(p_user, p_hasta) → json con los números de la temporada de UNA alumna.
--
-- · Solo LECTURA: no escribe nada.
-- · SECURITY DEFINER porque el lugar ("la número N de M") necesita contar a todas
--   las alumnas; pero lo único que sale de las demás son DOS NÚMEROS (pos y total),
--   nunca nombres ni datos.
-- · Una alumna solo puede pedir la suya. Solo ADMIN (las dueñas) puede pedir la de otra
--   (antes era is_any_staff → coaches y baristas podían ver la de cualquier alumna; corregido 22-nov).
-- · "Clase tomada" = reserva confirmed de una clase cuya fecha ya pasó (hasta p_hasta).
-- · La temporada arranca el 24-jun-2026 (no hay datos antes): por eso es "temporada" y no "año".
-- ============================================================================
create or replace function public.mi_temporada(p_user uuid default null, p_hasta date default null)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := coalesce(p_user, auth.uid());
  v_hasta date := coalesce(p_hasta, least((now() at time zone 'America/Mexico_City')::date, date '2026-12-19'));
  v json;
begin
  if v_uid is null then raise exception 'NO_AUTENTICADA'; end if;
  if p_user is not null and p_user is distinct from auth.uid() and not coalesce(public.is_admin(), false) then
    raise exception 'NO_AUTORIZADO';
  end if;

  with r as (
    select c.*, coalesce(c.date, c.class_date) d, rs.checked_in
    from reservations rs join classes c on c.id = rs.class_id
    where rs.user_id = v_uid and rs.status = 'confirmed'
      and coalesce(c.date, c.class_date) between date '2026-06-24' and v_hasta
  ),
  semanas as (select distinct date_trunc('week', d)::date w from r),
  islas as (select w, w - (row_number() over (order by w))::int * 7 g from semanas),
  racha as (select count(*) n, min(w) desde, max(w) + 6 hasta from islas group by g order by 1 desc, 2 desc limit 1),
  conteo as (
    select rs.user_id, count(*) n
    from reservations rs join classes c on c.id = rs.class_id join users u on u.id = rs.user_id
    where u.role = 'CLIENT' and rs.status = 'confirmed'
      and coalesce(c.date, c.class_date) between date '2026-06-24' and v_hasta
    group by 1
  ),
  cafe as (select * from cafe_orders where user_id = v_uid and status = 'completed' and created_at < (v_hasta + 1)),
  cafe_items as (select it->>'name' k, coalesce((it->>'qty')::int, 1) q, it from cafe, jsonb_array_elements(cafe.items) it)
  select json_build_object(
    'nombre', (select split_part(trim(full_name), ' ', 1) from users where id = v_uid),
    'hasta', v_hasta,
    'total', (select count(*) from r),
    'con_checkin', (select count(*) filter (where checked_in) from r),
    'primera', (select min(d) from r),
    'ultima', (select max(d) from r),
    'categorias', (select coalesce(json_agg(x), '[]') from (select coalesce(nullif(trim(category), ''), title) k, count(*) n from r group by 1 order by 2 desc limit 3) x),
    'clases', (select coalesce(json_agg(x), '[]') from (select title k, count(*) n from r group by 1 order by 2 desc, 1 limit 3) x),
    'coaches', (select coalesce(json_agg(x), '[]') from (
        select coalesce(nullif(trim(u.full_name), ''), nullif(trim(r.instructor), ''), 'tu coach') k, count(*) n
        from r left join users u on u.id = r.coach_id group by 1 order by 2 desc limit 3) x),
    'horas', (select coalesce(json_agg(x), '[]') from (select time k, count(*) n from r group by 1 order by 2 desc limit 3) x),
    'dias', (select coalesce(json_agg(x), '[]') from (select extract(isodow from d)::int k, count(*) n from r group by 1 order by 1) x),
    'meses', (select coalesce(json_agg(x), '[]') from (select to_char(d, 'YYYY-MM') k, count(*) n from r group by 1 order by 1) x),
    'racha', (select json_build_object('semanas', n, 'desde', desde, 'hasta', hasta) from racha),
    'especiales', (select count(*) filter (where is_special) from r),
    'cafe', json_build_object(
        'pedidos', (select count(*) from cafe),
        'total', (select coalesce(sum(total), 0) from cafe),
        'favoritos', (select coalesce(json_agg(x), '[]') from (select k, sum(q) n from cafe_items group by 1 order by 2 desc, 1 limit 3) x),
        'opciones', (select coalesce(json_agg(x), '[]') from (select o->>'name' k, count(*) n from cafe_items, jsonb_array_elements(coalesce(it->'options', '[]')) o group by 1 order by 2 desc limit 3) x)),
    'lugar', json_build_object(
        'pos', (select count(*) + 1 from conteo where n > (select count(*) from r)),
        'de', (select count(*) from conteo))
  ) into v;
  return v;
end;
$$;

revoke all on function public.mi_temporada(uuid, date) from public, anon;
grant execute on function public.mi_temporada(uuid, date) to authenticated;
