-- Insignias, límite de jugadores en los planes, planes de club (gestor) y avisos por correo del plan.
-- Solo AÑADE o reemplaza funciones; no borra datos. Ejecutar después de docs/planes.sql.

-- ============ 1. Planes: Wild Card (club) y bolsa de jugadores ============
alter table public.organizadores drop constraint if exists organizadores_plan_check;
alter table public.organizadores add constraint organizadores_plan_check
  check (plan in ('suplente','titular','crack','wild_card'));
-- Bolsa de jugadores del plan (suma de los apuntados en sus torneos). null = sin límite (organizadores a medida antiguos).
alter table public.organizadores add column if not exists jugadores_ano integer
  check (jugadores_ano is null or (jugadores_ano >= 0 and jugadores_ano <= 100000));

-- El plan termina cuando se agota lo primero: los torneos, los jugadores o el tiempo.
create or replace function public.mi_cupo()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare v_o public.organizadores%rowtype; v_inicio date; v_usados int; v_jug int; v_fin text;
begin
  if public.es_administrador() then
    return jsonb_build_object('organizador', true, 'ilimitado', true);
  end if;
  select * into v_o from public.organizadores where user_id = (select auth.uid());
  if not found then return jsonb_build_object('organizador', false); end if;
  v_inicio := case when v_o.plan is not null then v_o.periodo_desde
    else (v_o.periodo_desde + make_interval(years => extract(year from age(current_date, v_o.periodo_desde))::int))::date end;
  select count(*) into v_usados from public.torneos
   where creado_por = v_o.user_id and creado_en >= v_inicio::timestamptz;
  select count(*) into v_jug from public.participantes pa join public.torneos t on t.id = pa.torneo_id
   where t.creado_por = v_o.user_id and t.creado_en >= v_inicio::timestamptz;
  v_fin := case
    when v_o.plan is not null and v_o.plan_hasta is not null and v_o.plan_hasta < current_date then 'tiempo'
    when v_o.torneos_ano - v_usados <= 0 then 'torneos'
    when v_o.jugadores_ano is not null and v_o.jugadores_ano - v_jug <= 0 then 'jugadores'
    else null end;
  return jsonb_build_object('organizador', true, 'ilimitado', false,
    'anual', v_o.torneos_ano, 'usados', v_usados,
    'restantes', case when v_fin is not null then 0 else greatest(v_o.torneos_ano - v_usados, 0) end,
    'jugadores_anual', v_o.jugadores_ano, 'jugadores_usados', v_jug,
    'jugadores_restantes', case when v_o.jugadores_ano is null then null else greatest(v_o.jugadores_ano - v_jug, 0) end,
    'renueva', case when v_o.plan is not null then v_o.plan_hasta else (v_inicio + interval '1 year')::date end,
    'plan', v_o.plan, 'caducado', coalesce(v_fin = 'tiempo', false), 'fin_por', v_fin);
end $$;

-- ============ 2. Planes de club (solo el gestor) ============
create or replace function public.asignar_plan_club(p_correo text, p_torneos integer, p_jugadores integer, p_meses integer default 12)
returns void language plpgsql security definer set search_path to '' as $$
declare v_user uuid;
begin
  if not public.es_administrador() then raise exception 'Solo el gestor puede añadir planes de club'; end if;
  if p_torneos is null or p_torneos < 1 or p_torneos > 1000 then raise exception 'Los torneos deben estar entre 1 y 1000'; end if;
  if p_jugadores is not null and (p_jugadores < 1 or p_jugadores > 100000) then raise exception 'Los jugadores deben estar entre 1 y 100000'; end if;
  if p_meses is null or p_meses < 1 or p_meses > 60 then raise exception 'La duración debe estar entre 1 y 60 meses'; end if;
  select u.id into v_user from auth.users u
   where lower(u.email) = lower(trim(p_correo)) and u.email_confirmed_at is not null;
  if v_user is null then
    raise exception 'Esa persona todavía no tiene una cuenta confirmada en Rondia. Pídele que entre primero con su correo.';
  end if;
  insert into public.organizadores (user_id, autorizado_por, torneos_ano, jugadores_ano, periodo_desde, plan, plan_hasta, plan_session)
  values (v_user, (select auth.uid()), p_torneos, p_jugadores, current_date, 'wild_card',
          (current_date + make_interval(months => p_meses))::date, null)
  on conflict (user_id) do update set torneos_ano = excluded.torneos_ano, jugadores_ano = excluded.jugadores_ano,
    periodo_desde = excluded.periodo_desde, plan = excluded.plan, plan_hasta = excluded.plan_hasta, plan_session = null;
