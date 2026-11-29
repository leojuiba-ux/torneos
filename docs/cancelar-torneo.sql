-- Cancelar torneos: un torneo cancelado se conserva pero queda congelado.
alter table public.torneos add column if not exists cancelado_en timestamptz;

create or replace function public.bloquear_si_cancelado()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_torneo uuid; v_cancelado timestamptz;
begin
  if tg_table_name = 'sets_partido' then
    select torneo_id into v_torneo from partidos where id = coalesce(new.partido_id, old.partido_id);
  else
    v_torneo := coalesce(new.torneo_id, old.torneo_id);
  end if;
  -- Si el torneo ya no existe (se está borrando entero), se deja pasar.
  select cancelado_en into v_cancelado from torneos where id = v_torneo;
  if v_cancelado is not null then
    raise exception 'Este torneo está cancelado. Reactívalo para poder modificarlo.';
  end if;
  return coalesce(new, old);
end;
$$;
revoke all on function public.bloquear_si_cancelado() from public, anon, authenticated;

drop trigger if exists bloquear_cancelado on public.sets_partido;
create trigger bloquear_cancelado before insert or update or delete on public.sets_partido
  for each row execute function public.bloquear_si_cancelado();
drop trigger if exists bloquear_cancelado on public.partidos;
create trigger bloquear_cancelado before insert or update on public.partidos
  for each row execute function public.bloquear_si_cancelado();
drop trigger if exists bloquear_cancelado on public.participantes;
create trigger bloquear_cancelado before insert on public.participantes
  for each row execute function public.bloquear_si_cancelado();
