-- ============================================================================
-- 4E&F, Lda — SINCRONIZAÇÃO TOTAL PERSISTENTE ENTRE TELAS TV (OPCIONAL)
-- Execute este script no SQL Editor do Supabase caso pretenda guardar o formato
-- do menu, cores, cena atual e a playlist do YouTube na base de dados para
-- que todas as TVs retomem o mesmo estado mesmo após reiniciar.
-- ============================================================================

create table if not exists public.tv_sync_state (
  id text primary key default 'default',
  updated_at timestamptz not null default now(),
  updated_by text,
  settings jsonb,
  settings_updated_at bigint not null default 0,
  scene jsonb,
  scene_updated_at bigint not null default 0,
  playlist jsonb,
  playlist_updated_at bigint not null default 0
);

alter table public.tv_sync_state
  add column if not exists scene jsonb;

alter table public.tv_sync_state
  add column if not exists scene_updated_at bigint not null default 0;

alter table public.tv_sync_state enable row level security;

drop policy if exists "Leitura pública do estado TV" on public.tv_sync_state;
drop policy if exists "Inserção pública do estado TV" on public.tv_sync_state;
drop policy if exists "Atualização pública do estado TV" on public.tv_sync_state;

create policy "Leitura pública do estado TV"
  on public.tv_sync_state
  for select
  to anon, authenticated
  using (true);

create policy "Inserção pública do estado TV"
  on public.tv_sync_state
  for insert
  to anon, authenticated
  with check (true);

create policy "Atualização pública do estado TV"
  on public.tv_sync_state
  for update
  to anon, authenticated
  using (true)
  with check (true);

insert into public.tv_sync_state (id)
values ('default')
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tv_sync_state'
  ) then
    alter publication supabase_realtime add table public.tv_sync_state;
  end if;
exception
  when others then
    null;
end $$;
