-- Rondia: torneos públicos, ubicación y solicitudes para unirse.
-- Solo AÑADE cosas: la web actual sigue funcionando igual después de ejecutarlo.
begin;

-- 1. Provincias (código INE y coordenadas aproximadas de la capital, para calcular distancias).
create table if not exists public.provincias (
  codigo text primary key,
  nombre text not null,
  lat double precision not null,
  lng double precision not null
);
insert into public.provincias (codigo, nombre, lat, lng) values
('01','Álava',42.85,-2.67),('02','Albacete',38.99,-1.86),('03','Alicante',38.35,-0.48),('04','Almería',36.84,-2.46),
('05','Ávila',40.66,-4.70),('06','Badajoz',38.88,-6.97),('07','Illes Balears',39.57,2.65),('08','Barcelona',41.39,2.17),
('09','Burgos',42.34,-3.70),('10','Cáceres',39.47,-6.37),('11','Cádiz',36.53,-6.29),('12','Castellón',39.99,-0.04),
('13','Ciudad Real',38.99,-3.93),('14','Córdoba',37.89,-4.78),('15','A Coruña',43.36,-8.41),('16','Cuenca',40.07,-2.14),
('17','Girona',41.98,2.82),('18','Granada',37.18,-3.60),('19','Guadalajara',40.63,-3.17),('20','Gipuzkoa',43.32,-1.98),
('21','Huelva',37.26,-6.94),('22','Huesca',42.14,-0.41),('23','Jaén',37.77,-3.79),('24','León',42.60,-5.57),
('25','Lleida',41.62,0.62),('26','La Rioja',42.47,-2.45),('27','Lugo',43.01,-7.56),('28','Madrid',40.42,-3.70),
('29','Málaga',36.72,-4.42),('30','Murcia',37.98,-1.13),('31','Navarra',42.82,-1.64),('32','Ourense',42.34,-7.86),
('33','Asturias',43.36,-5.85),('34','Palencia',42.01,-4.53),('35','Las Palmas',28.12,-15.43),('36','Pontevedra',42.43,-8.64),
('37','Salamanca',40.97,-5.66),('38','Santa Cruz de Tenerife',28.47,-16.25),('39','Cantabria',43.46,-3.81),('40','Segovia',40.95,-4.12),
('41','Sevilla',37.39,-5.98),('42','Soria',41.77,-2.47),('43','Tarragona',41.12,1.25),('44','Teruel',40.34,-1.11),
('45','Toledo',39.86,-4.02),('46','Valencia',39.47,-0.38),('47','Valladolid',41.65,-4.72),('48','Bizkaia',43.26,-2.93),
('49','Zamora',41.50,-5.75),('50','Zaragoza',41.65,-0.89),('51','Ceuta',35.89,-5.32),('52','Melilla',35.29,-2.94)
on conflict (codigo) do nothing;
alter table public.provincias enable row level security;
revoke all on public.provincias from anon, authenticated;
grant select on public.provincias to authenticated;
drop policy if exists "ver provincias" on public.provincias;
create policy "ver provincias" on public.provincias for select to authenticated using (true);

-- 2. Ubicación de cada persona (solo ella la lee directamente). provincia NULL = dijo «ahora no».
create table if not exists public.ubicacion_jugador (
  jugador_id uuid primary key references public.jugadores(id) on delete cascade,
  provincia text references public.provincias(codigo),
  municipio text check (length(municipio) <= 60),
  actualizado_en timestamptz not null default now()
);
alter table public.ubicacion_jugador enable row level security;
revoke all on public.ubicacion_jugador from anon, authenticated;
grant select on public.ubicacion_jugador to authenticated;
drop policy if exists "ver mi ubicacion" on public.ubicacion_jugador;
create policy "ver mi ubicacion" on public.ubicacion_jugador for select to authenticated using (jugador_id = public.mi_jugador_id());

alter table public.privacidad_jugador add column if not exists ubicacion text not null default 'yo'
  check (ubicacion in ('yo','companeros','publico'));
grant update (ubicacion) on public.privacidad_jugador to authenticated;

-- 3. Torneos públicos.
alter table public.torneos
  add column if not exists publico boolean not null default false,
  add column if not exists provincia text references public.provincias(codigo),
  add column if not exists municipio text check (length(municipio) <= 60),
  add column if not exists lugar text check (length(lugar) <= 80),
  add column if not exists plazas_max integer check (plazas_max between 2 and 100),
  add column if not exists inscripciones_cerradas_en timestamptz;
