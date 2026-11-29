-- Ya aplicado en Supabase: columna del club y función para salir de un torneo.
alter table public.torneos add column if not exists organizacion text check (organizacion is null or char_length(organizacion) between 1 and 80);
-- salir_del_torneo(p_torneo uuid): ver la función en la base de datos (security definer).
