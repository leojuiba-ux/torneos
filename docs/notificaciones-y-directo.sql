-- Notificaciones en el móvil y clasificación en directo.
-- (Ya aplicado en Supabase; se guarda aquí para tener el historial.)

-- 1) Clasificación en directo: Supabase avisa al navegador cuando cambian estas tablas.
--    Las reglas de seguridad (RLS) siguen aplicando: cada uno solo recibe cambios de sus torneos.
alter publication supabase_realtime add table public.partidos, public.participantes, public.torneos;

-- 2) Suscripciones a notificaciones: una fila por cada móvil/navegador que las activa.
create table if not exists public.suscripciones_push (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  creado_en timestamptz not null default now()
);
create index if not exists suscripciones_push_user_idx on public.suscripciones_push (user_id);
alter table public.suscripciones_push enable row level security;

create policy "ver mis suscripciones" on public.suscripciones_push
  for select to authenticated using (user_id = (select auth.uid()));
create policy "crear mis suscripciones" on public.suscripciones_push
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "borrar mis suscripciones" on public.suscripciones_push
  for delete to authenticated using (user_id = (select auth.uid()));
