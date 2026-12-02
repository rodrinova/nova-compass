-- NOVA Compass — Development: documentos de cada projeto de investimento (pacto, estrutura jurídica, dossiê…)
-- Seguro de correr mais do que uma vez. Precisa de development.sql.
-- Os ficheiros ficam na própria base de dados (até 8 MB cada) e só a equipa os vê.

create table if not exists public.dev_documents (
  id uuid primary key default gen_random_uuid(),
  dev_project_id uuid not null references public.dev_projects(id) on delete cascade,
  name text not null,
  content_type text not null default 'application/pdf',
  size int not null check (size > 0 and size <= 8388608),
  data bytea not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists dev_documents_project_idx on public.dev_documents(dev_project_id, created_at desc);

alter table public.dev_documents enable row level security;
drop policy if exists "Só a equipa" on public.dev_documents;
create policy "Só a equipa" on public.dev_documents for all to authenticated
  using (private.is_team_member()) with check (private.is_team_member());
revoke all on public.dev_documents from anon;
