-- NOVA Compass — Lembretes pessoais: aparecem à pessoa quando abre a app ou muda de página, até tocar em «Visto».
-- Seguro de correr mais do que uma vez.
create table if not exists public.member_reminders (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.team_members(id) on delete cascade,
  title text not null,
  body text,
  created_by uuid references public.team_members(id) on delete set null,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists member_reminders_open_idx on public.member_reminders(member_id) where seen_at is null;
alter table public.member_reminders enable row level security;
drop policy if exists "lembretes: ver os meus e os que criei" on public.member_reminders;
create policy "lembretes: ver os meus e os que criei" on public.member_reminders for select to authenticated
  using (private.is_team_member() and (member_id = private.current_member_id() or created_by = private.current_member_id()));
drop policy if exists "lembretes: criar" on public.member_reminders;
create policy "lembretes: criar" on public.member_reminders for insert to authenticated with check (private.is_team_member());
drop policy if exists "lembretes: marcar como visto" on public.member_reminders;
create policy "lembretes: marcar como visto" on public.member_reminders for update to authenticated
  using (private.is_team_member() and member_id = private.current_member_id()) with check (member_id = private.current_member_id());
revoke all on public.member_reminders from anon;
