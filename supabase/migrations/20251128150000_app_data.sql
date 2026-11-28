-- Sabaq teacher/student domain state (demo: single-row JSON snapshot; replace with normalized tables later).
create table if not exists public.app_data (
  id text primary key default 'primary',
  payload jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.app_data enable row level security;

create table if not exists public.staff_sessions (
  token text primary key,
  staff_id text not null,
  school_id text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.staff_sessions enable row level security;

create table if not exists public.student_sessions (
  token text primary key,
  student_id text not null,
  school_id text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.student_sessions enable row level security;