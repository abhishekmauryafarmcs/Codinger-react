create table if not exists contest_participants (
  id bigserial primary key,
  contest_id bigint references contests(id) on delete cascade,
  user_id bigint references users(id) on delete cascade,
  enrollment_number text,
  created_at timestamptz default now(),
  unique (contest_id, user_id)
);

alter table contests
  drop constraint if exists contests_time_check;

alter table contests
  add constraint contests_time_check check (end_time > start_time);
