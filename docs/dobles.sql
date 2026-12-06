-- Torneos de dobles.
-- Idea: en dobles cada pareja tiene un "titular" (un jugador de la pareja) que
-- se guarda en partidos.jugador_a_id / jugador_b_id. Así las funciones de
-- individual siguen funcionando igual; los nombres, avisos y permisos de pareja
-- se resuelven con titular_de(), miembros_de() y nombre_lado().
-- En individual no hay filas en pareja_miembros, así que todo se comporta como antes.

-- 1. Modalidad del torneo
alter table public.torneos add column if not exists modalidad text not null default 'individual';
alter table public.torneos drop constraint if exists torneos_modalidad_check;
alter table public.torneos add constraint torneos_modalidad_check check (modalidad in ('individual', 'dobles'));

-- 2. Parejas
create table if not exists public.parejas (
  id uuid primary key default gen_random_uuid(),
  torneo_id uuid not null references public.torneos(id) on delete cascade,
  nombre text not null,
  creado_en timestamptz not null default now()
);

create table if not exists public.pareja_miembros (
  torneo_id uuid not null references public.torneos(id) on delete cascade,
  pareja_id uuid not null references public.parejas(id) on delete cascade,
  jugador_id uuid not null references public.jugadores(id),
  titular boolean not null default false,
  primary key (torneo_id, jugador_id)
);
create index if not exists pareja_miembros_pareja_idx on public.pareja_miembros (pareja_id);

alter table public.parejas enable row level security;
alter table public.pareja_miembros enable row level security;
revoke all on public.parejas, public.pareja_miembros from public, anon, authenticated;
grant select on public.parejas, public.pareja_miembros to authenticated;

drop policy if exists "ver parejas del torneo" on public.parejas;
create policy "ver parejas del torneo" on public.parejas for select to authenticated
  using (public.estoy_en_torneo(torneo_id) or public.soy_organizador(torneo_id));

drop policy if exists "ver miembros de pareja" on public.pareja_miembros;
create policy "ver miembros de pareja" on public.pareja_miembros for select to authenticated
  using (public.estoy_en_torneo(torneo_id) or public.soy_organizador(torneo_id));

-- 3. Ayudas
create or replace function public.titular_de(p_torneo uuid, p_jugador uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select t.jugador_id
       from public.pareja_miembros m
       join public.pareja_miembros t on t.pareja_id = m.pareja_id and t.titular
      where m.torneo_id = p_torneo and m.jugador_id = p_jugador),
    p_jugador);
$$;

create or replace function public.miembros_de(p_torneo uuid, p_titular uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.jugador_id
    from public.pareja_miembros m
   where m.torneo_id = p_torneo
     and m.pareja_id = (select x.pareja_id from public.pareja_miembros x
                         where x.torneo_id = p_torneo and x.jugador_id = p_titular)
  union all
  select p_titular
   where not exists (select 1 from public.pareja_miembros x
                      where x.torneo_id = p_torneo and x.jugador_id = p_titular);
$$;

create or replace function public.nombre_lado(p_torneo uuid, p_titular uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select pa.nombre
       from public.pareja_miembros m
       join public.parejas pa on pa.id = m.pareja_id
      where m.torneo_id = p_torneo and m.jugador_id = p_titular and m.titular),
    (select j.nombre from public.jugadores j where j.id = p_titular));
$$;

