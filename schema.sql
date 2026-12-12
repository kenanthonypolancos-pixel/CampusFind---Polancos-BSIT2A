create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  type text not null check (type in ('lost', 'found')),
  location text not null,
  event_date date not null,
  image_url text,
  status text not null default 'open' check (status in ('open', 'returned')),
  created_at timestamptz not null default now()
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  proof_details text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index items_created_at_idx on public.items (created_at desc);
create index items_type_status_idx on public.items (type, status);
create index claims_item_id_idx on public.claims (item_id);
create index claims_user_id_idx on public.claims (user_id);
create index comments_item_id_created_at_idx
  on public.comments (item_id, created_at);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Student'
    )
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  delete from auth.users where id = (select auth.uid());
  if not found then
    raise exception 'User account not found';
  end if;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.claims enable row level security;
alter table public.comments enable row level security;

revoke all on public.profiles, public.items, public.claims, public.comments
  from anon, authenticated;

create policy "Profiles are publicly readable"
  on public.profiles for select to anon, authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Items are publicly readable"
  on public.items for select to anon, authenticated
  using (true);

create policy "Users can create their own items"
  on public.items for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Owners and admins can update items"
  on public.items for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Owners and admins can delete items"
  on public.items for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Claimants, item owners, and admins can read claims"
  on public.claims for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_admin())
    or exists (
      select 1 from public.items
      where items.id = claims.item_id
        and items.user_id = (select auth.uid())
    )
  );

create policy "Users can claim open items they do not own"
  on public.claims for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.items
      where items.id = claims.item_id
        and items.user_id <> (select auth.uid())
        and items.status = 'open'
    )
  );

create policy "Item owners and admins can decide claims"
  on public.claims for update to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.items
      where items.id = claims.item_id
        and items.user_id = (select auth.uid())
    )
  )
  with check (
    (select public.is_admin())
    or exists (
      select 1 from public.items
      where items.id = claims.item_id
        and items.user_id = (select auth.uid())
    )
  );

create policy "Claimants can cancel their own claims"
  on public.claims for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Comments are publicly readable"
  on public.comments for select to anon, authenticated
  using (true);

create policy "Users can create their own comments"
  on public.comments for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own comments"
  on public.comments for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Authors and admins can delete comments"
  on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

grant select on public.profiles, public.items, public.comments
  to anon, authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select, insert, delete on public.items to authenticated;
grant update (title, description, type, location, event_date, image_url, status)
  on public.items to authenticated;
grant select, insert, delete on public.claims to authenticated;
grant update (status) on public.claims to authenticated;
grant select, insert, delete on public.comments to authenticated;
grant update (content) on public.comments to authenticated;

insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do update set public = excluded.public;

create policy "Item images are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'item-images');

create policy "Users can upload their own item images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Owners and admins can update item images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'item-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  )
  with check (
    bucket_id = 'item-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );

create policy "Owners and admins can delete item images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'item-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );
