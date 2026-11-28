-- Sustituye la comprobación del máximo de juegos en guardar_resultado().
-- Con sets a N juegos: gana quien llega a N con 2 de ventaja (N-0 ... N-(N-2)),
-- o N+1 contra N-1 (7-5) o N+1 contra N (7-6, desempate).
create or replace function guardar_resultado(p_partido uuid, p_sets jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_p partidos%rowtype; v_t torneos%rowtype;
  s jsonb; n int := 0; ga int; gb int; g int; p int; sets_a int := 0; sets_b int := 0; necesarios int;
begin
  select * into v_p from partidos where id = p_partido;
  if not found then raise exception 'Partido no encontrado'; end if;
  if not puedo_editar_partido(p_partido) then
    raise exception 'No puedes apuntar el resultado de este partido';
  end if;
  select * into v_t from torneos where id = v_p.torneo_id;

  if jsonb_typeof(p_sets) <> 'array' or jsonb_array_length(p_sets) = 0 then
    raise exception 'Faltan los sets';
  end if;
  if jsonb_array_length(p_sets) > v_t.sets_por_partido then
    raise exception 'Este torneo se juega como máximo a % sets', v_t.sets_por_partido;
  end if;
  necesarios := v_t.sets_por_partido / 2 + 1;

  delete from sets_partido where partido_id = p_partido;

  for s in select * from jsonb_array_elements(p_sets) loop
    n := n + 1;
    ga := (s ->> 'a')::int; gb := (s ->> 'b')::int;
    if ga is null or gb is null or ga < 0 or gb < 0 then
      raise exception 'El set % tiene juegos no válidos', n;
    end if;
    if ga = gb then raise exception 'El set % no puede acabar en empate', n; end if;
    g := greatest(ga, gb); p := least(ga, gb);
    if not ( (g = v_t.juegos_por_set and p <= greatest(v_t.juegos_por_set - 2, 0))
          or (g = v_t.juegos_por_set + 1 and p in (v_t.juegos_por_set - 1, v_t.juegos_por_set)) ) then
      raise exception 'Set %: resultado imposible con sets a % juegos', n, v_t.juegos_por_set;
    end if;
    if sets_a >= necesarios or sets_b >= necesarios then
      raise exception 'El partido ya estaba decidido antes del set %', n;
    end if;

    insert into sets_partido (partido_id, numero_set, juegos_a, juegos_b) values (p_partido, n, ga, gb);
    if ga > gb then sets_a := sets_a + 1; else sets_b := sets_b + 1; end if;
  end loop;

  if sets_a < necesarios and sets_b < necesarios then
    raise exception 'Resultado incompleto: hay que ganar % sets', necesarios;
  end if;

  update partidos
     set estado = 'jugado',
         ganador_id = case when sets_a > sets_b then jugador_a_id else jugador_b_id end
   where id = p_partido;
end;
$$;
revoke all on function guardar_resultado(uuid, jsonb) from public, anon;
grant execute on function guardar_resultado(uuid, jsonb) to authenticated;
