-- ============ CUENTAS Y PRIVACIDAD · parte 1 (solo añade, no rompe nada existente) ============

-- 1. Campos nuevos
alter table public.jugadores
  add column if not exists alias text,
  add column if not exists politica_aceptada_en timestamptz,
  add column if not exists politica_version text;
alter table public.jugadores drop constraint if exists alias_formato;
alter table public.jugadores add constraint alias_formato check (alias is null or alias ~ '^[a-z0-9_]{3,20}$');
alter table public.jugadores drop constraint if exists nombre_longitud;
alter table public.jugadores add constraint nombre_longitud check (char_length(btrim(nombre)) between 1 and 60);
create unique index if not exists jugadores_alias_key on public.jugadores (alias) where alias is not null;

alter table public.partidos add column if not exists jugado_en timestamptz;
update public.partidos set jugado_en = coalesce(fecha_limite::timestamptz, now()) where estado = 'jugado' and jugado_en is null;
create index if not exists partidos_jugador_a_idx on public.partidos (jugador_a_id);
create index if not exists partidos_jugador_b_idx on public.partidos (jugador_b_id);

-- 2. Privacidad: un nivel por bloque. 'yo' = solo yo, 'companeros' = quien comparte un torneo conmigo, 'publico' = cualquiera.
create table if not exists public.privacidad_jugador (
  jugador_id uuid primary key references public.jugadores(id) on delete cascade,
  perfil text not null default 'yo' check (perfil in ('yo','companeros','publico')),
  resumen text not null default 'yo' check (resumen in ('yo','companeros','publico')),
  torneos text not null default 'yo' check (torneos in ('yo','companeros','publico')),
  historial text not null default 'yo' check (historial in ('yo','companeros','publico')),
  cara_a_cara text not null default 'yo' check (cara_a_cara in ('yo','companeros','publico'))
);
alter table public.privacidad_jugador enable row level security;
drop policy if exists "ver mi privacidad" on public.privacidad_jugador;
create policy "ver mi privacidad" on public.privacidad_jugador for select
  using (jugador_id = public.mi_jugador_id());
drop policy if exists "editar mi privacidad" on public.privacidad_jugador;
create policy "editar mi privacidad" on public.privacidad_jugador for update
  using (jugador_id = public.mi_jugador_id()) with check (jugador_id = public.mi_jugador_id());
revoke all on public.privacidad_jugador from anon, authenticated;
grant select on public.privacidad_jugador to authenticated;
grant update (perfil, resumen, torneos, historial, cara_a_cara) on public.privacidad_jugador to authenticated;

insert into public.privacidad_jugador (jugador_id) select id from public.jugadores on conflict do nothing;

create or replace function public.crear_privacidad() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into privacidad_jugador (jugador_id) values (new.id) on conflict do nothing;
  return new;
end; $$;
revoke all on function public.crear_privacidad() from public, anon, authenticated;
drop trigger if exists crear_privacidad_al_crear on public.jugadores;
create trigger crear_privacidad_al_crear after insert on public.jugadores
  for each row execute function public.crear_privacidad();

-- 3. Toda cuenta tiene ficha de jugador (antes solo la tenían los invitados)
create or replace function public.enlazar_jugador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update jugadores set user_id = new.id where correo = lower(new.email) and user_id is null;
  if not exists (select 1 from jugadores where user_id = new.id) then
    insert into jugadores (nombre, correo, user_id)
    values (left(split_part(new.email, '@', 1), 60), lower(new.email), new.id)
    on conflict (correo) do nothing;
  end if;
  return new;
end; $$;
-- Cuentas que ya existen sin ficha
insert into public.jugadores (nombre, correo, user_id)
select left(split_part(u.email, '@', 1), 60), lower(u.email), u.id
from auth.users u
where u.email is not null and not exists (select 1 from public.jugadores j where j.user_id = u.id)
on conflict (correo) do nothing;

-- 4. Si alguien cambia de correo, la ficha lo sigue
create or replace function public.sincronizar_correo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update jugadores set correo = lower(new.email) where user_id = new.id;
  return new;
end; $$;
revoke all on function public.sincronizar_correo() from public, anon, authenticated;
drop trigger if exists sincronizar_correo_al_cambiar on auth.users;
create trigger sincronizar_correo_al_cambiar after update of email on auth.users
  for each row when (old.email is distinct from new.email and new.email is not null)
  execute function public.sincronizar_correo();

-- 5. Utilidades de permisos (internas)
create or replace function public.comparto_torneo_con(p_otro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select true from public.participantes a
    join public.participantes b on a.torneo_id = b.torneo_id
    where a.jugador_id = public.mi_jugador_id() and b.jugador_id = p_otro limit 1), false);
$$;
create or replace function public.nivel_permite(p_objetivo uuid, p_nivel text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_objetivo = public.mi_jugador_id(), false)
      or p_nivel = 'publico'
      or (p_nivel = 'companeros' and public.comparto_torneo_con(p_objetivo));
