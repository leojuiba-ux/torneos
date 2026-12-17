-- Doble liga: dos grupos (cada uno una liga, todos contra todos) y los mejores de cada grupo
-- juegan después otra liga entre ellos. Ejecutar en Supabase > SQL Editor.

-- 1) Nuevo tipo de torneo
alter table public.torneos drop constraint if exists torneos_tipo_check;
alter table public.torneos add constraint torneos_tipo_check
  check (tipo = any (array['liga'::text, 'eliminatoria'::text, 'grupos'::text, 'doble_liga'::text]));

-- 2) Clasificación de la liga final (partidos sin grupo y sin ronda; 2 puntos por victoria)
create or replace view public.clasificacion_final with (security_invoker = true) as
with lados as (
  select p.torneo_id, p.id as partido_id, p.jugador_a_id as jugador_id, p.ganador_id, p.estado,
         count(*) filter (where s.juegos_a > s.juegos_b) as sets_f,
         count(*) filter (where s.juegos_b > s.juegos_a) as sets_c,
         coalesce(sum(s.juegos_a), 0) as juegos_f, coalesce(sum(s.juegos_b), 0) as juegos_c
    from partidos p left join sets_partido s on s.partido_id = p.id
   where p.grupo is null and p.ronda is null
   group by p.id
  union all
  select p.torneo_id, p.id, p.jugador_b_id, p.ganador_id, p.estado,
         count(*) filter (where s.juegos_b > s.juegos_a),
         count(*) filter (where s.juegos_a > s.juegos_b),
         coalesce(sum(s.juegos_b), 0), coalesce(sum(s.juegos_a), 0)
    from partidos p left join sets_partido s on s.partido_id = p.id
   where p.grupo is null and p.ronda is null
   group by p.id
), agg as (
  select torneo_id, jugador_id,
         (count(*) filter (where estado = 'jugado'))::int as jugados,
         (count(*) filter (where estado = 'jugado' and ganador_id = jugador_id))::int as ganados,
         (coalesce(sum(sets_f) filter (where estado = 'jugado'), 0) - coalesce(sum(sets_c) filter (where estado = 'jugado'), 0))::int as dif_sets,
         (coalesce(sum(juegos_f) filter (where estado = 'jugado'), 0) - coalesce(sum(juegos_c) filter (where estado = 'jugado'), 0))::int as dif_juegos
    from lados group by torneo_id, jugador_id
)
select a.torneo_id, a.jugador_id, j.nombre, a.jugados, a.ganados, (a.jugados - a.ganados) as perdidos,
       (a.ganados * 2) as puntos, a.dif_sets, a.dif_juegos,
       (rank() over (partition by a.torneo_id order by (a.ganados * 2) desc, a.dif_sets desc, a.dif_juegos desc))::int as posicion,
       (select pa2.nombre from pareja_miembros m join parejas pa2 on pa2.id = m.pareja_id
         where m.torneo_id = a.torneo_id and m.jugador_id = a.jugador_id) as nombre_pareja
  from agg a join jugadores j on j.id = a.jugador_id;

grant select on public.clasificacion_final to authenticated, anon;

-- 3) generar_calendario: la doble liga empieza con 2 grupos
create or replace function public.generar_calendario(p_torneo uuid, p_primer_plazo date default null, p_dias_por_ronda integer default 7, p_grupos integer default null, p_clasifican integer default null)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare ids uuid[]; n int; r int; i int; a uuid; b uuid; total int := 0; v_tipo text; v_mod text;
begin
  if not soy_organizador(p_torneo) then raise exception 'Solo el organizador puede generar el calendario'; end if;
  if exists (select 1 from partidos where torneo_id = p_torneo) then raise exception 'Este torneo ya tiene el calendario generado'; end if;
  select tipo, modalidad into v_tipo, v_mod from torneos where id = p_torneo;
  if v_tipo = 'eliminatoria' then return generar_cuadro(p_torneo, p_primer_plazo, p_dias_por_ronda); end if;
  if v_tipo = 'grupos' then return generar_grupos(p_torneo, p_primer_plazo, p_dias_por_ronda, p_grupos, p_clasifican); end if;
  if v_tipo = 'doble_liga' then return generar_grupos(p_torneo, p_primer_plazo, p_dias_por_ronda, 2, p_clasifican); end if;
  if v_mod = 'dobles' then
    perform formar_parejas(p_torneo);
    select array_agg(jugador_id order by jugador_id) into ids from pareja_miembros where torneo_id = p_torneo and titular;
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
        insert into partidos (torneo_id, jugador_a_id, jugador_b_id, fecha_limite) values (p_torneo, a, b, p_primer_plazo + r * p_dias_por_ronda);
        total := total + 1;
      end if;
    end loop;
    ids := ids[1:1] || ids[n:n] || ids[2:n - 1];
  end loop;
  return total;
