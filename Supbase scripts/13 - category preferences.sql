begin;

-- =========================================================
-- WALLET CHECK
-- 13 - CATEGORY PREFERENCES
-- =========================================================
--
-- Each user's own icon, colour and hidden setting per category.
-- Shared (built-in) categories belong to every account, so a
-- user's choices are kept here instead of on the category itself.
-- A category without a row uses the app's default look.
--
-- No existing data is changed. Safe to run again.
-- =========================================================


-- =========================================================
-- 1. TABLE
-- =========================================================

create table if not exists public.category_preferences (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    category_id bigint not null
        references public.categories(id)
        on delete cascade,

    -- Bootstrap icon name without the "bi-" prefix.
    icon text,

    color text,

    hidden boolean not null default false,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint category_preferences_icon_valid
        check (icon is null or icon ~ '^[a-z0-9-]{1,60}$'),

    constraint category_preferences_color_valid
        check (color is null or color ~ '^#[0-9A-Fa-f]{6}$'),

    constraint category_preferences_one_per_category
        unique (user_id, category_id)
);

create index if not exists category_preferences_category_idx
on public.category_preferences (category_id);


-- =========================================================
-- 2. AUTOMATIC updated_at
-- =========================================================

create or replace function public.set_category_preference_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists set_category_preferences_updated_at
on public.category_preferences;

create trigger set_category_preferences_updated_at
before update on public.category_preferences
for each row
execute function public.set_category_preference_updated_at();


-- =========================================================
-- 3. ROW LEVEL SECURITY
-- =========================================================

alter table public.category_preferences enable row level security;

drop policy if exists "Users can view their own category preferences"
on public.category_preferences;

create policy "Users can view their own category preferences"
on public.category_preferences
for select
to authenticated
using ((select auth.uid()) = user_id);

-- The category must be shared or owned by the same user.
drop policy if exists "Users can create their own category preferences"
on public.category_preferences;

create policy "Users can create their own category preferences"
on public.category_preferences
for insert
to authenticated
with check (
    (select auth.uid()) = user_id
    and exists (
        select 1
        from public.categories c
        where c.id = category_preferences.category_id
          and (
              c.user_id is null
              or c.user_id = (select auth.uid())
          )
    )
);

drop policy if exists "Users can update their own category preferences"
on public.category_preferences;

create policy "Users can update their own category preferences"
on public.category_preferences
for update
to authenticated
using ((select auth.uid()) = user_id)
with check (
    (select auth.uid()) = user_id
    and exists (
        select 1
        from public.categories c
        where c.id = category_preferences.category_id
          and (
              c.user_id is null
              or c.user_id = (select auth.uid())
          )
    )
);

drop policy if exists "Users can delete their own category preferences"
on public.category_preferences;

create policy "Users can delete their own category preferences"
on public.category_preferences
for delete
to authenticated
using ((select auth.uid()) = user_id);

grant select, insert, update, delete
on public.category_preferences
to authenticated;


commit;
