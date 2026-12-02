-- NOVA Compass — Development (projetos de investimento e inscrições de investidores)
-- Seguro de correr mais do que uma vez.
--
-- Como funciona:
--  * dev_projects: um registo por oportunidade (ex.: Rua do Barreiro). Liga ao terreno (land_plots)
--    e, quando arrancar, ao projeto em curso (projects).
--  * dev_signups: inscrições de investidores (1 a 3 slots cada). Sem pagamento: o buy-in paga-se
--    na assinatura do pacto.
--  * A página pública (inscricao.html?p=<slug>) só fala com a base de dados através de
--    dev_signup_form e dev_signup_submit. Quando os slots acabam, a inscrição entra em lista de espera.
--  * Contam como ocupados os slots das inscrições "pedido" e "confirmado".

-- 1. Projetos de investimento
create table if not exists public.dev_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  name text not null,
  location text,
  slots_total int not null default 13 check (slots_total > 0),
  max_per_investor int not null default 3 check (max_per_investor between 1 and 20),
  buy_in numeric(12,2),                  -- por slot, pago na assinatura do pacto
  capital_per_slot numeric(12,2),        -- capital total por slot (inclui o buy-in)
  status text not null default 'aberto' check (status in ('rascunho', 'aberto', 'fechado', 'em_curso', 'concluido')),
  signup_open boolean not null default true,
  deadline date,
  land_plot_id uuid references public.land_plots(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.dev_projects enable row level security;
drop policy if exists "Só a equipa" on public.dev_projects;
create policy "Só a equipa" on public.dev_projects for all to authenticated
  using (private.is_team_member()) with check (private.is_team_member());
revoke all on public.dev_projects from anon;

-- 2. Inscrições
create table if not exists public.dev_signups (
  id uuid primary key default gen_random_uuid(),
  dev_project_id uuid not null references public.dev_projects(id) on delete cascade,
  ref text not null unique default upper(encode(extensions.gen_random_bytes(3), 'hex')),
  name text not null,
  email text not null,
  phone text not null,
  slots int not null check (slots between 1 and 20),
  consent boolean not null check (consent),
  consent_at timestamptz not null default now(),
  status text not null default 'pedido' check (status in ('pedido', 'confirmado', 'lista_espera', 'cancelado')),
  notes text,
  contacted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dev_signups_project_idx on public.dev_signups(dev_project_id, created_at);

alter table public.dev_signups enable row level security;
drop policy if exists "Só a equipa" on public.dev_signups;
create policy "Só a equipa" on public.dev_signups for all to authenticated
  using (private.is_team_member()) with check (private.is_team_member());
revoke all on public.dev_signups from anon;

-- 3. Página pública: só estas duas funções
create or replace function public.dev_signup_form(p_slug text) returns json
language plpgsql stable security definer set search_path = public as $$
declare d record; taken int;
begin
  select * into d from dev_projects where slug = p_slug and status <> 'rascunho';
  if not found then return json_build_object('ok', false); end if;
  select coalesce(sum(slots), 0) into taken from dev_signups
   where dev_project_id = d.id and status in ('pedido', 'confirmado');
  return json_build_object('ok', true, 'name', d.name, 'location', d.location,
    'slots_total', d.slots_total, 'slots_free', greatest(d.slots_total - taken, 0),
    'max', d.max_per_investor, 'buy_in', d.buy_in, 'capital', d.capital_per_slot,
    'open', d.signup_open and d.status = 'aberto' and (d.deadline is null or d.deadline >= current_date));
end $$;

create or replace function public.dev_signup_submit(p_slug text, p_name text, p_email text, p_phone text,
  p_slots int, p_consent boolean) returns json
language plpgsql security definer set search_path = public as $$
declare d record; taken int; st text; r text;
begin
  select * into d from dev_projects where slug = p_slug for update;   -- uma inscrição de cada vez
  if not found or d.status <> 'aberto' or not d.signup_open or (d.deadline is not null and d.deadline < current_date) then
    return json_build_object('ok', false, 'error', 'closed');
  end if;
  if coalesce(p_consent, false) is false then return json_build_object('ok', false, 'error', 'consent'); end if;
  if p_slots is null or p_slots < 1 or p_slots > d.max_per_investor then return json_build_object('ok', false, 'error', 'slots'); end if;
  if length(btrim(coalesce(p_name, ''))) < 2 then return json_build_object('ok', false, 'error', 'name'); end if;
  if btrim(coalesce(p_email, '')) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('ok', false, 'error', 'email'); end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 9 then return json_build_object('ok', false, 'error', 'phone'); end if;
  -- limite simples contra abusos: no máximo 3 inscrições ativas por email e projeto
  if (select count(*) from dev_signups where dev_project_id = d.id and lower(email) = lower(btrim(p_email))
        and status <> 'cancelado') >= 3 then
    return json_build_object('ok', false, 'error', 'dup');
  end if;
  select coalesce(sum(slots), 0) into taken from dev_signups
   where dev_project_id = d.id and status in ('pedido', 'confirmado');
  st := case when taken + p_slots <= d.slots_total then 'pedido' else 'lista_espera' end;
  insert into dev_signups (dev_project_id, name, email, phone, slots, consent, status)
  values (d.id, left(btrim(p_name), 120), left(lower(btrim(p_email)), 160), left(btrim(p_phone), 40), p_slots, true, st)
  returning ref into r;
  return json_build_object('ok', true, 'ref', r, 'status', st,
    'slots_free', greatest(d.slots_total - taken - case when st = 'pedido' then p_slots else 0 end, 0));
end $$;

revoke all on function public.dev_signup_form(text) from public;
revoke all on function public.dev_signup_submit(text, text, text, text, int, boolean) from public;
grant execute on function public.dev_signup_form(text) to anon, authenticated;
grant execute on function public.dev_signup_submit(text, text, text, text, int, boolean) to anon, authenticated;

-- 4. Primeiro projeto: Rua do Barreiro (Madalena, Vila Nova de Gaia)
insert into public.dev_projects (slug, name, location, slots_total, max_per_investor, buy_in, capital_per_slot, land_plot_id)
select 'rua-do-barreiro', 'Rua do Barreiro', 'Madalena, Vila Nova de Gaia', 13, 3, 75000, 218000,
       (select id from public.land_plots where id = '20d3daa4-5291-4a2f-88cc-3d33133245ff')
on conflict (slug) do nothing;