end $$;

create or replace function public.listar_planes()
returns table (user_id uuid, correo text, plan text, torneos_ano integer, usados integer,
               jugadores_ano integer, jugadores_usados integer, desde date, hasta date)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.es_administrador() then raise exception 'Solo el gestor puede ver esta lista'; end if;
  return query
    select o.user_id, u.email::text, o.plan, o.torneos_ano,
           (select count(*)::int from public.torneos t where t.creado_por = o.user_id and t.creado_en >= o.periodo_desde::timestamptz),
           o.jugadores_ano,
           (select count(*)::int from public.participantes pa join public.torneos t on t.id = pa.torneo_id
             where t.creado_por = o.user_id and t.creado_en >= o.periodo_desde::timestamptz),
           o.periodo_desde, o.plan_hasta
    from public.organizadores o join auth.users u on u.id = o.user_id
    where o.plan is not null
    order by o.plan_hasta nulls last, o.creado_en;
end $$;

revoke all on function public.asignar_plan_club(text, integer, integer, integer), public.listar_planes() from public, anon;
grant execute on function public.asignar_plan_club(text, integer, integer, integer), public.listar_planes() to authenticated;

-- ============ 3. Insignias ============
create table if not exists public.insignias_jugador (
  jugador_id uuid not null references public.jugadores(id) on delete cascade,
  slug text not null,
  obtenida_en timestamptz not null default now(),
  visible boolean not null default true,
  primary key (jugador_id, slug)
);
alter table public.insignias_jugador enable row level security;
revoke all on public.insignias_jugador from anon, authenticated;

