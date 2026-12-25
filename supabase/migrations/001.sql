create table snapshot(id int primary key default 1 check(id=1), data jsonb not null, updated_at timestamptz not null default now());
alter table snapshot enable row level security;
create policy read on snapshot for select using (true);
