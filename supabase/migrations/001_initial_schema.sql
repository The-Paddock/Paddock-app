-- ============================================================
-- The Paddock — Initial Database Schema
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- MEMBERS
-- ============================================================
create table if not exists members (
  id uuid references auth.users primary key,
  full_name text not null,
  email text not null,
  phone text,
  membership_type text check (membership_type in ('storage', 'social')),
  membership_status text check (membership_status in ('active', 'inactive', 'pending', 'founding')),
  role text check (role in ('member_storage', 'member_social', 'admin')) default 'member_social',
  is_founding_member boolean default false,
  stripe_customer_id text,
  monthly_rate numeric(10,2),
  entry_fee_paid boolean default false,
  avatar_url text,
  bio text,
  joined_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Row Level Security
alter table members enable row level security;

create policy "Members can view their own profile"
  on members for select
  using (auth.uid() = id);

create policy "Members can update their own profile"
  on members for update
  using (auth.uid() = id);

create policy "Admins can view all members"
  on members for select
  using (
    exists (
      select 1 from members m
      where m.id = auth.uid() and m.role = 'admin'
    )
  );

create policy "Admins can update all members"
  on members for update
  using (
    exists (
      select 1 from members m
      where m.id = auth.uid() and m.role = 'admin'
    )
  );

-- ============================================================
-- VEHICLES (storage members only)
-- ============================================================
create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  year int,
  make text,
  model text,
  color text,
  license_plate text,
  vin text,
  bay_number text,
  storage_status text check (storage_status in ('in_storage', 'out', 'in_service')) default 'in_storage',
  photo_url text,
  notes text,
  created_at timestamptz default now()
);

alter table vehicles enable row level security;

create policy "Members can view their own vehicles"
  on vehicles for select
  using (member_id = auth.uid());

create policy "Members can insert their own vehicles"
  on vehicles for insert
  with check (member_id = auth.uid());

create policy "Members can update their own vehicles"
  on vehicles for update
  using (member_id = auth.uid());

create policy "Admins can view all vehicles"
  on vehicles for select
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

create policy "Admins can update all vehicles"
  on vehicles for update
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

-- ============================================================
-- EVENTS
-- ============================================================
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date timestamptz not null,
  location text,
  capacity int,
  is_members_only boolean default true,
  is_ticketed boolean default false,
  ticket_price numeric(10,2),
  cover_image_url text,
  created_by uuid references members(id),
  created_at timestamptz default now()
);

alter table events enable row level security;

create policy "All authenticated users can view events"
  on events for select
  using (auth.role() = 'authenticated');

create policy "Admins can manage events"
  on events for all
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

-- ============================================================
-- EVENT RSVPs
-- ============================================================
create table if not exists event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade,
  member_id uuid references members(id) on delete cascade,
  status text check (status in ('attending', 'waitlist', 'cancelled')) default 'attending',
  created_at timestamptz default now(),
  unique(event_id, member_id)
);

alter table event_rsvps enable row level security;

create policy "Members can view their own RSVPs"
  on event_rsvps for select
  using (member_id = auth.uid());

create policy "Members can create RSVPs"
  on event_rsvps for insert
  with check (member_id = auth.uid());

create policy "Members can update their own RSVPs"
  on event_rsvps for update
  using (member_id = auth.uid());

create policy "Admins can view all RSVPs"
  on event_rsvps for select
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

-- ============================================================
-- SERVICE REQUESTS
-- ============================================================
create table if not exists service_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  vehicle_id uuid references vehicles(id),
  service_type text not null,
  requested_date date,
  notes text,
  status text check (status in ('pending', 'scheduled', 'in_progress', 'completed', 'cancelled')) default 'pending',
  admin_notes text,
  created_at timestamptz default now()
);

alter table service_requests enable row level security;

create policy "Members can view their own service requests"
  on service_requests for select
  using (member_id = auth.uid());

create policy "Members can create service requests"
  on service_requests for insert
  with check (member_id = auth.uid());

create policy "Admins can view all service requests"
  on service_requests for select
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

create policy "Admins can update all service requests"
  on service_requests for update
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

-- ============================================================
-- ANNOUNCEMENTS
-- ============================================================
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text check (audience in ('all', 'storage', 'social')) default 'all',
  is_pinned boolean default false,
  created_by uuid references members(id),
  created_at timestamptz default now()
);

alter table announcements enable row level security;

create policy "All authenticated users can view announcements"
  on announcements for select
  using (auth.role() = 'authenticated');

create policy "Admins can manage announcements"
  on announcements for all
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

-- ============================================================
-- PAYMENTS
-- ============================================================
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id),
  stripe_payment_intent_id text,
  amount numeric(10,2),
  payment_type text check (payment_type in ('monthly_dues', 'entry_fee', 'event_ticket', 'other')),
  status text check (status in ('succeeded', 'pending', 'failed')),
  paid_at timestamptz,
  created_at timestamptz default now()
);

alter table payments enable row level security;

create policy "Members can view their own payments"
  on payments for select
  using (member_id = auth.uid());

create policy "Admins can view all payments"
  on payments for select
  using (
    exists (select 1 from members where id = auth.uid() and role = 'admin')
  );

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-create member profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.members (id, full_name, email, membership_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'New Member'),
    new.email,
    'pending'
  );
  return new;
end;
$$;

-- Trigger on auth.users insert
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
