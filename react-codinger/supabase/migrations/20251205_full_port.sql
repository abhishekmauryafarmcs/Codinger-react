-- Supabase migration generated from PHP MySQL schema (full sync)
-- Run via `supabase db reset` or `supabase migration up` to rebuild the managed Postgres
-- NOTE: Adjust sequences or UUIDs as needed if Supabase uses different defaults

set search_path = public;

create table if not exists admins (
  id bigserial primary key,
  username text not null unique,
  full_name text not null,
  email text not null unique,
  password text not null,
  created_at timestamptz default now()
);

insert into admins (username, full_name, email, password)
select 'admin', 'System Administrator', 'admin@codinger.com', '$2y$10$2nXK0A5Xr6wzuvUyt/V9wOqMqBSKMc3VkOITkkpFmS6r30YIOCwRe'
where not exists (select 1 from admins where username = 'admin');

create table if not exists users (
  id bigserial primary key,
  enrollment_number text unique,
  full_name text not null,
  college_name text not null,
  mobile_number text not null,
  email text unique,
  password text not null,
  created_at timestamptz default now()
);

create table if not exists user_sessions (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  role text not null check (role in ('student','admin')),
  session_id text not null,
  ip_address text not null,
  user_agent text not null,
  last_activity timestamptz default now(),
  created_at timestamptz default now(),
  unique (user_id, role, session_id)
);

create index if not exists idx_user_sessions_user_role on user_sessions (user_id, role);

create table if not exists contests (
  id bigserial primary key,
  title text not null,
  description text,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text default 'upcoming' check (status in ('upcoming','ongoing','completed')),
  type text default 'public' check (type in ('public','private')),
  created_by bigint references admins(id) on delete set null,
  allowed_tab_switches integer default 0,
  prevent_copy_paste boolean default false,
  prevent_right_click boolean default false,
  max_submissions integer default 0,
  results_published boolean default false,
  created_at timestamptz default now()
);

create index if not exists idx_contests_status on contests(status);
create index if not exists idx_contests_type on contests(type);
create index if not exists idx_contests_created_at on contests(created_at desc);

create table if not exists contest_enrollments (
  id bigserial primary key,
  contest_id bigint not null references contests(id) on delete cascade,
  enrollment_number text not null,
  created_at timestamptz default now(),
  unique (contest_id, enrollment_number)
);

create table if not exists problems (
  id bigserial primary key,
  contest_id bigint references contests(id) on delete cascade,
  title text not null,
  description text,
  input_format text,
  output_format text,
  constraints text,
  sample_input text,
  sample_output text,
  points integer default 0,
  difficulty text default 'medium' check (difficulty in ('easy','medium','hard')),
  category text,
  problem_type text default 'algorithm',
  time_limit integer default 1,
  memory_limit integer default 256,
  created_by bigint references admins(id) on delete set null,
  created_at timestamptz default now()
);

create index if not exists idx_problems_category on problems(category);
create index if not exists idx_problems_difficulty on problems(difficulty);
create index if not exists idx_problems_type on problems(problem_type);
create index if not exists idx_problems_created_at on problems(created_at desc);

create table if not exists contest_problems (
  contest_id bigint references contests(id) on delete cascade,
  problem_id bigint references problems(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (contest_id, problem_id)
);

create table if not exists test_cases (
  id bigserial primary key,
  problem_id bigint not null references problems(id) on delete cascade,
  input text not null,
  expected_output text not null,
  is_visible boolean default true,
  created_at timestamptz default now()
);

create index if not exists idx_test_cases_problem_id on test_cases(problem_id);

create table if not exists submissions (
  id bigserial primary key,
  user_id bigint references users(id) on delete set null,
  problem_id bigint references problems(id) on delete set null,
  contest_id bigint references contests(id) on delete set null,
  code text,
  language text,
  status text not null,
  test_cases_passed integer default 0,
  total_test_cases integer default 0,
  score numeric default 0,
  submitted_at timestamptz default now()
);

create index if not exists idx_submissions_user_problem on submissions(user_id, problem_id);
create index if not exists idx_submissions_problem_status on submissions(problem_id, status);
create index if not exists idx_submissions_submitted_at on submissions(submitted_at);
create index if not exists idx_submissions_contest on submissions(contest_id);

create table if not exists contest_violations (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  contest_id bigint not null references contests(id) on delete cascade,
  violation_type text not null,
  created_at timestamptz default now()
);

create index if not exists idx_violations_user_contest on contest_violations(user_id, contest_id);

create table if not exists contest_exits (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  contest_id bigint not null references contests(id) on delete cascade,
  exit_time timestamptz not null default now(),
  reason text default 'manual_exit',
  is_permanent boolean default false,
  unique (user_id, contest_id)
);

create index if not exists idx_contest_exits_user_contest on contest_exits(user_id, contest_id);

create table if not exists problem_access_logs (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  problem_id bigint not null references problems(id) on delete cascade,
  contest_id bigint not null references contests(id) on delete cascade,
  access_time timestamptz default now(),
  access_count integer default 1,
  last_access timestamptz default now(),
  unique (user_id, problem_id, contest_id)
);

create index if not exists idx_logs_user_problem on problem_access_logs(user_id, problem_id);
create index if not exists idx_logs_contest_problem on problem_access_logs(contest_id, problem_id);
