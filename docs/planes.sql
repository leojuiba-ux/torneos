-- Planes de pago (Suplente, Titular, Crack). Wild Card = organizador a medida, sin plan.
-- Solo AÑADE columnas y reemplaza mi_cupo (con campos extra). No toca datos existentes.
alter table public.organizadores add column if not exists plan text
  check (plan in ('suplente','titular','crack'));
alter table public.organizadores add column if not exists plan_hasta date;
alter table public.organizadores add column if not exists plan_session text;

create or replace function public.mi_cupo()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare v_o public.organizadores%rowtype; v_inicio date; v_usados int; v_caducado boolean;
begin
  if public.es_administrador() then
    return jsonb_build_object('organizador', true, 'ilimitado', true);
  end if;
  select * into v_o from public.organizadores where user_id = (select auth.uid());
  if not found then return jsonb_build_object('organizador', false); end if;
  v_inicio := (v_o.periodo_desde + make_interval(years => extract(year from age(current_date, v_o.periodo_desde))::int))::date;
  select count(*) into v_usados from public.torneos
   where creado_por = v_o.user_id and creado_en >= v_inicio::timestamptz;
  -- Un plan comprado caduca al año; el organizador a medida (sin plan) se renueva como siempre.
  v_caducado := v_o.plan is not null and v_o.plan_hasta is not null and v_o.plan_hasta < current_date;
  return jsonb_build_object('organizador', true, 'ilimitado', false,
    'anual', v_o.torneos_ano, 'usados', v_usados,
    'restantes', case when v_caducado then 0 else greatest(v_o.torneos_ano - v_usados, 0) end,
    'renueva', case when v_o.plan is not null then v_o.plan_hasta else (v_inicio + interval '1 year')::date end,
    'plan', v_o.plan, 'caducado', v_caducado);
end $$;