alter table public.torneos drop constraint if exists publico_con_ubicacion;
alter table public.torneos add constraint publico_con_ubicacion check (not publico or provincia is not null);

create table if not exists public.solicitudes (
  torneo_id uuid not null references public.torneos(id) on delete cascade,
  jugador_id uuid not null references public.jugadores(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente','aceptada','rechazada')),
  creado_en timestamptz not null default now(),
  primary key (torneo_id, jugador_id)
);
create index if not exists solicitudes_jugador on public.solicitudes (jugador_id);
alter table public.solicitudes enable row level security;
revoke all on public.solicitudes from anon, authenticated;
grant select on public.solicitudes to authenticated;
drop policy if exists "ver solicitudes" on public.solicitudes;
create policy "ver solicitudes" on public.solicitudes for select to authenticated
  using (jugador_id = public.mi_jugador_id() or public.soy_organizador(torneo_id));

-- El cierre de inscripciones solo lo cambia la función cerrar_inscripciones.
create or replace function public.publicos_proteger() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if current_setting('rondia.interno', true) = '1' or auth.role() is distinct from 'authenticated' then return new; end if;
  if tg_op = 'INSERT' then new.inscripciones_cerradas_en := null;
  elsif new.inscripciones_cerradas_en is distinct from old.inscripciones_cerradas_en then
    raise exception 'Las inscripciones se cierran desde la página del torneo.';
  end if;
  return new;
end $$;
drop trigger if exists publicos_proteger on public.torneos;
create trigger publicos_proteger before insert or update on public.torneos for each row execute function public.publicos_proteger();

create or replace function public.limitar_plazas() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare t torneos%rowtype;
begin
  select * into t from torneos where id = new.torneo_id for update;
  if t.publico and t.plazas_max is not null
     and not exists (select 1 from participantes where torneo_id = new.torneo_id and jugador_id = new.jugador_id)
     and (select count(*) from participantes where torneo_id = new.torneo_id) >= t.plazas_max then
    raise exception 'El torneo está completo (% plazas).', t.plazas_max;
  end if;
  return new;
end $$;
drop trigger if exists limitar_plazas on public.participantes;
create trigger limitar_plazas before insert on public.participantes for each row execute function public.limitar_plazas();

create or replace function public.olvidar_solicitud() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  delete from solicitudes where torneo_id = old.torneo_id and jugador_id = old.jugador_id and estado = 'aceptada';
  return old;
end $$;
drop trigger if exists olvidar_solicitud on public.participantes;
create trigger olvidar_solicitud after delete on public.participantes for each row execute function public.olvidar_solicitud();

-- En un torneo público no se genera la tabla con las inscripciones abiertas.
create or replace function public.exigir_inscripciones_cerradas() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if exists (select 1 from torneos where id = new.torneo_id and publico and inscripciones_cerradas_en is null) then
    raise exception 'Cierra las inscripciones antes de generar el calendario.';
  end if;
  return new;
end $$;
drop trigger if exists exigir_inscripciones_cerradas on public.partidos;
create trigger exigir_inscripciones_cerradas before insert on public.partidos for each row execute function public.exigir_inscripciones_cerradas();

-- Al borrar la cuenta se borran también ubicación y solicitudes.
create or replace function public.olvidar_ubicacion() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if old.user_id is not null and new.user_id is null then
    delete from ubicacion_jugador where jugador_id = new.id;
    delete from solicitudes where jugador_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists olvidar_ubicacion on public.jugadores;
create trigger olvidar_ubicacion after update of user_id on public.jugadores for each row execute function public.olvidar_ubicacion();

create or replace function public.km_entre(a text, b text) returns integer language sql stable set search_path to 'public' as $$
  select round(12742 * asin(sqrt(least(1,
      sin(radians(y.lat - x.lat) / 2) ^ 2
    + cos(radians(x.lat)) * cos(radians(y.lat)) * sin(radians(y.lng - x.lng) / 2) ^ 2))))::int
  from provincias x, provincias y where x.codigo = a and y.codigo = b
$$;

create or replace function public.guardar_ubicacion(p_provincia text, p_municipio text default null) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_j uuid := mi_jugador_id();
begin
  if v_j is null then raise exception 'No estás identificado'; end if;
  insert into ubicacion_jugador (jugador_id, provincia, municipio)
  values (v_j, p_provincia, case when p_provincia is null then null else nullif(left(btrim(p_municipio), 60), '') end)
  on conflict (jugador_id) do update set provincia = excluded.provincia, municipio = excluded.municipio, actualizado_en = now();
end $$;

-- La ubicación de otra persona, solo si su privacidad lo permite (o si ha pedido entrar en un torneo tuyo).
create or replace function public.ubicacion_visible(p_jugador uuid) returns text
language sql stable security definer set search_path to 'public' as $$
  select concat_ws(', ', u.municipio, p.nombre)
  from ubicacion_jugador u join provincias p on p.codigo = u.provincia
  join privacidad_jugador pr on pr.jugador_id = u.jugador_id
  where u.jugador_id = p_jugador and nivel_permite(p_jugador, pr.ubicacion)
$$;

-- Lista de torneos públicos abiertos. Con p_torneo devuelve ese, aunque esté cerrado o completo.
create or replace function public.torneos_publicos(p_torneo uuid default null)
returns table (id uuid, nombre text, organizacion text, organizador text, tipo text, modalidad text, logo_url text,
  provincia text, municipio text, lugar text, fecha_inicio date, sets_por_partido int, juegos_por_set int,
  plazas_max int, inscritos int, km int, abierto boolean, mi_estado text, soy_organizador boolean)
language sql stable security definer set search_path to 'public' as $$
  with yo as (select mi_jugador_id() as j)
  select t.id, t.nombre, t.organizacion,
    (select o.nombre from jugadores o where o.user_id = t.creado_por limit 1),
    t.tipo, t.modalidad, t.logo_url, t.provincia, t.municipio, t.lugar, t.fecha_inicio, t.sets_por_partido, t.juegos_por_set,
    t.plazas_max, n.n,
    km_entre((select u.provincia from ubicacion_jugador u, yo where u.jugador_id = yo.j), t.provincia),
    t.inscripciones_cerradas_en is null and not exists (select 1 from partidos x where x.torneo_id = t.id),
    case when exists (select 1 from participantes pa, yo where pa.torneo_id = t.id and pa.jugador_id = yo.j) then 'dentro'
         else (select s.estado from solicitudes s, yo where s.torneo_id = t.id and s.jugador_id = yo.j) end,
    t.creado_por = auth.uid()
  from torneos t
  cross join lateral (select count(*)::int as n from participantes pa where pa.torneo_id = t.id) n
  where auth.uid() is not null and t.publico and t.cancelado_en is null
    and (t.id = p_torneo or (p_torneo is null and t.inscripciones_cerradas_en is null
         and not exists (select 1 from partidos x where x.torneo_id = t.id)))
  order by 16 nulls last, t.fecha_inicio nulls last, t.creado_en desc
  limit 300
$$;

create or replace function public.pedir_unirse(p_torneo uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_j uuid := mi_jugador_id(); t torneos%rowtype;
begin
  if v_j is null then raise exception 'No estás identificado'; end if;
  select * into t from torneos where id = p_torneo;
  if not found or not t.publico or t.cancelado_en is not null or t.inscripciones_cerradas_en is not null
     or exists (select 1 from partidos where torneo_id = p_torneo) then
    raise exception 'Este torneo no admite solicitudes.';
  end if;
  if t.creado_por = auth.uid() then raise exception 'Eres el organizador: añádete desde la página del torneo.'; end if;
  if not exists (select 1 from jugadores where id = v_j and politica_aceptada_en is not null) then
    raise exception 'Antes tienes que aceptar la política de privacidad.';
  end if;
  if not exists (select 1 from ubicacion_jugador where jugador_id = v_j and provincia is not null) then
    raise exception 'Pon tu provincia en Ajustes → Ubicación para pedir unirte.';
  end if;
  if exists (select 1 from participantes where torneo_id = p_torneo and jugador_id = v_j) then raise exception 'Ya estás en este torneo.'; end if;
  if (select count(*) from participantes where torneo_id = p_torneo) >= coalesce(t.plazas_max, 100) then raise exception 'El torneo está completo.'; end if;
  if (select count(*) from solicitudes where jugador_id = v_j and estado = 'pendiente') >= 10 then
    raise exception 'Tienes 10 solicitudes pendientes. Espera respuesta o retira alguna.';
  end if;
  -- Si ya fue rechazada, se queda como está (no se puede insistir).
  insert into solicitudes (torneo_id, jugador_id) values (p_torneo, v_j) on conflict do nothing;
end $$;

create or replace function public.retirar_solicitud(p_torneo uuid) returns void
language sql security definer set search_path to 'public' as $$
  delete from solicitudes where torneo_id = p_torneo and jugador_id = mi_jugador_id() and estado = 'pendiente'
$$;

create or replace function public.solicitudes_torneo(p_torneo uuid)
returns table (jugador_id uuid, nombre text, alias text, foto_url text, ubicacion text, km int, partidos int, ganados int, creado_en timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select j.id, j.nombre, j.alias, j.foto_url, concat_ws(', ', u.municipio, p.nombre), km_entre(u.provincia, t.provincia),
    (select count(*)::int from partidos_de(j.id)), (select count(*) filter (where d.gane)::int from partidos_de(j.id) d), s.creado_en
  from solicitudes s
  join torneos t on t.id = s.torneo_id and t.creado_por = auth.uid()
  join jugadores j on j.id = s.jugador_id
  left join ubicacion_jugador u on u.jugador_id = j.id
  left join provincias p on p.codigo = u.provincia
  where s.torneo_id = p_torneo and s.estado = 'pendiente'
  order by s.creado_en
$$;

create or replace function public.resolver_solicitud(p_torneo uuid, p_jugador uuid, p_aceptar boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not soy_organizador(p_torneo) then raise exception 'Solo el organizador puede responder.'; end if;
  if not exists (select 1 from solicitudes where torneo_id = p_torneo and jugador_id = p_jugador and estado = 'pendiente') then
    raise exception 'Esa solicitud ya no está pendiente.';
  end if;
  if p_aceptar then
    if exists (select 1 from torneos where id = p_torneo and (inscripciones_cerradas_en is not null or cancelado_en is not null)) then
      raise exception 'Las inscripciones están cerradas.';
    end if;
    insert into participantes (torneo_id, jugador_id) values (p_torneo, p_jugador) on conflict do nothing;
  end if;
  update solicitudes set estado = case when p_aceptar then 'aceptada' else 'rechazada' end
   where torneo_id = p_torneo and jugador_id = p_jugador;
end $$;

create or replace function public.cerrar_inscripciones(p_torneo uuid, p_cerrar boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not soy_organizador(p_torneo) then raise exception 'Solo el organizador puede hacerlo.'; end if;
  if exists (select 1 from partidos where torneo_id = p_torneo) then raise exception 'El calendario ya está generado.'; end if;
  if p_cerrar and (select count(*) from participantes where torneo_id = p_torneo) < 2 then
    raise exception 'Hacen falta al menos 2 jugadores para cerrar las inscripciones.';
  end if;
  perform set_config('rondia.interno', '1', true);
  -- Un borrador sin pagar tiene 7 días para pagarse tras cerrar (30 si se vuelven a abrir).
  update torneos set inscripciones_cerradas_en = case when p_cerrar then now() end,
    borrador_expira = case when estado = 'borrador' then now() + (case when p_cerrar then interval '7 days' else interval '30 days' end) end
   where id = p_torneo and publico;
  perform set_config('rondia.interno', '', true);
end $$;

-- Número de solicitudes pendientes en cada torneo que organizo.
create or replace function public.solicitudes_pendientes() returns table (torneo_id uuid, n int)
language sql stable security definer set search_path to 'public' as $$
  select s.torneo_id, count(*)::int from solicitudes s join torneos t on t.id = s.torneo_id
  where t.creado_por = auth.uid() and s.estado = 'pendiente' group by 1
$$;

revoke execute on function public.guardar_ubicacion(text, text), public.ubicacion_visible(uuid), public.torneos_publicos(uuid),
  public.pedir_unirse(uuid), public.retirar_solicitud(uuid), public.solicitudes_torneo(uuid),
  public.resolver_solicitud(uuid, uuid, boolean), public.cerrar_inscripciones(uuid, boolean), public.solicitudes_pendientes(),
  public.limitar_plazas(), public.olvidar_solicitud(), public.exigir_inscripciones_cerradas(), public.olvidar_ubicacion()
  from public, anon;
grant execute on function public.guardar_ubicacion(text, text), public.ubicacion_visible(uuid), public.torneos_publicos(uuid),
  public.pedir_unirse(uuid), public.retirar_solicitud(uuid), public.solicitudes_torneo(uuid),
  public.resolver_solicitud(uuid, uuid, boolean), public.cerrar_inscripciones(uuid, boolean), public.solicitudes_pendientes()
  to authenticated;

commit;
