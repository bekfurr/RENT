-- ====================================================================
-- RENT CAR DATABASE SCHEMA
-- Copy and paste this script into your Supabase SQL Editor (https://database.supabase.com)
-- ====================================================================

-- 1. Create Profiles Table (extends Supabase Auth users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  role text not null check (role in ('renter', 'lister')),
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Profiles
alter table public.profiles enable row level security;

-- Policies for Profiles
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);


-- 2. Create Cars Table
create table if not exists public.cars (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  make text not null,
  model text not null,
  year integer not null,
  price_per_day numeric not null,
  transmission text not null check (transmission in ('Automatic', 'Manual')),
  fuel_type text not null check (fuel_type in ('Petrol', 'Diesel', 'Electric', 'Hybrid')),
  seats integer not null,
  image_url text not null,
  specs text,
  status text default 'available' not null check (status in ('available', 'rented')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Cars
alter table public.cars enable row level security;

-- Policies for Cars
create policy "Cars are viewable by everyone" on public.cars
  for select using (true);

create policy "Listers can insert their own cars" on public.cars
  for insert with check (
    auth.uid() = owner_id 
    and exists (
      select 1 from public.profiles 
      where id = auth.uid() and role = 'lister'
    )
  );

create policy "Owners can update their own cars" on public.cars
  for update using (auth.uid() = owner_id);

create policy "Owners can delete their own cars" on public.cars
  for delete using (auth.uid() = owner_id);


-- 3. Create Bookings Table
create table if not exists public.bookings (
  id uuid default gen_random_uuid() primary key,
  car_id uuid references public.cars(id) on delete cascade not null,
  renter_id uuid references public.profiles(id) on delete cascade not null,
  start_date date not null,
  end_date date not null,
  total_price numeric not null,
  status text default 'pending' not null check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Bookings
alter table public.bookings enable row level security;

-- Policies for Bookings
create policy "Users can view bookings they are involved in" on public.bookings
  for select using (
    auth.uid() = renter_id 
    or auth.uid() = (select owner_id from public.cars where id = car_id)
  );

create policy "Renters can create bookings" on public.bookings
  for insert with check (
    auth.uid() = renter_id
    and exists (
      select 1 from public.profiles 
      where id = auth.uid() and role = 'renter'
    )
  );

create policy "Involved parties can update bookings" on public.bookings
  for update using (
    auth.uid() = renter_id 
    or auth.uid() = (select owner_id from public.cars where id = car_id)
  );


-- 4. Create Messages Table (Chat)
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  receiver_id uuid references public.profiles(id) on delete cascade not null,
  car_id uuid references public.cars(id) on delete set null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Messages
alter table public.messages enable row level security;

-- Policies for Messages
create policy "Users can view their own messages" on public.messages
  for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send messages" on public.messages
  for insert with check (auth.uid() = sender_id);
