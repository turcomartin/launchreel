create extension if not exists pgcrypto;

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  is_admin boolean not null default false,
  blocked boolean not null default false,
  -- null = the default quota (FREE_REELS_PER_USER)
  free_reels integer,
  accepted_terms_at timestamptz,
  created_at timestamptz not null default now()
);

-- Magic links and sessions. Only the SHA-256 of each token is stored.
create table login_tokens (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  next_path text,
  expires_at timestamptz not null,
  used_at timestamptz
);
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  url text not null,
  state text not null default 'queued',
  error text,
  ip_hash text,
  -- set when the job goes into the queue (after the customer confirms the email)
  enqueued_at timestamptz,
  brand text,
  card_choice text check (card_choice in ('A', 'B')),
  choice_words text,
  chosen_at timestamptz,
  spec jsonb,
  shot_list text,
  fixes jsonb,
  video_key text,
  agent_engine text,
  cost_usd numeric(10, 4) not null default 0,
  agent_seconds numeric(10, 1) not null default 0,
  render_seconds numeric(10, 1) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  files_deleted_at timestamptz
);
create index jobs_user on jobs (user_id, created_at desc);
create index jobs_state on jobs (state, updated_at);
create index jobs_ip on jobs (ip_hash, created_at);

create table job_events (
  id bigserial primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  at timestamptz not null default now(),
  state text not null,
  message text not null,
  data jsonb
);
create index job_events_job on job_events (job_id, id);

create table cards (
  job_id uuid not null references jobs(id) on delete cascade,
  id text not null check (id in ('A', 'B')),
  title text not null,
  body jsonb not null,
  primary key (job_id, id)
);

create table assets (
  id bigserial primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  kind text not null,
  key text not null,
  created_at timestamptz not null default now()
);
create index assets_job on assets (job_id);

-- Email outbox. Without SMTP settings, emails stay here (the dev pages show them).
create table emails (
  id bigserial primary key,
  to_email text not null,
  kind text not null,
  subject text not null,
  body text not null,
  job_id uuid references jobs(id) on delete set null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);