$$;
create or replace function public.etiqueta_rival(p_rival uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when p_rival = public.mi_jugador_id() then j.nombre
    when public.comparto_torneo_con(p_rival) then j.nombre
    when pr.perfil = 'publico' and j.alias is not null then '@' || j.alias
    else 'Otro jugador' end
  from public.jugadores j left join public.privacidad_jugador pr on pr.jugador_id = j.id
  where j.id = p_rival;
$$;
revoke all on function public.comparto_torneo_con(uuid), public.nivel_permite(uuid, text), public.etiqueta_rival(uuid) from public, anon, authenticated;

-- 6. Partidos jugados por un jugador, ya calculados desde su punto de vista (interno)
create or replace function public.partidos_de(p_jugador uuid)
returns table (partido_id uuid, torneo_id uuid, torneo_nombre text, jugado_en timestamptz, rival_id uuid,
               gane boolean, juegos_f int, juegos_c int, sets_f int, sets_c int, marcador text)
language sql stable security definer set search_path = public as $$
  select p.id, p.torneo_id, t.nombre, p.jugado_en,
    case when p.jugador_a_id = p_jugador then p.jugador_b_id else p.jugador_a_id end,
    (p.ganador_id = p_jugador),
    coalesce(sum(case when p.jugador_a_id = p_jugador then s.juegos_a else s.juegos_b end), 0)::int,
    coalesce(sum(case when p.jugador_a_id = p_jugador then s.juegos_b else s.juegos_a end), 0)::int,
    (count(*) filter (where s.partido_id is not null and case when p.jugador_a_id = p_jugador then s.juegos_a > s.juegos_b else s.juegos_b > s.juegos_a end))::int,
    (count(*) filter (where s.partido_id is not null and case when p.jugador_a_id = p_jugador then s.juegos_b > s.juegos_a else s.juegos_a > s.juegos_b end))::int,
    coalesce(string_agg(case when p.jugador_a_id = p_jugador then s.juegos_a || '-' || s.juegos_b else s.juegos_b || '-' || s.juegos_a end, ' ' order by s.numero_set), '')
  from partidos p
  join torneos t on t.id = p.torneo_id
  left join sets_partido s on s.partido_id = p.id
  where p.estado = 'jugado' and (p.jugador_a_id = p_jugador or p.jugador_b_id = p_jugador)
  group by p.id, t.nombre;
$$;
revoke all on function public.partidos_de(uuid) from public, anon, authenticated;

-- 7. Ver un perfil respetando la privacidad (el dueño lo ve todo)
create or replace function public.ver_perfil(p_jugador uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  j jugadores%rowtype; pr privacidad_jugador%rowtype; yo boolean;
  r jsonb; ocultos text[] := '{}';
begin
  select * into j from jugadores where id = p_jugador;
  if not found then return jsonb_build_object('disponible', false); end if;
  select * into pr from privacidad_jugador where jugador_id = p_jugador;
  yo := coalesce(j.id = mi_jugador_id(), false);
  if not yo and not nivel_permite(j.id, coalesce(pr.perfil, 'yo')) then
    return jsonb_build_object('disponible', false);
  end if;

  r := jsonb_build_object('disponible', true, 'es_yo', yo, 'nombre', j.nombre, 'alias', j.alias, 'miembro_desde', j.creado_en);

  if yo or nivel_permite(j.id, coalesce(pr.resumen, 'yo')) then
    r := r || jsonb_build_object('resumen', (
      select jsonb_build_object(
        'partidos', count(*),
        'ganados', count(*) filter (where gane),
        'perdidos', count(*) filter (where not gane),
        'porcentaje', case when count(*) = 0 then null else round(100.0 * count(*) filter (where gane) / count(*)) end,
        'sets_ganados', coalesce(sum(sets_f), 0), 'sets_perdidos', coalesce(sum(sets_c), 0),
        'juegos_ganados', coalesce(sum(juegos_f), 0), 'juegos_perdidos', coalesce(sum(juegos_c), 0))
      from partidos_de(j.id)));
  else ocultos := array_append(ocultos, 'resumen'::text); end if;

  if yo or nivel_permite(j.id, coalesce(pr.torneos, 'yo')) then
    r := r || jsonb_build_object('torneos', coalesce((
      select jsonb_agg(jsonb_build_object(
          'nombre', t.nombre, 'organizacion', t.organizacion, 'posicion', c.posicion,
          'ganados', c.ganados, 'jugados', c.jugados,
          'finalizado', f.fin, 'campeon', (c.posicion = 1 and f.fin)) order by t.creado_en desc)
      from participantes pa
      join torneos t on t.id = pa.torneo_id
      join clasificacion c on c.torneo_id = pa.torneo_id and c.jugador_id = pa.jugador_id
      join lateral (select (exists (select 1 from partidos x where x.torneo_id = t.id)
                            and not exists (select 1 from partidos x where x.torneo_id = t.id and x.estado = 'pendiente')) as fin) f on true
      where pa.jugador_id = j.id), '[]'::jsonb));
  else ocultos := array_append(ocultos, 'torneos'::text); end if;

  if yo or nivel_permite(j.id, coalesce(pr.historial, 'yo')) then
    r := r || jsonb_build_object('historial', coalesce((
      select jsonb_agg(jsonb_build_object('torneo', x.torneo_nombre, 'rival', etiqueta_rival(x.rival_id),
               'gane', x.gane, 'marcador', x.marcador, 'fecha', x.jugado_en) order by x.jugado_en desc nulls last)
      from (select * from partidos_de(j.id) order by jugado_en desc nulls last limit 50) x), '[]'::jsonb));
  else ocultos := array_append(ocultos, 'historial'::text); end if;

  if yo or nivel_permite(j.id, coalesce(pr.cara_a_cara, 'yo')) then
    r := r || jsonb_build_object('cara_a_cara', coalesce((
      select jsonb_agg(jsonb_build_object('rival', y.etiqueta, 'ganados', y.g, 'perdidos', y.p) order by y.g + y.p desc)
      from (select etiqueta_rival(x.rival_id) as etiqueta, count(*) filter (where x.gane) as g, count(*) filter (where not x.gane) as p
            from partidos_de(j.id) x group by x.rival_id order by count(*) desc limit 30) y), '[]'::jsonb));
  else ocultos := array_append(ocultos, 'cara_a_cara'::text); end if;

  return r || jsonb_build_object('bloques_ocultos', to_jsonb(ocultos));
end; $$;

create or replace function public.ver_perfil_por_alias(p_alias text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from jugadores where alias = lower(btrim(p_alias));
  if v_id is null then return jsonb_build_object('disponible', false); end if;
  return ver_perfil(v_id);
end; $$;

create or replace function public.ver_mi_perfil() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.mi_jugador_id() is null then jsonb_build_object('disponible', false)
              else public.ver_perfil(public.mi_jugador_id()) end;
$$;

revoke all on function public.ver_perfil(uuid), public.ver_perfil_por_alias(text), public.ver_mi_perfil() from public, anon, authenticated;
grant execute on function public.ver_perfil(uuid), public.ver_mi_perfil() to authenticated;
grant execute on function public.ver_perfil_por_alias(text) to anon, authenticated;

-- 8. Acciones de cuenta
create or replace function public.cambiar_alias(p_alias text) returns void
language plpgsql security definer set search_path = public as $$
declare a text := lower(btrim(coalesce(p_alias, ''))); v_yo uuid := mi_jugador_id();
begin
  if v_yo is null then raise exception 'No estás identificado'; end if;
  if a = '' then update jugadores set alias = null where id = v_yo; return; end if;
  if a !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'El alias debe tener de 3 a 20 caracteres: letras sin tilde, números o guion bajo';
  end if;
  if a in ('admin','rondia','gorondia','soporte','ayuda','api','login','perfil','cuenta','torneo','torneos','privacidad','legal') then
    raise exception 'Ese alias no está disponible';
  end if;
  if exists (select 1 from jugadores where alias = a and id <> v_yo) then raise exception 'Ese alias ya está en uso'; end if;
  begin
    update jugadores set alias = a where id = v_yo;
  exception when unique_violation then raise exception 'Ese alias ya está en uso';
  end;
end; $$;

create or replace function public.aceptar_politica(p_version text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if mi_jugador_id() is null then raise exception 'No estás identificado'; end if;
  update jugadores set politica_aceptada_en = now(), politica_version = p_version where id = mi_jugador_id();
end; $$;

create or replace function public.borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_j uuid := mi_jugador_id();
begin
  if v_user is null then raise exception 'No estás identificado'; end if;
  if exists (select 1 from torneos where creado_por = v_user) then
    raise exception 'Organizas torneos. Bórralos antes de borrar tu cuenta.';
  end if;
  if v_j is not null then
    -- Sus partidos pendientes desaparecen; los jugados se conservan para no romper los torneos de los demás.
    delete from partidos where estado = 'pendiente' and (jugador_a_id = v_j or jugador_b_id = v_j);
    delete from participantes pa where pa.jugador_id = v_j
      and not exists (select 1 from partidos x where x.torneo_id = pa.torneo_id and (x.jugador_a_id = v_j or x.jugador_b_id = v_j));
    update jugadores set nombre = 'Jugador eliminado', correo = 'eliminado-' || id || '@rondia.invalid',
           user_id = null, alias = null, correo_rebotado = false, rebote_motivo = null,
           politica_aceptada_en = null, politica_version = null
     where id = v_j;
    delete from privacidad_jugador where jugador_id = v_j;
  end if;
  delete from auth.users where id = v_user;
end; $$;

revoke all on function public.cambiar_alias(text), public.aceptar_politica(text), public.borrar_mi_cuenta() from public, anon;
grant execute on function public.cambiar_alias(text), public.aceptar_politica(text), public.borrar_mi_cuenta() to authenticated;

-- guardar_resultado ahora también anota la fecha: en el UPDATE final se añadió
--   jugado_en = coalesce(jugado_en, now())
-- (la función completa está aplicada en Supabase; ver migración guardar_resultado_jugado_en)
