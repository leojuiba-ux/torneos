-- Varios deportes de raqueta/pala. Las reglas del marcador son las mismas que en lib/deportes.ts.
alter table torneos add constraint torneos_deporte_check check (deporte in
  ('tenis','padel','tenis_playa','tenis_mesa','pickleball','squash','frontenis','badminton'));
alter table torneos alter column deporte set not null;
alter table torneos drop constraint torneos_sets_por_partido_check;
alter table torneos add constraint torneos_sets_por_partido_check check (sets_por_partido in (1,3,5,7));
alter table torneos add constraint torneos_meta_maxima_check check (juegos_por_set <= 30);

create or replace function public.set_valido(p_deporte text, p_meta int, a int, b int)
returns boolean language sql immutable set search_path to 'public' as $$
  select case
    when a is null or b is null or a < 0 or b < 0 or a = b then false
    when p_deporte in ('tenis','padel','tenis_playa') then
         (greatest(a,b) = p_meta and least(a,b) <= greatest(p_meta - 2, 0))
      or (greatest(a,b) = p_meta + 1 and least(a,b) in (p_meta - 1, p_meta))
    when p_deporte = 'frontenis' then greatest(a,b) = p_meta
    when p_deporte = 'badminton' and p_meta in (15, 21) and greatest(a,b) >= (case p_meta when 21 then 30 else 21 end) then
         greatest(a,b) = (case p_meta when 21 then 30 else 21 end) and greatest(a,b) - least(a,b) in (1, 2)
    else (greatest(a,b) = p_meta and least(a,b) <= p_meta - 2)
      or (greatest(a,b) > p_meta and greatest(a,b) - least(a,b) = 2)
  end
$$;
revoke all on function public.set_valido(text,int,int,int) from public, anon, authenticated;

-- Se parte de las funciones actuales y se cambia solo lo necesario (si algo no encaja, no se aplica nada).
do $mig$
declare d text; n text;
begin
  -- 1. guardar_resultado: cada deporte valida su marcador.
  d := pg_get_functiondef('public.guardar_resultado(uuid,jsonb)'::regprocedure);
  n := regexp_replace(d, 'g := greatest\(ga, gb\); p := least\(ga, gb\);.*?end if;\s*(?=if sets_a >= necesarios)',
    E'if not set_valido(v_t.deporte, v_t.juegos_por_set, ga, gb) then\n      raise exception ''Set %: resultado imposible'', n;\n    end if;\n    ');
  if n = d then raise exception 'guardar_resultado no ha cambiado'; end if;
  execute n;

  -- 2. partidos_de: los puntos de ping-pong, bádminton… no se suman a los «juegos» del perfil.
  d := pg_get_functiondef('public.partidos_de(uuid)'::regprocedure);
  n := replace(d, 'coalesce(sum(case when b.jugador_a_id = b.yo then s.juegos_a else s.juegos_b end), 0)::int',
                  'coalesce(sum(case when b.jugador_a_id = b.yo then s.juegos_a else s.juegos_b end) filter (where t.deporte in (''tenis'',''padel'',''tenis_playa'')), 0)::int');
  n := replace(n, 'coalesce(sum(case when b.jugador_a_id = b.yo then s.juegos_b else s.juegos_a end), 0)::int',
                  'coalesce(sum(case when b.jugador_a_id = b.yo then s.juegos_b else s.juegos_a end) filter (where t.deporte in (''tenis'',''padel'',''tenis_playa'')), 0)::int');
  n := replace(n, 'b.jugador_b_id, b.ganador_id, b.yo;', 'b.jugador_b_id, b.ganador_id, b.yo, t.deporte;');
  if n = d then raise exception 'partidos_de no ha cambiado'; end if;
  execute n;

  -- 3. torneos_publicos: devuelve también el deporte.
  d := pg_get_functiondef('public.torneos_publicos(uuid)'::regprocedure);
  n := replace(d, 'soy_organizador boolean)', 'soy_organizador boolean, deporte text)');
  n := replace(n, E't.creado_por = auth.uid()\n', E't.creado_por = auth.uid(),\n    t.deporte\n');
  if n = d or n not like '%t.deporte%' then raise exception 'torneos_publicos no ha cambiado'; end if;
  drop function public.torneos_publicos(uuid);
  execute n;
  revoke all on function public.torneos_publicos(uuid) from public, anon;
  grant execute on function public.torneos_publicos(uuid) to authenticated;
end $mig$;