-- Concede las insignias que la persona ya se ha ganado (nunca quita ninguna).
create or replace function public.calcular_insignias(p_jugador uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare j jugadores%rowtype;
begin
  select * into j from jugadores where id = p_jugador;
  if not found then return; end if;
  insert into insignias_jugador (jugador_id, slug)
  with pd as materialized (select * from partidos_de(p_jugador)),
  sets as materialized (
    select m from pd, regexp_split_to_table(pd.marcador, ' ') m where m ~ '^[0-9]+-[0-9]+$'
  ),
  campeonatos as (
    select count(*) n from participantes pa
      join clasificacion c on c.torneo_id = pa.torneo_id and c.jugador_id = pa.jugador_id
     where pa.jugador_id = p_jugador and c.posicion = 1
       and exists (select 1 from partidos x where x.torneo_id = pa.torneo_id)
       and not exists (select 1 from partidos x where x.torneo_id = pa.torneo_id and x.estado = 'pendiente')
  )
  select p_jugador, s from (
    select 'debut' s where (select count(*) from pd) >= 1
    union all select 'rompehielos' where exists (select 1 from pd where gane)
    union all select 'cinco_victorias' where (select count(*) from pd where gane) >= 5
    union all select 'veinte_victorias' where (select count(*) from pd where gane) >= 20
    union all select 'diez_partidos' where (select count(*) from pd) >= 10
    union all select 'cincuenta_partidos' where (select count(*) from pd) >= 50
    union all select 'remontada' where exists (
      select 1 from pd where gane and case when marcador ~ '^[0-9]+-[0-9]+' then
        split_part(split_part(marcador, ' ', 1), '-', 1)::int < split_part(split_part(marcador, ' ', 1), '-', 2)::int else false end)
    union all select 'rosco' where exists (
      select 1 from sets where split_part(m, '-', 2)::int = 0 and split_part(m, '-', 1)::int >= 6)
    union all select 'sin_despeinarse' where exists (select 1 from pd where gane and sets_c = 0 and sets_f >= 2)
    union all select 'campeon' where (select n from campeonatos) >= 1
    union all select 'vitrina_llena' where (select n from campeonatos) >= 3
    union all select 'de_los_de_siempre' where (select count(distinct torneo_id) from participantes where jugador_id = p_jugador) >= 5
    union all select 'todoterreno' where (select count(distinct t.deporte) from participantes pa join torneos t on t.id = pa.torneo_id where pa.jugador_id = p_jugador) >= 3
    union all select 'viejos_rivales' where exists (select 1 from pd group by rival_id having count(*) >= 3)
    union all select 'silbato' where j.user_id is not null and exists (
      select 1 from torneos t where t.creado_por = j.user_id and t.cancelado_en is null and t.estado = 'activo')
    union all select 'aforo_completo' where j.user_id is not null and exists (
      select 1 from torneos t where t.creado_por = j.user_id and t.cancelado_en is null and t.estado = 'activo'
         and (select count(*) from participantes pa where pa.torneo_id = t.id) >= 16)
    union all select 'pionero' where j.user_id is not null and j.creado_en < timestamptz '2027-03-01'
    union all select 'cara_conocida' where j.foto_url is not null
    -- Insignias de plan: se conservan aunque el plan caduque.
    union all select o.plan from organizadores o where o.user_id = j.user_id and o.plan is not null
  ) x
  on conflict do nothing;
end $$;
revoke all on function public.calcular_insignias(uuid) from public, anon, authenticated;

-- Insignias de una persona: el dueño ve todas; el resto solo las visibles y solo si puede ver su perfil.
create or replace function public.insignias_de(p_jugador uuid) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare yo boolean := coalesce(p_jugador = mi_jugador_id(), false); pr privacidad_jugador%rowtype;
begin
  if not yo then
    select * into pr from privacidad_jugador where jugador_id = p_jugador;
    if not nivel_permite(p_jugador, coalesce(pr.perfil, 'yo')) then return '[]'::jsonb; end if;
  end if;
  -- Las de otra persona se calculan solo la primera vez; luego se actualizan cuando ella abre sus insignias.
  if yo or not exists (select 1 from insignias_jugador where jugador_id = p_jugador) then
    perform calcular_insignias(p_jugador);
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('slug', slug, 'obtenida_en', obtenida_en, 'visible', visible) order by obtenida_en, slug)
                     from insignias_jugador where jugador_id = p_jugador and (yo or visible)), '[]'::jsonb);
end $$;

