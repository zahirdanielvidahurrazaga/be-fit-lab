-- ============================================================================
-- Aviso del día de lanzamiento de "Tu temporada Be Fit"
-- Domingo 20-dic-2026, desde las 9:03 AM hora de México (15:03 UTC; cron.timezone = GMT
-- en prod, verificado 22-nov; México ya no cambia de horario).
--
-- Rehecho 22-nov tras /codex:adversarial-review:
-- · Reintenta cada 10 min (9:03 → 17:53 MX) si un intento falla, en vez de esperar a 2027.
-- · Candado de año/fecha: solo envía el 20-dic-2026; cualquier otro día se borra sin mandar nada.
-- · Sin duplicados: no manda a quien ya tiene el aviso (data.kind = 'temporada'), aunque
--   se reaplique este archivo o corra dos veces.
-- · Respeta el interruptor app_config.temporadas (si existe y es false: no manda y se borra).
--   Se lee con to_jsonb para que no falle mientras la columna no exista.
-- · El push lo entrega el trigger de siempre (notification_logs).
--
-- Solo a alumnas (CLIENT) con al menos una clase en la temporada (sin clases la casa sale vacía).
-- Revertir antes de la fecha:  select cron.unschedule('temporada_lanzamiento');
-- ============================================================================
select cron.schedule('temporada_lanzamiento', '3-59/10 15-23 20 12 *', $job$
do $$
declare
  v_hoy date := (now() at time zone 'America/Mexico_City')::date;
  v_prendida boolean := coalesce((select (to_jsonb(a) ->> 'temporadas')::boolean from public.app_config a where a.id = 1), true);
begin
  if v_hoy = date '2026-12-20' and v_prendida then
    insert into public.notification_logs (user_id, type, title, body, data)
    select u.id, 'general',
           'Tu temporada Be Fit ya llegó',
           'Te dejamos una carta: abre tu casa y descubre las 12 ventanas de tu temporada en el estudio.',
           jsonb_build_object('kind', 'temporada')
    from public.users u
    where u.role = 'CLIENT'
      and exists (
        select 1 from public.reservations r join public.classes c on c.id = r.class_id
        where r.user_id = u.id and r.status = 'confirmed'
          and coalesce(c.date, c.class_date) between date '2026-06-24' and date '2026-12-19')
      and not exists (
        select 1 from public.notification_logs n
        where n.user_id = u.id and n.data ->> 'kind' = 'temporada');
  end if;
  -- si el insert falla, se lanza el error antes de llegar aquí y el siguiente intento (10 min) lo reintenta
  perform cron.unschedule('temporada_lanzamiento');
end $$;
$job$);
