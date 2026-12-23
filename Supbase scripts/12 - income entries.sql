begin;

-- =========================================================
-- WALLET CHECK
-- 12 - INCOME ENTRIES
-- =========================================================
--
-- Lets a month's income be made of several entries (salary,
-- freelance, bonus...) instead of one overwritten figure.
--
-- Existing data: every monthly_incomes row above zero is copied
-- into one entry. Its received_date is left NULL because the real
-- date was never recorded. monthly_incomes itself is NOT changed
-- or deleted, so it remains as a backup.
--
-- WHEN TO RUN: immediately before publishing the new version of
-- the site. The old version keeps writing to monthly_incomes, and
-- income saved there after this script runs is not copied.
--
-- Safe to run again: a month is only copied when that user has no
-- entries for it yet. (If you deliberately deleted every entry of
-- an old month, running this again would copy that month back.)
-- =========================================================


-- =========================================================
-- 1. TABLE
-- =========================================================

create table if not exists public.income_entries (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    -- Which budget month the money counts toward.
    budget_month date not null,

    amount numeric(12, 2) not null,

    source text not null,

    -- When it arrived. NULL for copied monthly totals.
    received_date date,

    description text,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint income_entries_amount_positive
        check (amount > 0),

    constraint income_entries_month_first_day
        check (budget_month = date_trunc('month', budget_month)::date),

    constraint income_entries_source_valid
        check (length(trim(source)) between 1 and 50),

    constraint income_entries_description_length
        check (description is null or length(description) <= 500)
);

create index if not exists income_entries_user_month_idx
on public.income_entries (user_id, budget_month);


-- =========================================================
-- 2. AUTOMATIC updated_at
-- =========================================================

create or replace function public.set_income_entry_updated_at()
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

drop trigger if exists set_income_entries_updated_at
on public.income_entries;

create trigger set_income_entries_updated_at
before update on public.income_entries
for each row
execute function public.set_income_entry_updated_at();


-- =========================================================
-- 3. ROW LEVEL SECURITY
-- =========================================================

alter table public.income_entries enable row level security;

drop policy if exists "Users can view their own income entries"
on public.income_entries;

create policy "Users can view their own income entries"
on public.income_entries
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own income entries"
on public.income_entries;

create policy "Users can create their own income entries"
on public.income_entries
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own income entries"
on public.income_entries;

create policy "Users can update their own income entries"
on public.income_entries
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own income entries"
on public.income_entries;

create policy "Users can delete their own income entries"
on public.income_entries
for delete
to authenticated
using ((select auth.uid()) = user_id);

grant select, insert, update, delete
on public.income_entries
to authenticated;


-- =========================================================
-- 4. COPY EXISTING MONTHLY INCOME
-- =========================================================

insert into public.income_entries
    (user_id, budget_month, amount, source, received_date, description)
select
    mi.user_id,
    mi.month,
    mi.amount,
    'Other income',
    null,
    'Imported monthly income'
from public.monthly_incomes mi
where mi.amount > 0
  and not exists (
      select 1
      from public.income_entries ie
      where ie.user_id = mi.user_id
        and ie.budget_month = mi.month
  );


commit;


-- =========================================================
-- 5. CHECK
-- =========================================================
-- Compares every month's total before and after. This should
-- return no rows right after the first run.

select
    mi.user_id,
    mi.month,
    mi.amount as old_total,
    coalesce(sum(ie.amount), 0) as new_total
from public.monthly_incomes mi
left join public.income_entries ie
    on ie.user_id = mi.user_id
   and ie.budget_month = mi.month
group by mi.user_id, mi.month, mi.amount
having mi.amount <> coalesce(sum(ie.amount), 0);
