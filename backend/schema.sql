-- ============================================================
-- CampusAI — Supabase Schema
-- Run this in Supabase SQL Editor → New Query
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  college text,
  current_semester int default 1,
  onboarding_complete boolean default false,
  expo_push_token text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- SUBJECTS
-- ============================================================
create table public.subjects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  semester int not null default 1,
  code text not null,           -- e.g. "CS301"
  name text not null,           -- e.g. "Data Structures"
  short_name text not null,     -- e.g. "DS"
  color text not null default '#7c5cfc',  -- hex color
  credits int,
  slot_info text,               -- e.g. "MON-9AM, WED-11AM"
  file_count int default 0,
  created_at timestamptz default now()
);

-- ============================================================
-- FILES
-- ============================================================
create type file_type_enum as enum (
  'notes', 'assignment', 'lab', 'question_paper', 'notice', 'other'
);

create table public.files (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_code text,
  original_name text not null,
  display_name text not null,
  file_type file_type_enum default 'other',
  mime_type text,
  storage_path text not null,    -- path in Supabase Storage
  file_size_bytes bigint,
  extracted_text text,           -- first 4000 chars of content
  summary text,                  -- Claude one-liner
  confidence float default 0.0,  -- Claude confidence 0-1
  needs_review boolean default false,
  thumbnail_path text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Update subject file_count automatically
create or replace function update_subject_file_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' and NEW.subject_id is not null then
    update public.subjects set file_count = file_count + 1 where id = NEW.subject_id;
  elsif TG_OP = 'DELETE' and OLD.subject_id is not null then
    update public.subjects set file_count = file_count - 1 where id = OLD.subject_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create trigger on_file_change
  after insert or delete on public.files
  for each row execute function update_subject_file_count();

-- ============================================================
-- DEADLINES
-- ============================================================
create table public.deadlines (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  file_id uuid references public.files(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_code text,
  label text not null,           -- e.g. "Assignment 3 submission"
  due_date date not null,
  due_time time default '23:59:00',
  is_completed boolean default false,
  notified_24h boolean default false,
  notified_2h boolean default false,
  is_manual boolean default false,  -- true = user added manually
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Profiles
alter table public.profiles enable row level security;
create policy "Users can read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Subjects
alter table public.subjects enable row level security;
create policy "Users manage own subjects" on public.subjects
  for all using (auth.uid() = user_id);

-- Files
alter table public.files enable row level security;
create policy "Users manage own files" on public.files
  for all using (auth.uid() = user_id);

-- Deadlines
alter table public.deadlines enable row level security;
create policy "Users manage own deadlines" on public.deadlines
  for all using (auth.uid() = user_id);

-- ============================================================
-- STORAGE BUCKET
-- ============================================================
-- Run this too (or do it in Supabase Dashboard → Storage → New Bucket)
insert into storage.buckets (id, name, public)
values ('campusai-files', 'campusai-files', false)
on conflict do nothing;

-- Storage policy: users can only access their own files
create policy "Users access own storage files" on storage.objects
  for all using (
    bucket_id = 'campusai-files' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================================
-- INDEXES
-- ============================================================
create index idx_files_user_id on public.files(user_id);
create index idx_files_subject_id on public.files(subject_id);
create index idx_files_created_at on public.files(created_at desc);
create index idx_deadlines_user_due on public.deadlines(user_id, due_date);
create index idx_subjects_user_id on public.subjects(user_id);

-- Full-text search on files
alter table public.files add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(display_name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(extracted_text, '')), 'C')
  ) stored;
create index idx_files_search on public.files using gin(search_vector);
