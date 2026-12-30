create table public.balls (
  id text primary key check (length(id) <= 20),
  x real not null check (x between 0 and 1200),
  y real not null check (y between 0 and 600),
  radius real not null check (radius between 1 and 60),
  below text check (length(below) <= 20),
  updated_at timestamptz not null default now()
);

alter table public.balls enable row level security;

grant select, insert, update, delete on public.balls to anon;

create policy "누구나 보기" on public.balls for select to anon using (true);
create policy "누구나 만들기" on public.balls for insert to anon with check (true);
create policy "누구나 옮기기" on public.balls for update to anon using (true) with check (true);
create policy "누구나 부수기" on public.balls for delete to anon using (true);
