-- ============================================================================
-- CASHUAL — Personal Finance Manager
-- Supabase schema: tables, RLS, storage, RPC, triggers, seed categories
-- Run this file top-to-bottom in: Supabase Dashboard → SQL Editor → New query
-- Safe to re-run (idempotent: if not exists / drop policy if exists).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null default '',
  avatar_url    text,
  currency      text not null default 'IDR',
  timezone      text not null default 'Asia/Jakarta',
  theme         text not null default 'dark' check (theme in ('dark','light')),
  hide_balances boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.wallets (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  name            text not null check (length(name) between 1 and 60),
  type            text not null check (type in ('cash','bank','e_wallet','credit_card','savings','investment','other')),
  provider        text,
  color           text not null default '#C6FF00',
  icon            text not null default 'wallet',
  initial_balance numeric(16,2) not null default 0,
  billing_day     smallint check (billing_day between 1 and 31),
  position        integer not null default 0,
  is_archived     boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null check (length(name) between 1 and 60),
  kind       text not null check (kind in ('expense','income')),
  icon       text not null default 'tag',
  color      text not null default '#A8B0A3',
  is_default boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name, kind)
);

create table if not exists public.merchants (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  logo_key   text,
  color      text,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.transactions (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  type                  text not null check (type in ('expense','income','transfer')),
  amount                numeric(16,2) not null check (amount >= 0),
  wallet_id             uuid references public.wallets(id) on delete set null,
  destination_wallet_id uuid references public.wallets(id) on delete set null,
  category_id           uuid references public.categories(id) on delete set null,
  merchant_id           uuid references public.merchants(id) on delete set null,
  -- NOTE: FK to recurring_transactions is added later (section 1b),
  -- because that table is created further down this file.
  recurring_id          uuid,
  date                  date not null default current_date,
  note                  text,
  receipt_path          text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint txn_shape check (
    (type in ('expense','income') and wallet_id is not null and destination_wallet_id is null)
    or
    (type = 'transfer' and wallet_id is not null and destination_wallet_id is not null
      and wallet_id <> destination_wallet_id)
  )
);

create table if not exists public.budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  category_id uuid references public.categories(id) on delete cascade, -- null = overall budget
  amount      numeric(16,2) not null check (amount > 0),
  period      text not null default 'monthly' check (period in ('monthly')),
  start_date  date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.savings_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  target_amount numeric(16,2) not null check (target_amount > 0),
  target_date   date,
  color         text not null default '#C6FF00',
  icon          text not null default 'target',
  status        text not null default 'active' check (status in ('active','completed','archived')),
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.savings_goal_contributions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  goal_id    uuid not null references public.savings_goals(id) on delete cascade,
  amount     numeric(16,2) not null check (amount > 0),
  date       date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

create table if not exists public.recurring_transactions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  name            text not null,
  type            text not null check (type in ('expense','income')),
  amount          numeric(16,2) not null check (amount > 0),
  wallet_id       uuid references public.wallets(id) on delete set null,
  category_id     uuid references public.categories(id) on delete set null,
  merchant_id     uuid references public.merchants(id) on delete set null,
  note            text,
  frequency       text not null check (frequency in ('daily','weekly','monthly','yearly')),
  interval_count  integer not null default 1 check (interval_count >= 1),
  weekday         smallint check (weekday between 0 and 6),
  day_of_month    smallint check (day_of_month between 1 and 31),
  next_due_date   date not null,
  end_date        date,
  is_active       boolean not null default true,
  auto_post       boolean not null default false,
  last_posted_at  date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 1b. FK transactions.recurring_id → recurring_transactions (table now exists)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'transactions_recurring_id_fkey'
      and conrelid = 'public.transactions'::regclass
  ) then
    alter table public.transactions
      add constraint transactions_recurring_id_fkey
      foreign key (recurring_id) references public.recurring_transactions(id)
      on delete set null;
  end if;
end $$;

