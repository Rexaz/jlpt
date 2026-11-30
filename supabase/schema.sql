-- ตารางเก็บความคืบหน้าของ JLPT N2 Hub: หนึ่งแถวต่อผู้ใช้ (ทั้งก้อนเป็น jsonb)
-- รันทั้งไฟล์ใน Supabase → SQL Editor

create table if not exists public.hub_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  rev        integer not null default 1,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  constraint hub_state_data_size check (octet_length(data::text) < 500000)
);

alter table public.hub_state enable row level security;

-- ผู้ใช้เห็นและแก้ได้เฉพาะแถวของตัวเอง (auth.uid() มาจากโทเคนล็อกอิน ปลอมไม่ได้)
drop policy if exists "hub_state select own" on public.hub_state;
create policy "hub_state select own" on public.hub_state
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "hub_state insert own" on public.hub_state;
create policy "hub_state insert own" on public.hub_state
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "hub_state update own" on public.hub_state;
create policy "hub_state update own" on public.hub_state
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ไม่มี policy ลบ: ผู้ใช้ลบแถวผ่านเว็บไม่ได้ (anon ไม่มีสิทธิ์ใดเลย)
revoke all on public.hub_state from anon;
grant select, insert, update on public.hub_state to authenticated;
