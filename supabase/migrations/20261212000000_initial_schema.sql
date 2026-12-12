-- mX sZn storefront schema. Run in the Supabase SQL editor or with the Supabase CLI.
-- This migration creates no owner account and contains no credentials.

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (length(trim(title)) between 1 and 120),
  gender text check (gender in ('men', 'women', 'all')),
  description text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 160),
  category text not null check (length(trim(category)) between 1 and 80),
  gender text not null check (gender in ('men', 'women')),
  collection_id uuid references public.collections (id) on delete set null,
  price integer not null check (price > 0),
  description text not null default '',
  color text not null default '',
  sizes text[] not null default '{}',
  is_available boolean not null default false,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  cover_image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null unique,
  alt_text text not null default '',
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 160),
  body text not null default '',
  image_path text,
  href text,
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create index if not exists products_public_catalog_idx on public.products (is_published, is_available, gender, is_featured);
create index if not exists product_images_product_position_idx on public.product_images (product_id, position);
create index if not exists campaigns_active_schedule_idx on public.campaigns (is_active, starts_at, ends_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_store_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles as user_role
    where user_role.user_id = (select auth.uid())
      and user_role.role = 'owner'
  );
$$;

revoke all on function public.is_store_owner() from public;
grant execute on function public.is_store_owner() to authenticated;

 drop trigger if exists collections_set_updated_at on public.collections;
create trigger collections_set_updated_at before update on public.collections
for each row execute function public.set_updated_at();
drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
for each row execute function public.set_updated_at();
drop trigger if exists campaigns_set_updated_at on public.campaigns;
create trigger campaigns_set_updated_at before update on public.campaigns
for each row execute function public.set_updated_at();

alter table public.user_roles enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.campaigns enable row level security;

grant select on public.collections, public.products, public.product_images, public.campaigns to anon, authenticated;
grant select on public.user_roles to authenticated;
grant insert, update, delete on public.collections, public.products, public.product_images, public.campaigns to authenticated;

-- A signed-in user can check their own role. The first owner role is granted manually by the project owner.
drop policy if exists "Users can read their own role" on public.user_roles;
create policy "Users can read their own role" on public.user_roles
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Store owners manage roles" on public.user_roles;
create policy "Store owners manage roles" on public.user_roles
for all to authenticated using (public.is_store_owner()) with check (public.is_store_owner());

drop policy if exists "Published collections are readable" on public.collections;
create policy "Published collections are readable" on public.collections
for select to anon, authenticated using (is_published = true);
drop policy if exists "Store owners manage collections" on public.collections;
create policy "Store owners manage collections" on public.collections
for all to authenticated using (public.is_store_owner()) with check (public.is_store_owner());

drop policy if exists "Published products are readable" on public.products;
create policy "Published products are readable" on public.products
for select to anon, authenticated using (is_published = true);
drop policy if exists "Store owners manage products" on public.products;
create policy "Store owners manage products" on public.products
for all to authenticated using (public.is_store_owner()) with check (public.is_store_owner());

drop policy if exists "Published product gallery metadata is readable" on public.product_images;
create policy "Published product gallery metadata is readable" on public.product_images
for select to anon, authenticated using (
  exists (select 1 from public.products as product
    where product.id = product_id and product.is_published = true)
);
drop policy if exists "Store owners manage product gallery metadata" on public.product_images;
create policy "Store owners manage product gallery metadata" on public.product_images
for all to authenticated using (public.is_store_owner()) with check (public.is_store_owner());

drop policy if exists "Active campaigns are readable" on public.campaigns;
create policy "Active campaigns are readable" on public.campaigns
for select to anon, authenticated using (
  is_active = true
  and (starts_at is null or starts_at <= now())
  and (ends_at is null or ends_at > now())
);
drop policy if exists "Store owners manage campaigns" on public.campaigns;
create policy "Store owners manage campaigns" on public.campaigns
for all to authenticated using (public.is_store_owner()) with check (public.is_store_owner());

-- Private bucket; product files are readable only when linked to a published product.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

drop policy if exists "Published product image files are readable" on storage.objects;
create policy "Published product image files are readable" on storage.objects
for select to anon, authenticated using (
  bucket_id = 'product-images'
  and (
    exists (
      select 1 from public.product_images as image
      join public.products as product on product.id = image.product_id
      where image.storage_path = name and product.is_published = true
    )
    or exists (
      select 1 from public.campaigns as campaign
      where campaign.image_path = name
        and campaign.is_active = true
        and (campaign.starts_at is null or campaign.starts_at <= now())
        and (campaign.ends_at is null or campaign.ends_at > now())
    )
  )
);
drop policy if exists "Store owners manage product image files" on storage.objects;
create policy "Store owners manage product image files" on storage.objects
for all to authenticated using (bucket_id = 'product-images' and public.is_store_owner())
with check (bucket_id = 'product-images' and public.is_store_owner());