create table if not exists public.bill_reminders (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  name               text not null,
  amount             numeric(16,2),
  category_id        uuid references public.categories(id) on delete set null,
  wallet_id          uuid references public.wallets(id) on delete set null,
  due_date           date not null,
  repeat             text not null default 'monthly' check (repeat in ('once','weekly','monthly','yearly')),
  notify_days_before smallint not null default 3 check (notify_days_before between 0 and 30),
  is_paid            boolean not null default false,
  last_paid_date     date,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.tags (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name    text not null,
  color   text,
  unique (user_id, name)
);

create table if not exists public.transaction_tags (
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  tag_id         uuid not null references public.tags(id) on delete cascade,
  primary key (transaction_id, tag_id)
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES
-- ----------------------------------------------------------------------------

create index if not exists idx_wallets_user      on public.wallets (user_id, position);
create index if not exists idx_categories_user   on public.categories (user_id, kind, position);
create index if not exists idx_merchants_user    on public.merchants (user_id);
create index if not exists idx_txns_user_date    on public.transactions (user_id, date desc);
create index if not exists idx_txns_user_type    on public.transactions (user_id, type);
create index if not exists idx_txns_wallet       on public.transactions (wallet_id);
create index if not exists idx_txns_dest_wallet  on public.transactions (destination_wallet_id);
create index if not exists idx_txns_category     on public.transactions (category_id);
create index if not exists idx_budgets_user      on public.budgets (user_id, start_date desc);
create index if not exists idx_goals_user        on public.savings_goals (user_id, status);
create index if not exists idx_contrib_goal      on public.savings_goal_contributions (goal_id, date desc);
create index if not exists idx_contrib_user      on public.savings_goal_contributions (user_id, date desc);
create index if not exists idx_recurring_due     on public.recurring_transactions (user_id, next_due_date);
create index if not exists idx_bills_due         on public.bill_reminders (user_id, due_date);
create index if not exists idx_txn_tags_tag      on public.transaction_tags (tag_id);

-- ----------------------------------------------------------------------------
-- 3. updated_at auto-touch trigger
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','wallets','transactions','budgets','savings_goals',
                           'recurring_transactions','bill_reminders']
  loop
    execute format('drop trigger if exists trg_updated_at on public.%I', t);
    execute format('create trigger trg_updated_at before update on public.%I
                    for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Row Level Security — every table scoped to auth.uid()
-- ----------------------------------------------------------------------------

alter table public.profiles                   enable row level security;
alter table public.wallets                    enable row level security;
alter table public.categories                 enable row level security;
alter table public.merchants                  enable row level security;
alter table public.transactions               enable row level security;
alter table public.budgets                    enable row level security;
alter table public.savings_goals              enable row level security;
alter table public.savings_goal_contributions enable row level security;
alter table public.recurring_transactions     enable row level security;
alter table public.bill_reminders             enable row level security;
alter table public.tags                       enable row level security;
alter table public.transaction_tags           enable row level security;

do $$
declare t text;
begin
  foreach t in array array['wallets','categories','merchants','transactions',
                           'budgets','savings_goals','savings_goal_contributions',
                           'recurring_transactions','bill_reminders','tags']
  loop
    execute format('drop policy if exists "%1$s_select"  on public.%1$I', t);
    execute format('drop policy if exists "%1$s_insert"  on public.%1$I', t);
    execute format('drop policy if exists "%1$s_update"  on public.%1$I', t);
    execute format('drop policy if exists "%1$s_delete"  on public.%1$I', t);
    execute format($f$create policy "%1$s_select" on public.%1$I for select to authenticated
                   using (user_id = auth.uid())$f$, t);
    execute format($f$create policy "%1$s_insert" on public.%1$I for insert to authenticated
                   with check (user_id = auth.uid())$f$, t);
    execute format($f$create policy "%1$s_update" on public.%1$I for update to authenticated
                   using (user_id = auth.uid()) with check (user_id = auth.uid())$f$, t);
    execute format($f$create policy "%1$s_delete" on public.%1$I for delete to authenticated
                   using (user_id = auth.uid())$f$, t);
  end loop;
end $$;

-- profiles is keyed by id (not user_id)
drop policy if exists "profiles_select" on public.profiles;
drop policy if exists "profiles_insert" on public.profiles;
drop policy if exists "profiles_update" on public.profiles;
drop policy if exists "profiles_delete" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete" on public.profiles for delete to authenticated using (id = auth.uid());

-- transaction_tags (join table): access granted when the parent transaction + tag are owned
drop policy if exists "txn_tags_select" on public.transaction_tags;
drop policy if exists "txn_tags_insert" on public.transaction_tags;
drop policy if exists "txn_tags_delete" on public.transaction_tags;
create policy "txn_tags_select" on public.transaction_tags for select to authenticated using (
  exists (select 1 from public.transactions t where t.id = transaction_id and t.user_id = auth.uid())
  and exists (select 1 from public.tags g where g.id = tag_id and g.user_id = auth.uid()));
create policy "txn_tags_insert" on public.transaction_tags for insert to authenticated with check (
  exists (select 1 from public.transactions t where t.id = transaction_id and t.user_id = auth.uid())
  and exists (select 1 from public.tags g where g.id = tag_id and g.user_id = auth.uid()));
create policy "txn_tags_delete" on public.transaction_tags for delete to authenticated using (
  exists (select 1 from public.transactions t where t.id = transaction_id and t.user_id = auth.uid()));

-- ----------------------------------------------------------------------------
-- 5. Wallet balances (derived: initial_balance + transaction ledger — never stored)
-- ----------------------------------------------------------------------------

create or replace view public.wallet_balances
with (security_invoker = true) as
select
  w.id as wallet_id,
  w.user_id,
  w.name,
  w.initial_balance
  + coalesce(sum(
      case
        when t.type = 'income'  then t.amount
        when t.type = 'expense' then -t.amount
        when t.type = 'transfer' and t.destination_wallet_id = w.id then t.amount
        when t.type = 'transfer' and t.wallet_id = w.id then -t.amount
        else 0
      end), 0) as balance,
  count(t.id) as transaction_count
from public.wallets w
left join public.transactions t
       on (t.wallet_id = w.id or t.destination_wallet_id = w.id)
      and t.user_id = w.user_id
group by w.id, w.user_id, w.name, w.initial_balance;

-- ----------------------------------------------------------------------------
-- 6. Transfers: single atomic DB operation (safe, cannot leave one-sided rows)
--    Note: transfers never count as income/expense — they do not touch reports.
-- ----------------------------------------------------------------------------

create or replace function public.transfer_funds(
  p_from         uuid,
  p_to           uuid,
  p_amount       numeric,
  p_fee          numeric default 0,
  p_date         date    default current_date,
  p_note         text    default null,
  p_fee_category uuid    default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_id   uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'AMOUNT_POSITIVE'; end if;
  if p_fee is null or p_fee < 0 then p_fee := 0; end if;
  if p_from = p_to then raise exception 'WALLETS_DIFFERENT'; end if;
  if not exists (select 1 from public.wallets where id = p_from and user_id = v_user)
     or not exists (select 1 from public.wallets where id = p_to and user_id = v_user) then
    raise exception 'WALLET_NOT_FOUND';
  end if;

  insert into public.transactions (user_id, type, amount, wallet_id, destination_wallet_id, date, note)
  values (v_user, 'transfer', p_amount, p_from, p_to, p_date, p_note)
  returning id into v_id;

  if p_fee > 0 then
    insert into public.transactions (user_id, type, amount, wallet_id, category_id, date, note)
    values (v_user, 'expense', p_fee, p_from, p_fee_category, p_date,
            'Biaya transfer: ' || coalesce(nullif(p_note,''), 'transfer'));
  end if;

  return v_id;
end $$;

revoke execute on function public.transfer_funds(uuid,uuid,numeric,numeric,date,text,uuid) from public, anon;
grant  execute on function public.transfer_funds(uuid,uuid,numeric,numeric,date,text,uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. New-user bootstrap: profile + default wallet + seed categories (13 expense / 8 income)
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;

  insert into public.wallets (user_id, name, type, icon, color)
  values (new.id, 'Tunai', 'cash', 'banknote', '#C6FF00');

  with d(user_id, name, kind, icon, color, pos) as (
    values
      (new.id,'Makan & Minum'    ,'expense','utensils'    ,'#FF8A4C',1),
      (new.id,'Belanja Pokok'    ,'expense','cart'        ,'#4CC38A',2),
      (new.id,'Transportasi'     ,'expense','car'         ,'#4CA6FF',3),
      (new.id,'Tagihan & Utilitas','expense','receipt'    ,'#FFD54C',4),
      (new.id,'Belanja'          ,'expense','shopping-bag','#B56CFF',5),
      (new.id,'Hiburan'          ,'expense','film'        ,'#FF6CB5',6),
      (new.id,'Kesehatan'        ,'expense','heart-pulse' ,'#EF5350',7),
      (new.id,'Pendidikan'       ,'expense','book-open'   ,'#6CA8FF',8),
      (new.id,'Rumah & Sewa'     ,'expense','house'       ,'#A3E635',9),
      (new.id,'Wisata'           ,'expense','plane'       ,'#34D1BF',10),
      (new.id,'Donasi'           ,'expense','gift'        ,'#FF9DB0',11),
      (new.id,'Asuransi'         ,'expense','shield'      ,'#7C9EFF',12),
      (new.id,'Lainnya'          ,'expense','tag'         ,'#A8B0A3',13),
      (new.id,'Gaji'             ,'income' ,'briefcase'   ,'#25A56A',1),
      (new.id,'Bonus'            ,'income' ,'zap'         ,'#C6FF00',2),
      (new.id,'Freelance'        ,'income' ,'laptop'      ,'#4CA6FF',3),
      (new.id,'Usaha'            ,'income' ,'store'       ,'#B56CFF',4),
      (new.id,'Investasi'        ,'income' ,'trending-up' ,'#FFD54C',5),
      (new.id,'Hadiah'           ,'income' ,'gift'        ,'#FF6CB5',6),
      (new.id,'Pengembalian'     ,'income' ,'rotate-ccw'  ,'#34D1BF',7),
      (new.id,'Lainnya'          ,'income' ,'plus-circle' ,'#A8B0A3',8)
  )
  insert into public.categories (user_id, name, kind, icon, color, is_default, position)
  select user_id, name, kind, icon, color, true, pos from d
  on conflict (user_id, name, kind) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 8. Receipt cleanup: delete storage object when a transaction is removed
-- ----------------------------------------------------------------------------

create or replace function public.delete_receipt_on_txn_delete() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.receipt_path is not null then
    delete from storage.objects where bucket_id = 'receipts' and name = old.receipt_path;
  end if;
  return old;
end $$;

drop trigger if exists trg_receipt_cleanup on public.transactions;
create trigger trg_receipt_cleanup
before delete on public.transactions
for each row execute function public.delete_receipt_on_txn_delete();

-- ----------------------------------------------------------------------------
-- 9. Private storage buckets: receipts + avatars, per-user folder policies
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', false)
on conflict (id) do nothing;

drop policy if exists "receipts_select" on storage.objects;
drop policy if exists "receipts_insert" on storage.objects;
drop policy if exists "receipts_update" on storage.objects;
drop policy if exists "receipts_delete" on storage.objects;
create policy "receipts_select" on storage.objects for select to authenticated
using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "receipts_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "receipts_update" on storage.objects for update to authenticated
using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "receipts_delete" on storage.objects for delete to authenticated
using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_select" on storage.objects;
drop policy if exists "avatars_insert" on storage.objects;
drop policy if exists "avatars_update" on storage.objects;
drop policy if exists "avatars_delete" on storage.objects;
create policy "avatars_select" on storage.objects for select to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_update" on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_delete" on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- Done. Every table above is RLS-protected; wallet balances are derived from
-- the ledger; transfers are atomic via transfer_funds(); new users get a
-- profile, a default wallet and 21 seeded categories automatically.
-- ============================================================================
