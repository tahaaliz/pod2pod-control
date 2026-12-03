-- POD2POD CONTROL database schema
-- Run this whole script in Supabase Dashboard > SQL Editor.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text not null,
  name text not null,
  category text not null default '',
  price numeric(14,0) not null default 0 check (price >= 0),
  quantity integer not null default 0 check (quantity >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, code)
);

alter table public.products enable row level security;

drop policy if exists "Users can view their own products" on public.products;
create policy "Users can view their own products"
on public.products for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own products" on public.products;
create policy "Users can insert their own products"
on public.products for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own products" on public.products;
create policy "Users can update their own products"
on public.products for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own products" on public.products;
create policy "Users can delete their own products"
on public.products for delete to authenticated
using (auth.uid() = user_id);

create index if not exists products_user_code_idx on public.products(user_id, code);
create index if not exists products_user_name_idx on public.products(user_id, name);

-- Never expose the service_role key in this website.
