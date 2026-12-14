-- Premios opcionales por torneo: [{"puesto":1|2|3|null,"titulo":text|null,"premio":text}], máximo 6.
create or replace function public.premios_validos(p jsonb) returns boolean language sql immutable set search_path to 'public' as $$
  select case when p is null then true
    when jsonb_typeof(p) <> 'array' then false
    when jsonb_array_length(p) not between 1 and 6 then false
    else (select bool_and(coalesce(
            jsonb_typeof(e) = 'object'
            and length(btrim(e->>'premio')) between 1 and 80
            and (e->>'puesto' in ('1','2','3') or (e->>'puesto' is null and length(btrim(e->>'titulo')) between 1 and 40)), false))
          from jsonb_array_elements(p) e)
  end
$$;
alter table public.torneos add column premios jsonb;
alter table public.torneos add constraint torneos_premios_check check (public.premios_validos(premios));

-- torneos_publicos devuelve también los premios (se parte de la función actual).
do $mig$
declare d text; n text;
begin
  d := pg_get_functiondef('public.torneos_publicos(uuid)'::regprocedure);
  n := replace(d, 'deporte text)', 'deporte text, premios jsonb)');
  n := replace(n, E'    t.deporte\n', E'    t.deporte,\n    t.premios\n');
  if n = d or n not like '%t.premios%' then raise exception 'torneos_publicos no ha cambiado'; end if;
  drop function public.torneos_publicos(uuid);
  execute n;
  revoke all on function public.torneos_publicos(uuid) from public, anon;
  grant execute on function public.torneos_publicos(uuid) to authenticated;
end $mig$;
