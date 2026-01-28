-- Create a table for public profiles (optional, but good practice)
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  updated_at timestamp with time zone,
  
  constraint username_length check (char_length(username) >= 3)
);
-- Set up Row Level Security (RLS)
alter table profiles enable row level security;
create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);
create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- Create search_history table
create table search_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  origin text not null,
  destination text not null,
  departure_date date not null,
  return_date date,
  search_params jsonb, -- Store full params for re-running
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS for search_history
alter table search_history enable row level security;

create policy "Users can view their own search history." on search_history
  for select using (auth.uid() = user_id);

create policy "Users can insert their own search history." on search_history
  for insert with check (auth.uid() = user_id);

-- Optional: Index for faster queries
create index search_history_user_id_idx on search_history (user_id);
create index search_history_created_at_idx on search_history (created_at desc);
