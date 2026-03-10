-- ============================================================
-- Barber Shop Booking App - Database Schema
-- ============================================================

-- Profiles (public extension of auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  phone text,
  sms_opt_in boolean default false,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);
-- Admin can read all profiles
create policy "profiles_admin_select" on public.profiles for select using (
  exists (
    select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'is_admin' = 'true'
  )
);

-- Trigger: auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name, phone, sms_opt_in)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'first_name', null),
    coalesce(new.raw_user_meta_data ->> 'last_name', null),
    coalesce(new.raw_user_meta_data ->> 'phone', null),
    coalesce((new.raw_user_meta_data ->> 'sms_opt_in')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Services
-- ============================================================
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  duration_minutes integer not null default 30,
  price_cents integer not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table public.services enable row level security;
-- Everyone can read active services
create policy "services_select_public" on public.services for select using (true);
-- Only admin can manage services
create policy "services_admin_all" on public.services for all using (
  exists (
    select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'is_admin' = 'true'
  )
);

-- Seed with sample services
insert into public.services (name, description, duration_minutes, price_cents, is_active)
values
  ('Classic Haircut', 'Scissor and clipper cut, styled to your preference', 30, 3500, true),
  ('Fade & Taper', 'Clean skin fade or taper with precision edges', 45, 4000, true),
  ('Beard Trim & Shape', 'Professional beard sculpting and clean lines', 30, 2500, true),
  ('Hot Towel Shave', 'Traditional straight razor shave with hot towel treatment', 45, 4500, true),
  ('Cut & Beard Combo', 'Full haircut plus beard trim and styling', 60, 6000, true)
on conflict (name) do nothing;

-- ============================================================
-- Availability Rules (weekly recurring)
-- ============================================================
create table if not exists public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_active boolean default true,
  unique(day_of_week)
);

alter table public.availability_rules enable row level security;
create policy "availability_rules_select_public" on public.availability_rules for select using (true);
create policy "availability_rules_admin_all" on public.availability_rules for all using (
  exists (
    select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'is_admin' = 'true'
  )
);

-- Default schedule: Mon-Sat 9am-6pm
insert into public.availability_rules (day_of_week, start_time, end_time, is_active)
values
  (1, '09:00', '18:00', true),
  (2, '09:00', '18:00', true),
  (3, '09:00', '18:00', true),
  (4, '09:00', '18:00', true),
  (5, '09:00', '18:00', true),
  (6, '09:00', '16:00', true)
on conflict (day_of_week) do nothing;

-- ============================================================
-- Availability Overrides (specific date exceptions)
-- ============================================================
create table if not exists public.availability_overrides (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  is_available boolean default false,
  custom_start time,
  custom_end time,
  note text,
  created_at timestamptz default now()
);

alter table public.availability_overrides enable row level security;
create policy "availability_overrides_select_public" on public.availability_overrides for select using (true);
create policy "availability_overrides_admin_all" on public.availability_overrides for all using (
  exists (
    select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'is_admin' = 'true'
  )
);

-- ============================================================
-- Appointments
-- ============================================================
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service_id uuid not null references public.services(id),
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'completed', 'cancelled')),
  stripe_payment_intent_id text,
  hold_amount_cents integer default 100,
  service_amount_cents integer not null,
  notes text,
  created_at timestamptz default now()
);

alter table public.appointments enable row level security;
create policy "appointments_select_own" on public.appointments for select using (auth.uid() = user_id);
create policy "appointments_insert_own" on public.appointments for insert with check (auth.uid() = user_id);
create policy "appointments_update_own" on public.appointments for update using (auth.uid() = user_id);
-- Admin can do everything
create policy "appointments_admin_all" on public.appointments for all using (
  exists (
    select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'is_admin' = 'true'
  )
);

-- ============================================================
-- Notification Logs
-- ============================================================
create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  message text not null,
  phone text,
  status text default 'sent',
  sent_at timestamptz default now()
);

alter table public.notification_logs enable row level security;
create policy "notification_logs_admin_all" on public.notification_logs for all using (
  exists (
    select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'is_admin' = 'true'
  )
);
