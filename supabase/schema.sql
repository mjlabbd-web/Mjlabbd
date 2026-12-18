-- MJ LAB BD Studio Database Schema for Supabase (PostgreSQL + Realtime)
-- Run this once in your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Studio Settings Table (single row id = 'site')
create table if not exists public.site_settings (
  id text primary key,
  whatsapp_number text not null default '8801700000000',
  whatsapp_url text not null default 'https://wa.me/8801700000000',
  whatsapp_prefill text not null default 'Hello MJ LAB BD, I would like to discuss a website project from your portfolio.',
  studio_name text not null default 'MJ LAB BD',
  studio_tagline text not null default 'Web Development Studio',
  hero_title text not null default 'Custom websites engineered to launch and grow your business.',
  hero_subtitle text not null default 'We design and build fast, responsive web platforms, e-commerce stores, and turnkey business websites ready for immediate deployment.',
  contact_email text not null default 'freebuysite@gmail.com',
  facebook_url text not null default 'https://facebook.com',
  youtube_url text not null default 'https://youtube.com',
  telegram_url text not null default 'https://t.me',
  linkedin_url text not null default 'https://linkedin.com',
  updated_at timestamptz not null default now()
);

-- 2. Portfolio Projects Table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null,
  price_label text not null,
  delivery_time text not null,
  tech_stack jsonb not null default '[]'::jsonb,
  live_url text not null default '',
  thumbnail_url text not null default '',
  visual_theme text not null default 'cobalt',
  featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Client Inquiries Table
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  contact_info text not null,
  project_type text not null,
  budget text not null,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Server-side Admin Passcode Hash Table (never readable by anon key)
create table if not exists public.admin_config (
  id text primary key,
  passcode_hash text not null,
  updated_at timestamptz not null default now()
);

-- Seed default site settings row
insert into public.site_settings (id)
values ('site')
on conflict (id) do nothing;

-- Enable Row Level Security (RLS)
alter table public.site_settings enable row level security;
alter table public.projects enable row level security;
alter table public.inquiries enable row level security;
alter table public.admin_config enable row level security;

-- Public read access for published portfolio & site settings
drop policy if exists "Public read site_settings" on public.site_settings;
create policy "Public read site_settings"
  on public.site_settings for select
  using (id = 'site');

drop policy if exists "Public read published projects" on public.projects;
create policy "Public read published projects"
  on public.projects for select
  using (is_published = true);

-- Enable Realtime broadcasts for User Panel <-> Admin Panel live sync
alter publication supabase_realtime add table public.site_settings;
alter publication supabase_realtime add table public.projects;