-- 4. Sorteo de parejas (se hace solo al generar el cuadro o el calendario)
create or replace function public.formar_parejas(p_torneo uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ids uuid[]; n int; i int; a uuid; b uuid; v_pareja uuid; na text; nb text;
begin
  if exists (select 1 from public.pareja_miembros where torneo_id = p_torneo) then
    return;
  end if;
  select array_agg(jugador_id order by random()) into v_ids
    from public.participantes where torneo_id = p_torneo;
  n := coalesce(array_length(v_ids, 1), 0);
  if n < 4 then raise exception 'Para dobles hacen falta al menos 4 jugadores'; end if;
  if n % 2 = 1 then
    raise exception 'Para dobles hace falta un número par de jugadores (ahora hay %). Añade a una persona más.', n;
  end if;
  for i in 0 .. n / 2 - 1 loop
    a := v_ids[2 * i + 1];
    b := v_ids[2 * i + 2];
    select nombre into na from public.jugadores where id = a;
    select nombre into nb from public.jugadores where id = b;
    insert into public.parejas (torneo_id, nombre) values (p_torneo, na || ' y ' || nb)
      returning id into v_pareja;
    insert into public.pareja_miembros (torneo_id, pareja_id, jugador_id, titular)
      values (p_torneo, v_pareja, a, true), (p_torneo, v_pareja, b, false);
  end loop;
end $$;

-- 5. Generar cuadro (ahora exige ser organizador y no permite repetirlo)
create or replace function public.generar_cuadro(p_torneo uuid, p_primer_plazo date, p_dias integer)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare
  v_t torneos%rowtype; ids uuid[]; n int; s int := 2; rondas int := 1; r int; m int; k int;
  seeds int[] := array[1, 2]; nuevo int[]; x int; sa int; sb int; pa uuid; pb uuid; v_tp uuid; v_total int;
  rec record;
begin
  select * into v_t from torneos where id = p_torneo;
  if not public.soy_organizador(p_torneo) then
    raise exception 'Solo el organizador puede generar el cuadro';
  end if;
  if exists (select 1 from partidos where torneo_id = p_torneo) then
    raise exception 'Este torneo ya tiene el calendario generado';
  end if;
  if v_t.modalidad = 'dobles' then
    perform public.formar_parejas(p_torneo);
    select array_agg(jugador_id order by random()) into ids
      from public.pareja_miembros where torneo_id = p_torneo and titular;
  elsif v_t.eliminatoria_sorteo then
    select array_agg(jugador_id order by random()) into ids from participantes where torneo_id = p_torneo;
  else
    select array_agg(jugador_id order by invitado_en, jugador_id) into ids from participantes where torneo_id = p_torneo;
  end if;
  n := coalesce(array_length(ids, 1), 0);
  if n < 2 then raise exception 'Hacen falta al menos 2 jugadores'; end if;
  while s < n loop s := s * 2; rondas := rondas + 1; end loop;

  k := 2;
  while k < s loop
    k := k * 2; nuevo := '{}';
    foreach x in array seeds loop nuevo := nuevo || x || (k + 1 - x); end loop;
    seeds := nuevo;
  end loop;

  for r in 1 .. rondas loop
    for m in 1 .. (s / (2 ^ r)::int) loop
      insert into partidos (torneo_id, ronda, posicion, fecha_limite)
      values (p_torneo, r, m, p_primer_plazo + (r - 1) * p_dias);
    end loop;
  end loop;

  update partidos x set
    siguiente_id = y.id,
    siguiente_lado = case when x.posicion % 2 = 1 then 'a' else 'b' end
  from partidos y
  where x.torneo_id = p_torneo and y.torneo_id = p_torneo
    and not x.es_tercer_puesto and not y.es_tercer_puesto
    and y.ronda = x.ronda + 1 and y.posicion = (x.posicion + 1) / 2;

  for m in 1 .. s / 2 loop
    sa := seeds[2 * m - 1]; sb := seeds[2 * m];
    pa := case when sa <= n then ids[sa] end;
    pb := case when sb <= n then ids[sb] end;
    if pa is not null and pb is not null then
      update partidos set jugador_a_id = pa, jugador_b_id = pb
       where torneo_id = p_torneo and ronda = 1 and posicion = m;
    else
      select * into rec from partidos where torneo_id = p_torneo and ronda = 1 and posicion = m;
      if rec.siguiente_lado = 'a' then
        update partidos set jugador_a_id = coalesce(pa, pb) where id = rec.siguiente_id;
      else
        update partidos set jugador_b_id = coalesce(pa, pb) where id = rec.siguiente_id;
      end if;
      delete from partidos where id = rec.id;
    end if;
  end loop;

  if v_t.tercer_puesto and n >= 4 then
    insert into partidos (torneo_id, ronda, posicion, es_tercer_puesto, fecha_limite)
    values (p_torneo, rondas, 1, true, p_primer_plazo + (rondas - 1) * p_dias) returning id into v_tp;
    update partidos set siguiente_perdedor_id = v_tp,
           siguiente_perdedor_lado = case when posicion = 1 then 'a' else 'b' end
     where torneo_id = p_torneo and ronda = rondas - 1 and not es_tercer_puesto;
  end if;

  select count(*) into v_total from partidos where torneo_id = p_torneo;
  return v_total;
end $function$;

-- 6. Generar calendario de liga (en dobles, round-robin entre parejas)
create or replace function public.generar_calendario(p_torneo uuid, p_primer_plazo date default null::date, p_dias_por_ronda integer default 7)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare
  ids uuid[]; n int; r int; i int; a uuid; b uuid; total int := 0; v_tipo text; v_mod text;
begin
  if not soy_organizador(p_torneo) then
    raise exception 'Solo el organizador puede generar el calendario';
  end if;
  if exists (select 1 from partidos where torneo_id = p_torneo) then
    raise exception 'Este torneo ya tiene el calendario generado';
  end if;
  select tipo, modalidad into v_tipo, v_mod from torneos where id = p_torneo;
  if v_tipo = 'eliminatoria' then
    return generar_cuadro(p_torneo, p_primer_plazo, p_dias_por_ronda);
  end if;

  if v_mod = 'dobles' then
    perform formar_parejas(p_torneo);
    select array_agg(jugador_id order by jugador_id) into ids
      from pareja_miembros where torneo_id = p_torneo and titular;
  else
    select array_agg(jugador_id order by jugador_id) into ids from participantes where torneo_id = p_torneo;
  end if;
  n := coalesce(array_length(ids, 1), 0);
  if n < 2 then raise exception 'Hacen falta al menos 2 jugadores'; end if;
  if n % 2 = 1 then ids := array_append(ids, null::uuid); n := n + 1; end if;

  for r in 0 .. n - 2 loop
    for i in 0 .. n / 2 - 1 loop
      a := ids[i + 1]; b := ids[n - i];
      if a is not null and b is not null then
        insert into partidos (torneo_id, jugador_a_id, jugador_b_id, fecha_limite)
        values (p_torneo, a, b, p_primer_plazo + r * p_dias_por_ronda);
        total := total + 1;
      end if;
    end loop;
    ids := ids[1:1] || ids[n:n] || ids[2:n - 1];
  end loop;
  return total;
end $function$;

-- 7. Quién puede apuntar un resultado: cualquier miembro de la pareja que juega
create or replace function public.puedo_editar_partido(pid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.partidos p
     where p.id = pid
       and (
         public.soy_organizador(p.torneo_id)
         or p.jugador_a_id = public.titular_de(p.torneo_id, public.mi_jugador_id())
         or p.jugador_b_id = public.titular_de(p.torneo_id, public.mi_jugador_id())
       )
  );
$$;

-- 8. Partidos de un jugador: en dobles, cualquiera de la pareja ve sus partidos
create or replace function public.partidos_de(p_jugador uuid)
returns table(partido_id uuid, torneo_id uuid, torneo_nombre text, jugado_en timestamptz, rival_id uuid, gane boolean, juegos_f integer, juegos_c integer, sets_f integer, sets_c integer, marcador text)
language sql stable security definer set search_path = 'public' as $$
  with base as (
    select p.*, titular_de(p.torneo_id, p_jugador) as yo
      from partidos p
     where p.estado = 'jugado'
       and (p.jugador_a_id = titular_de(p.torneo_id, p_jugador) or p.jugador_b_id = titular_de(p.torneo_id, p_jugador))
  )
  select b.id, b.torneo_id, t.nombre, b.jugado_en,
    case when b.jugador_a_id = b.yo then b.jugador_b_id else b.jugador_a_id end,
    (b.ganador_id = b.yo),
    coalesce(sum(case when b.jugador_a_id = b.yo then s.juegos_a else s.juegos_b end), 0)::int,
    coalesce(sum(case when b.jugador_a_id = b.yo then s.juegos_b else s.juegos_a end), 0)::int,
    (count(*) filter (where s.partido_id is not null and case when b.jugador_a_id = b.yo then s.juegos_a > s.juegos_b else s.juegos_b > s.juegos_a end))::int,
    (count(*) filter (where s.partido_id is not null and case when b.jugador_a_id = b.yo then s.juegos_b > s.juegos_a else s.juegos_a > s.juegos_b end))::int,
    coalesce(string_agg(case when b.jugador_a_id = b.yo then s.juegos_a || '-' || s.juegos_b else s.juegos_b || '-' || s.juegos_a end, ' ' order by s.numero_set), '')
  from base b
  join torneos t on t.id = b.torneo_id
  left join sets_partido s on s.partido_id = b.id
  group by b.id, b.torneo_id, t.nombre, b.jugado_en, b.jugador_a_id, b.jugador_b_id, b.ganador_id, b.yo;
$$;

-- 9. Clasificación: una fila por jugador (individual) o por pareja (dobles, con el titular)
create or replace view public.clasificacion as
 WITH lados AS (
   SELECT p.torneo_id, p.id AS partido_id, p.jugador_a_id AS jugador_id, p.ganador_id,
          COALESCE(sum(s.juegos_a), 0::bigint) AS juegos_f,
          COALESCE(sum(s.juegos_b), 0::bigint) AS juegos_c,
          count(*) FILTER (WHERE s.juegos_a > s.juegos_b) AS sets_f,
          count(*) FILTER (WHERE s.juegos_b > s.juegos_a) AS sets_c
     FROM partidos p LEFT JOIN sets_partido s ON s.partido_id = p.id
    WHERE p.estado = 'jugado'
    GROUP BY p.id
   UNION ALL
   SELECT p.torneo_id, p.id, p.jugador_b_id, p.ganador_id,
          COALESCE(sum(s.juegos_b), 0::bigint), COALESCE(sum(s.juegos_a), 0::bigint),
          count(*) FILTER (WHERE s.juegos_b > s.juegos_a), count(*) FILTER (WHERE s.juegos_a > s.juegos_b)
     FROM partidos p LEFT JOIN sets_partido s ON s.partido_id = p.id
    WHERE p.estado = 'jugado'
    GROUP BY p.id
 ), agg AS (
   SELECT lados.torneo_id, lados.jugador_id,
          count(*) AS jugados,
          count(*) FILTER (WHERE lados.ganador_id = lados.jugador_id) AS ganados,
          sum(lados.sets_f) AS sets_f, sum(lados.sets_c) AS sets_c,
          sum(lados.juegos_f) AS juegos_f, sum(lados.juegos_c) AS juegos_c
     FROM lados
    GROUP BY lados.torneo_id, lados.jugador_id
 ), tabla AS (
   SELECT pa.torneo_id, pa.jugador_id, j.nombre,
          COALESCE(a.jugados, 0::bigint)::integer AS jugados,
          COALESCE(a.ganados, 0::bigint)::integer AS ganados,
          (COALESCE(a.jugados, 0::bigint) - COALESCE(a.ganados, 0::bigint))::integer AS perdidos,
          (COALESCE(a.ganados, 0::bigint) * 2)::integer AS puntos,
          (COALESCE(a.sets_f, 0::numeric) - COALESCE(a.sets_c, 0::numeric))::integer AS dif_sets,
          (COALESCE(a.juegos_f, 0::numeric) - COALESCE(a.juegos_c, 0::numeric))::integer AS dif_juegos
     FROM participantes pa
     JOIN jugadores j ON j.id = pa.jugador_id
     LEFT JOIN agg a ON a.torneo_id = pa.torneo_id AND a.jugador_id = pa.jugador_id
    WHERE pa.jugador_id = titular_de(pa.torneo_id, pa.jugador_id)
 ), fase AS (
   SELECT pa.torneo_id, pa.jugador_id,
     ( SELECT max(p.ronda) FROM partidos p
        WHERE p.torneo_id = pa.torneo_id AND NOT p.es_tercer_puesto
          AND (p.jugador_a_id = pa.jugador_id OR p.jugador_b_id = pa.jugador_id)) AS llegada,
     (EXISTS ( SELECT 1 FROM partidos p
        WHERE p.torneo_id = pa.torneo_id AND p.siguiente_id IS NULL AND NOT p.es_tercer_puesto
          AND p.estado = 'jugado'::text AND p.ganador_id = pa.jugador_id)) AS campeon,
     ( SELECT max(p.ronda) FROM partidos p
        WHERE p.torneo_id = pa.torneo_id AND NOT p.es_tercer_puesto) AS total,
     ( SELECT p.ganador_id FROM partidos p
        WHERE p.torneo_id = pa.torneo_id AND p.es_tercer_puesto AND p.estado = 'jugado'::text) AS ganador_tp,
     ( SELECT CASE WHEN p.ganador_id = p.jugador_a_id THEN p.jugador_b_id ELSE p.jugador_a_id END
         FROM partidos p
        WHERE p.torneo_id = pa.torneo_id AND p.es_tercer_puesto AND p.estado = 'jugado'::text) AS perdedor_tp
    FROM participantes pa
    JOIN torneos t_1 ON t_1.id = pa.torneo_id
   WHERE t_1.tipo = 'eliminatoria'::text
     AND pa.jugador_id = titular_de(pa.torneo_id, pa.jugador_id)
 ), fase_num AS (
   SELECT fase.torneo_id, fase.jugador_id,
     CASE WHEN fase.campeon THEN (fase.total + 1)::numeric
          WHEN fase.jugador_id = fase.ganador_tp THEN fase.total::numeric - 0.5
          WHEN fase.jugador_id = fase.perdedor_tp THEN fase.total::numeric - 0.75
          ELSE COALESCE(fase.llegada, 0)::numeric
     END AS v
    FROM fase
 )
 SELECT t.torneo_id, t.jugador_id, t.nombre, t.jugados, t.ganados, t.perdidos, t.puntos,
        t.dif_sets, t.dif_juegos,
        rank() OVER (PARTITION BY t.torneo_id ORDER BY f.v DESC NULLS LAST,
                     (CASE WHEN f.v IS NULL THEN t.puntos END) DESC,
                     (CASE WHEN f.v IS NULL THEN t.dif_sets END) DESC,
                     (CASE WHEN f.v IS NULL THEN t.dif_juegos END) DESC)::integer AS posicion,
        (SELECT pa2.nombre FROM pareja_miembros m
           JOIN parejas pa2 ON pa2.id = m.pareja_id
          WHERE m.torneo_id = t.torneo_id AND m.jugador_id = t.jugador_id) AS nombre_pareja
   FROM tabla t
   LEFT JOIN fase_num f ON f.torneo_id = t.torneo_id AND f.jugador_id = t.jugador_id;
alter view public.clasificacion set (security_invoker = true);

-- 10. Avisos: en dobles llegan a los cuatro jugadores, y el rival se nombra por pareja
create or replace function public.avisos_pendientes(p_hoy date)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare r jsonb;
begin
  insert into preferencias_avisos (jugador_id) select distinct jugador_id from participantes on conflict do nothing;
  insert into preferencias_avisos (jugador_id) select j.id from jugadores j where j.user_id is not null on conflict do nothing;

  with cand as (
    select p.id as partido_id, p.torneo_id, p.fecha_limite, t.nombre as tn, t.organizacion,
           x.jugador_id, nombre_lado(p.torneo_id, x.rival_t) as rival
      from partidos p
      join torneos t on t.id = p.torneo_id and t.cancelado_en is null
      cross join lateral (
        select mm.jugador_id, p.jugador_b_id as rival_t
          from miembros_de(p.torneo_id, p.jugador_a_id) as mm(jugador_id)
        union all
        select mm.jugador_id, p.jugador_a_id
          from miembros_de(p.torneo_id, p.jugador_b_id) as mm(jugador_id)
      ) x
     where p.estado = 'pendiente' and p.jugador_a_id is not null and p.jugador_b_id is not null
       and p.fecha_limite is not null and p.fecha_limite between p_hoy - 3 and p_hoy + 2
  ), dest as (
    select c.*, j.nombre as nombre, j.correo, pr.baja_token,
           case when c.fecha_limite >= p_hoy then 'plazo' else 'vencido' end as tipo
      from cand c
      join jugadores j on j.id = c.jugador_id
      join preferencias_avisos pr on pr.jugador_id = j.id and pr.plazos
     where j.correo not like '%@rondia.invalid' and not j.correo_rebotado
  ), plazos as (
    select jsonb_build_object('tipo', d.tipo, 'clave', d.partido_id::text, 'jugador_id', d.jugador_id,
             'nombre', d.nombre, 'correo', d.correo, 'token', d.baja_token, 'torneo_id', d.torneo_id,
             'torneo', d.tn, 'organizacion', d.organizacion, 'rival', d.rival,
             'fecha_limite', d.fecha_limite, 'dias', d.fecha_limite - p_hoy) as o
      from dest d
     where not exists (select 1 from avisos_enviados a
                        where a.tipo = d.tipo and a.clave = d.partido_id::text and a.jugador_id = d.jugador_id)
  ), resumenes as (
    select jsonb_build_object('tipo', 'resumen', 'clave', t.id::text || ':' || p_hoy::text, 'jugador_id', j.id,
             'nombre', j.nombre, 'correo', j.correo, 'token', pr.baja_token, 'torneo_id', t.id,
             'torneo', t.nombre, 'organizacion', t.organizacion,
             'total', s.total, 'jugados', s.jugados, 'semana', s.semana, 'retrasados', s.retrasados) as o
      from torneos t
      join jugadores j on j.user_id = t.creado_por
      join preferencias_avisos pr on pr.jugador_id = j.id and pr.resumen
      cross join lateral (
        select count(*) as total,
               count(*) filter (where p.estado = 'jugado') as jugados,
               count(*) filter (where p.estado = 'jugado' and p.jugado_en >= p_hoy - 7) as semana,
               coalesce(jsonb_agg(jsonb_build_object('a', nombre_lado(p.torneo_id, p.jugador_a_id),
                                                     'b', nombre_lado(p.torneo_id, p.jugador_b_id),
                                                     'fecha', p.fecha_limite) order by p.fecha_limite)
                 filter (where p.estado = 'pendiente' and p.jugador_a_id is not null and p.jugador_b_id is not null and p.fecha_limite < p_hoy),
                 '[]'::jsonb) as retrasados
          from partidos p
         where p.torneo_id = t.id
      ) s
     where extract(isodow from p_hoy) = 1 and t.cancelado_en is null and s.total > 0 and s.jugados < s.total
       and j.correo not like '%@rondia.invalid' and not j.correo_rebotado
       and not exists (select 1 from avisos_enviados a
                        where a.tipo = 'resumen' and a.clave = t.id::text || ':' || p_hoy::text and a.jugador_id = j.id)
  )
  select coalesce(jsonb_agg(z.o), '[]'::jsonb) into r from (select o from plazos union all select o from resumenes) z;
  return r;
end $function$;

-- 11. Salir del torneo: en dobles, una vez sorteadas las parejas no se puede salir
create or replace function public.salir_del_torneo(p_torneo uuid)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_yo uuid; v_cancelado timestamptz; v_jugados int; v_tipo text;
begin
  v_yo := mi_jugador_id();
  if v_yo is null then raise exception 'No estás identificado'; end if;
  if not exists (select 1 from participantes where torneo_id = p_torneo and jugador_id = v_yo) then
    raise exception 'No participas en este torneo';
  end if;
  select cancelado_en, tipo into v_cancelado, v_tipo from torneos where id = p_torneo;
  if v_cancelado is not null then raise exception 'Este torneo está cancelado'; end if;
  if v_tipo = 'eliminatoria' and exists (select 1 from partidos where torneo_id = p_torneo) then
    raise exception 'En una eliminatoria el cuadro ya está hecho: habla con el organizador';
  end if;
  if exists (select 1 from pareja_miembros where torneo_id = p_torneo) then
    raise exception 'Las parejas ya están sorteadas: habla con el organizador';
  end if;
  select count(*) into v_jugados from partidos
   where torneo_id = p_torneo and estado = 'jugado' and (jugador_a_id = v_yo or jugador_b_id = v_yo);
  if v_jugados > 0 then
    raise exception 'Ya has jugado un partido, así que no puedes salir del torneo';
  end if;
  delete from partidos where torneo_id = p_torneo and (jugador_a_id = v_yo or jugador_b_id = v_yo);
  delete from participantes where torneo_id = p_torneo and jugador_id = v_yo;
end $function$;

-- 12. Permisos de las funciones nuevas
revoke all on function public.formar_parejas(uuid) from public, anon, authenticated;
revoke all on function public.titular_de(uuid, uuid) from public, anon;
revoke all on function public.miembros_de(uuid, uuid) from public, anon;
revoke all on function public.nombre_lado(uuid, uuid) from public, anon;
grant execute on function public.titular_de(uuid, uuid) to authenticated;
grant execute on function public.miembros_de(uuid, uuid) to authenticated;
grant execute on function public.nombre_lado(uuid, uuid) to authenticated;
-- generar_cuadro lo llaman las funciones del organizador, no el navegador
revoke all on function public.generar_cuadro(uuid, date, integer) from public, anon, authenticated;

-- 13. Borrar cuenta: no se puede si tienes partidos de dobles pendientes (aplicado aparte como "dobles_borrar_cuenta")
-- Ver la definición completa de borrar_mi_cuenta en Supabase; el único cambio es el bloque:
--   if v_j is not null and exists (select 1 from partidos p join pareja_miembros m on m.torneo_id = p.torneo_id
--      and m.jugador_id = v_j where p.estado = 'pendiente' and (p.jugador_a_id = titular_de(p.torneo_id, v_j)
--      or p.jugador_b_id = titular_de(p.torneo_id, v_j))) then raise exception '...'; end if;