end $function$;

-- 4) generar_fase_final: en doble liga, los clasificados juegan una liga (todos contra todos)
create or replace function public.generar_fase_final(p_torneo uuid, p_primer_plazo date default null, p_dias integer default 7)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare
  v_t torneos%rowtype; q int; ids uuid[]; grp int[]; rkc int[]; n int; s int := 2; seeds int[]; m int; sa int; sb int; j int; p int; o int;
  pasada int; hecho boolean; tmp uuid; tmpg int; r int; i int; a uuid; b uuid; total int := 0;
begin
  select * into v_t from torneos where id = p_torneo;
  if not found or not soy_organizador(p_torneo) then raise exception 'Solo el organizador puede generar la fase final'; end if;
  if v_t.tipo not in ('grupos', 'doble_liga') then raise exception 'Este torneo no tiene fase de grupos'; end if;
  if not exists (select 1 from partidos where torneo_id = p_torneo and grupo is not null) then raise exception 'Primero hay que generar los grupos'; end if;
  if exists (select 1 from partidos where torneo_id = p_torneo and grupo is null) then raise exception 'La fase final ya está generada'; end if;
  if exists (select 1 from partidos where torneo_id = p_torneo and grupo is not null and estado <> 'jugado') then
    raise exception 'Todavía hay partidos de grupos sin jugar';
  end if;
  q := coalesce(v_t.clasifican_por_grupo, 2);
  select array_agg(x.jugador_id order by x.rk, x.puntos desc, x.dif_sets desc, x.dif_juegos desc, x.niv desc, x.al),
         array_agg(x.grupo order by x.rk, x.puntos desc, x.dif_sets desc, x.dif_juegos desc, x.niv desc, x.al),
         array_agg(x.rk::int order by x.rk, x.puntos desc, x.dif_sets desc, x.dif_juegos desc, x.niv desc, x.al)
    into ids, grp, rkc
  from (
    select c.jugador_id, c.grupo, c.puntos, c.dif_sets, c.dif_juegos, coalesce(v.puntos, 1000) as niv, random() as al,
           row_number() over (partition by c.grupo order by c.puntos desc, c.dif_sets desc, c.dif_juegos desc, coalesce(v.puntos, 1000) desc, random()) as rk
      from clasificacion_grupos c left join valoracion_jugador v on v.jugador_id = c.jugador_id
     where c.torneo_id = p_torneo
  ) x where x.rk <= q;
  n := coalesce(array_length(ids, 1), 0);
  if n < 2 then raise exception 'Hacen falta al menos 2 clasificados'; end if;

  if v_t.tipo = 'doble_liga' then
    if n % 2 = 1 then ids := array_append(ids, null::uuid); n := n + 1; end if;
    for r in 0 .. n - 2 loop
      for i in 0 .. n / 2 - 1 loop
        a := ids[i + 1]; b := ids[n - i];
        if a is not null and b is not null then
          insert into partidos (torneo_id, jugador_a_id, jugador_b_id, fecha_limite)
          values (p_torneo, a, b, p_primer_plazo + r * p_dias);
          total := total + 1;
        end if;
      end loop;
      ids := ids[1:1] || ids[n:n] || ids[2:n - 1];
    end loop;
    return total;
  end if;

  while s < n loop s := s * 2; end loop;
  seeds := semillas_cuadro(s);
  for pasada in 1 .. 30 loop
    hecho := true;
    for m in 1 .. s / 2 loop
      sa := seeds[2 * m - 1]; sb := seeds[2 * m];
      if sa <= n and sb <= n and grp[sa] = grp[sb] then
        hecho := false;
        for j in 1 .. n loop
          if j <> sb and j <> sa and rkc[j] = rkc[sb] and grp[j] <> grp[sa] then
            p := array_position(seeds, j);
            o := case when p % 2 = 1 then seeds[p + 1] else seeds[p - 1] end;
            if o > n or grp[o] <> grp[sb] then
              tmp := ids[sb]; ids[sb] := ids[j]; ids[j] := tmp;
              tmpg := grp[sb]; grp[sb] := grp[j]; grp[j] := tmpg;
              exit;
            end if;
          end if;
        end loop;
      end if;
    end loop;
    exit when hecho;
  end loop;
  return construir_cuadro(p_torneo, ids, p_primer_plazo, p_dias);
end $function$;
