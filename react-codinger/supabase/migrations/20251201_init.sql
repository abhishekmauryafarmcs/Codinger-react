create table if not exists users (
  id bigserial primary key,
  full_name text not null,
  enrollment_number text unique,
  email text,
  mobile_number text,
  college_name text,
  role text not null check (role in ('student','admin')),
  created_at timestamptz default now()
);

create table if not exists contests (
  id bigserial primary key,
  title text not null,
  description text,
  start_time timestamptz not null,
  end_time timestamptz not null,
  type text default 'private' check (type in ('private','public')),
  allowed_tab_switches integer default 0,
  prevent_copy_paste boolean default false,
  prevent_right_click boolean default false,
  max_submissions integer default 0,
  created_by bigint references users(id)
);

create table if not exists problems (
  id bigserial primary key,
  title text not null,
  description text,
  input_format text,
  output_format text,
  constraints text,
  points integer default 0,
  difficulty text,
  category text,
  problem_type text,
  time_limit integer default 1,
  memory_limit integer default 256,
  created_at timestamptz default now()
);

create table if not exists contest_problems (
  contest_id bigint references contests(id) on delete cascade,
  problem_id bigint references problems(id) on delete cascade,
  primary key (contest_id, problem_id)
);

create table if not exists submissions (
  id bigserial primary key,
  user_id bigint references users(id) on delete set null,
  problem_id bigint references problems(id) on delete set null,
  contest_id bigint references contests(id) on delete set null,
  code text,
  language text,
  status text,
  submitted_at timestamptz default now()
);

create table if not exists test_cases (
  id bigserial primary key,
  problem_id bigint references problems(id) on delete cascade,
  input text,
  expected_output text,
  is_visible boolean default false
);

create index if not exists idx_problems_created_at on problems (created_at desc);
create index if not exists idx_problems_category on problems (category);
create index if not exists idx_problems_difficulty on problems (difficulty);
create index if not exists idx_problems_type on problems (problem_type);
create index if not exists idx_test_cases_problem_id on test_cases (problem_id);
create index if not exists idx_submissions_contest_id on submissions (contest_id);
create index if not exists idx_submissions_user_id on submissions (user_id);
