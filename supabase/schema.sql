-- Run once in Supabase: SQL Editor → New query → paste → Run.
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  company text not null,
  answers jsonb not null,
  score int not null,
  band text not null,
  deadline_risk text not null,
  paid boolean not null default false,
  stripe_session_id text,
  source text,
  consent_marketing boolean not null default false
);

create index if not exists assessments_email_idx on public.assessments (email);
create index if not exists assessments_created_idx on public.assessments (created_at desc);

-- Lock the table down: the app only talks to it from the server with the service role key,
-- so no public (anon) access is needed at all.
alter table public.assessments enable row level security;