create or replace function public.insignias_por_alias(p_alias text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid;
begin
  select id into v_id from jugadores where alias = lower(btrim(p_alias));
  if v_id is null then return '[]'::jsonb; end if;
  return insignias_de(v_id);
end $$;

-- p_slug null = todas
create or replace function public.cambiar_visibilidad_insignia(p_slug text, p_visible boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_yo uuid := mi_jugador_id();
begin
  if v_yo is null then raise exception 'No estás identificado'; end if;
  update insignias_jugador set visible = coalesce(p_visible, true)
   where jugador_id = v_yo and (p_slug is null or slug = p_slug);
end $$;

revoke all on function public.insignias_de(uuid), public.insignias_por_alias(text), public.cambiar_visibilidad_insignia(text, boolean) from public, anon, authenticated;
grant execute on function public.insignias_de(uuid), public.insignias_por_alias(text) to anon, authenticated;
grant execute on function public.cambiar_visibilidad_insignia(text, boolean) to authenticated;

-- ============ 4. Avisos por correo del plan ============
alter table public.preferencias_avisos add column if not exists plan boolean not null default true;
alter table public.avisos_enviados drop constraint if exists avisos_enviados_tipo_check;
alter table public.avisos_enviados add constraint avisos_enviados_tipo_check
  check (tipo in ('plazo','vencido','resultado','resumen','plan'));

create or replace function public.baja_avisos(p_token uuid) returns boolean
language plpgsql security definer set search_path to 'public' as $$
begin
  update preferencias_avisos set plazos = false, resultados = false, resumen = false, plan = false where baja_token = p_token;
  return found;
end $$;

create or replace function public.mi_aviso_plan() returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare v_j uuid := mi_jugador_id(); v boolean;
begin
  if v_j is null then raise exception 'No estás identificado'; end if;
  insert into preferencias_avisos (jugador_id) values (v_j) on conflict do nothing;
  select plan into v from preferencias_avisos where jugador_id = v_j;
  return v;
end $$;

create or replace function public.guardar_aviso_plan(p_activo boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_j uuid := mi_jugador_id();
begin
  if v_j is null then raise exception 'No estás identificado'; end if;
  insert into preferencias_avisos (jugador_id, plan) values (v_j, coalesce(p_activo, true))
  on conflict (jugador_id) do update set plan = excluded.plan;
end $$;
revoke all on function public.mi_aviso_plan(), public.guardar_aviso_plan(boolean) from public, anon;
grant execute on function public.mi_aviso_plan(), public.guardar_aviso_plan(boolean) to authenticated;

-- Avisos de plan pendientes (los llama el servidor una vez al día). Solo a quien tiene los correos del plan activos.
create or replace function public.planes_pendientes_aviso(p_hoy date) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb;
begin
  insert into preferencias_avisos (jugador_id)
    select j.id from jugadores j join organizadores o on o.user_id = j.user_id where o.plan is not null
  on conflict do nothing;

  with base as (
    select o.user_id, o.plan, o.plan_hasta, o.periodo_desde, o.torneos_ano, o.jugadores_ano,
           j.id as jugador_id, j.nombre, j.correo, pr.baja_token,
           (select count(*) from torneos t where t.creado_por = o.user_id and t.creado_en >= o.periodo_desde::timestamptz) as tu,
           (select count(*) from participantes pa join torneos t on t.id = pa.torneo_id
             where t.creado_por = o.user_id and t.creado_en >= o.periodo_desde::timestamptz) as ju
      from organizadores o
      join jugadores j on j.user_id = o.user_id
      join preferencias_avisos pr on pr.jugador_id = j.id and pr.plan
     where o.plan is not null and j.correo not like '%@rondia.invalid' and not j.correo_rebotado
  ), est as (
    select b.*, case
      when b.plan_hasta is not null and b.plan_hasta < p_hoy then 'caducado:' || b.plan_hasta
      when b.tu >= b.torneos_ano then 'agotado-torneos:' || b.periodo_desde
      when b.jugadores_ano is not null and b.ju >= b.jugadores_ano then 'agotado-jugadores:' || b.periodo_desde
      when b.plan_hasta is not null and b.plan_hasta <= p_hoy + 7 then 'por-caducar:' || b.plan_hasta
      when b.torneos_ano - b.tu <= greatest(1, ceil(b.torneos_ano * 0.1)) then 'por-agotar-torneos:' || b.periodo_desde
      when b.jugadores_ano is not null and b.jugadores_ano - b.ju <= greatest(1, ceil(b.jugadores_ano * 0.1)) then 'por-agotar-jugadores:' || b.periodo_desde
    end as clave
    from base b
  )
  select coalesce(jsonb_agg(jsonb_build_object('tipo', 'plan', 'clave', e.clave, 'jugador_id', e.jugador_id,
           'nombre', e.nombre, 'correo', e.correo, 'token', e.baja_token, 'plan', e.plan,
           'hasta', e.plan_hasta, 'torneos_ano', e.torneos_ano, 'torneos_usados', e.tu,
           'jugadores_ano', e.jugadores_ano, 'jugadores_usados', e.ju)), '[]'::jsonb)
    into r
    from est e
   where e.clave is not null
     and not exists (select 1 from avisos_enviados a where a.tipo = 'plan' and a.clave = e.clave and a.jugador_id = e.jugador_id);
  return r;
end $$;
revoke all on function public.planes_pendientes_aviso(date) from public, anon, authenticated;
