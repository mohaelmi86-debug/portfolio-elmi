-- PORFOLIO CRM schema baseline, made idempotent so it can also repair a fresh
-- deployment without replacing existing production rows.
create table if not exists public.contact_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (char_length(trim(email)) between 5 and 254),
  organization text,
  request_type text not null check (request_type in ('devis','partenariat','investissement','collaboration','autre')),
  service_slug text,
  project_slug text,
  budget_range text,
  timeline text,
  message text not null check (char_length(trim(message)) between 10 and 5000),
  consent_at timestamptz not null,
  status text not null default 'new' check (status in ('new','in_progress','qualified','closed','spam')),
  source text not null default 'portfolio',
  assigned_to uuid,
  internal_notes text,
  pipeline_stage text not null default 'new' check (pipeline_stage in ('new','contacted','qualified','proposal','won','lost')),
  next_action text,
  next_action_at timestamptz,
  estimated_amount numeric not null default 0,
  proposal_amount numeric not null default 0,
  signed_amount numeric not null default 0
);
alter table public.contact_leads add column if not exists pipeline_stage text not null default 'new';
alter table public.contact_leads add column if not exists next_action text;
alter table public.contact_leads add column if not exists next_action_at timestamptz;
alter table public.contact_leads add column if not exists estimated_amount numeric not null default 0;
alter table public.contact_leads add column if not exists proposal_amount numeric not null default 0;
alter table public.contact_leads add column if not exists signed_amount numeric not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='contact_leads_pipeline_stage_check' and conrelid='public.contact_leads'::regclass) then
    alter table public.contact_leads add constraint contact_leads_pipeline_stage_check
      check (pipeline_stage in ('new','contacted','qualified','proposal','won','lost'));
  end if;
end $$;

create table if not exists public.crm_activity_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.contact_leads(id) on delete cascade,
  actor_email text not null,
  action text not null,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_clients (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid unique references public.contact_leads(id) on delete set null,
  name text not null,
  email text,
  organization text,
  phone text,
  notes text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crm_interactions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.crm_clients(id) on delete cascade,
  interaction_type text not null check (interaction_type in ('call','email','meeting','note','other')),
  title text not null check (char_length(title) between 1 and 255),
  details text check (details is null or char_length(details) <= 5000),
  occurred_at timestamptz not null default now(),
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.crm_clients(id) on delete cascade,
  document_type text not null check (document_type in ('quote','invoice')),
  reference text not null check (char_length(reference) between 1 and 80),
  title text not null check (char_length(title) between 1 and 255),
  amount numeric not null check (amount >= 0 and amount <= 1000000000),
  status text not null default 'draft' check (status in ('draft','sent','accepted','paid','overdue','cancelled')),
  issue_date date not null default current_date,
  due_date date,
  notes text check (notes is null or char_length(notes) <= 5000),
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (document_type, reference)
);

create table if not exists public.crm_payments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.crm_documents(id) on delete cascade,
  amount numeric not null check (amount > 0 and amount <= 1000000000),
  payment_date date not null default current_date,
  payment_method text not null check (payment_method in ('transfer','card','cash','check','sepa','paypal','other')),
  reference text check (reference is null or char_length(reference) <= 255),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists contact_leads_created_at_idx on public.contact_leads (created_at desc);
create index if not exists contact_leads_status_created_idx on public.contact_leads (status, created_at desc);
create index if not exists crm_activity_history_lead_created_idx on public.crm_activity_history (lead_id, created_at desc);
create index if not exists crm_clients_email_idx on public.crm_clients (lower(email));
create index if not exists crm_clients_name_idx on public.crm_clients (name);
create index if not exists crm_documents_client_date_idx on public.crm_documents (client_id, issue_date desc);
create index if not exists crm_interactions_client_time_idx on public.crm_interactions (client_id, occurred_at desc);
create index if not exists crm_payments_document_date_idx on public.crm_payments (document_id, payment_date desc);

alter table public.contact_leads enable row level security;
alter table public.crm_activity_history enable row level security;
alter table public.crm_clients enable row level security;
alter table public.crm_interactions enable row level security;
alter table public.crm_documents enable row level security;
alter table public.crm_payments enable row level security;

revoke all privileges on table
  public.contact_leads, public.crm_activity_history, public.crm_clients,
  public.crm_interactions, public.crm_documents, public.crm_payments
from anon, authenticated;

grant all privileges on table
  public.contact_leads, public.crm_activity_history, public.crm_clients,
  public.crm_interactions, public.crm_documents, public.crm_payments
to service_role;
