-- ==== ENUMS ====
create type public.app_role as enum ('super_admin','admin','user');
create type public.order_status as enum ('active','expired','cancelled','archived','suspended');
create type public.validity_kind as enum ('range','from_only','unspecified');

-- ==== PROFILES ====
create table public.profiles (
  id uuid primary key,
  email text not null,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- ==== USER ROLES ====
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','super_admin'))
$$;

create or replace function public.is_super(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = 'super_admin')
$$;

create policy "own profile select" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff(auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "roles select" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid()));
create policy "roles insert super" on public.user_roles for insert to authenticated with check (public.is_super(auth.uid()));
create policy "roles update super" on public.user_roles for update to authenticated using (public.is_super(auth.uid()));
create policy "roles delete super" on public.user_roles for delete to authenticated using (public.is_super(auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, coalesce(new.email,''), new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do update set email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  if lower(coalesce(new.email,'')) = 'werix717@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();

-- ==== REFERENCE TABLES ====
create table public.stations (
  id uuid primary key default gen_random_uuid(),
  code text,
  name text not null,
  region text,
  created_at timestamptz not null default now(),
  unique (name)
);
create table public.cargos (
  id uuid primary key default gen_random_uuid(),
  code text,
  name text not null,
  group_name text,
  created_at timestamptz not null default now(),
  unique (name)
);
create table public.wagon_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text,
  created_at timestamptz not null default now()
);
create table public.railway_admins (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.stations, public.cargos, public.wagon_types, public.railway_admins to authenticated;
grant all on public.stations, public.cargos, public.wagon_types, public.railway_admins to service_role;
alter table public.stations enable row level security;
alter table public.cargos enable row level security;
alter table public.wagon_types enable row level security;
alter table public.railway_admins enable row level security;

create policy "stations read" on public.stations for select to authenticated using (true);
create policy "stations write" on public.stations for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "cargos read" on public.cargos for select to authenticated using (true);
create policy "cargos write" on public.cargos for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "wagon read" on public.wagon_types for select to authenticated using (true);
create policy "wagon write" on public.wagon_types for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "rwa read" on public.railway_admins for select to authenticated using (true);
create policy "rwa write" on public.railway_admins for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- ==== ORDERS ====
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null,
  order_date date,
  title text not null,
  full_text text not null default '',
  issued_by text,
  kinds text[] not null default '{}',
  custom_kind text,
  operations text[] not null default '{}',
  status public.order_status not null default 'active',
  validity_kind public.validity_kind not null default 'unspecified',
  valid_from date,
  valid_to date,
  valid_note text,
  stations_from text[] not null default '{}',
  stations_to text[] not null default '{}',
  stations_any text[] not null default '{}',
  station_codes text[] not null default '{}',
  station_exclusions text[] not null default '{}',
  wagon_kinds text[] not null default '{}',
  wagon_types text[] not null default '{}',
  wagon_ownership text[] not null default '{}',
  wagon_exclusions text[] not null default '{}',
  cargo_names text[] not null default '{}',
  cargo_codes text[] not null default '{}',
  cargo_exclusions text[] not null default '{}',
  consignees text[] not null default '{}',
  consignors text[] not null default '{}',
  forwarders text[] not null default '{}',
  operators text[] not null default '{}',
  message_kinds text[] not null default '{}',
  approval_with text,
  notes text,
  search_text text not null default '',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
grant select, insert, update, delete on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;

create policy "orders read" on public.orders for select to authenticated using (true);
create policy "orders insert staff" on public.orders for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "orders update staff" on public.orders for update to authenticated using (public.is_staff(auth.uid()));
create policy "orders delete super" on public.orders for delete to authenticated using (public.is_super(auth.uid()));

create or replace function public.orders_search_sync()
returns trigger language plpgsql set search_path = public as $$
begin
  new.search_text := lower(concat_ws(' ',
    new.number, new.title, new.full_text, new.issued_by, new.custom_kind, new.approval_with, new.notes,
    array_to_string(new.kinds,' '), array_to_string(new.operations,' '),
    array_to_string(new.stations_from,' '), array_to_string(new.stations_to,' '),
    array_to_string(new.stations_any,' '), array_to_string(new.station_codes,' '),
    array_to_string(new.wagon_kinds,' '), array_to_string(new.wagon_types,' '),
    array_to_string(new.wagon_ownership,' '),
    array_to_string(new.cargo_names,' '), array_to_string(new.cargo_codes,' '),
    array_to_string(new.consignees,' '), array_to_string(new.consignors,' '),
    array_to_string(new.forwarders,' '), array_to_string(new.operators,' '),
    array_to_string(new.message_kinds,' '), to_char(coalesce(new.order_date, current_date),'DD.MM.YYYY')));
  new.updated_at := now();
  return new;
end;
$$;
create trigger orders_search_sync_trg before insert or update on public.orders
for each row execute function public.orders_search_sync();

create index orders_search_idx on public.orders using gin (to_tsvector('simple', search_text));
create index orders_status_idx on public.orders (status);

-- ==== ATTACHMENTS ====
create table public.order_attachments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.order_attachments to authenticated;
grant all on public.order_attachments to service_role;
alter table public.order_attachments enable row level security;
create policy "att read" on public.order_attachments for select to authenticated using (true);
create policy "att write" on public.order_attachments for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- ==== AUDIT LOG ====
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  order_number text,
  actor_id uuid,
  actor_email text,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert on public.audit_log to authenticated;
grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "audit read staff" on public.audit_log for select to authenticated using (public.is_staff(auth.uid()));
create policy "audit insert staff" on public.audit_log for insert to authenticated with check (public.is_staff(auth.uid()));
create index audit_order_idx on public.audit_log (order_id);

-- ==== MATCHING HELPERS ====
create or replace function public.norm_key(v text)
returns text language sql immutable as $$
  select regexp_replace(upper(coalesce(v,'')), '[^A-ZА-ЯЁ0-9]', '', 'g')
$$;

create or replace function public.arr_hit(arr text[], val text)
returns boolean language sql immutable as $$
  select case
    when arr is null or cardinality(arr) = 0 then false
    when public.norm_key(val) = '' then false
    else exists (
      select 1 from unnest(arr) e
      where public.norm_key(e) <> ''
        and (public.norm_key(e) = public.norm_key(val)
             or public.norm_key(val) like '%' || public.norm_key(e) || '%'
             or public.norm_key(e) like '%' || public.norm_key(val) || '%')
    )
  end
$$;

create or replace function public.arr_matches(arr text[], val text)
returns boolean language sql immutable as $$
  select case
    when arr is null or cardinality(arr) = 0 then true
    when public.norm_key(val) = '' then true
    else public.arr_hit(arr, val)
  end
$$;

create or replace function public.check_restrictions(
  p_station_from text default null,
  p_station_to text default null,
  p_wagon_kind text default null,
  p_wagon_type text default null,
  p_cargo text default null,
  p_cargo_code text default null,
  p_consignee text default null,
  p_consignor text default null,
  p_operation text default null,
  p_date date default null
) returns setof public.orders
language sql stable security invoker set search_path = public as $$
  select o.* from public.orders o
  where o.status = 'active'
    and (o.valid_from is null or o.valid_from <= coalesce(p_date, current_date))
    and (o.valid_to is null or o.valid_to >= coalesce(p_date, current_date))
    and public.arr_matches(o.stations_from || o.stations_any || o.station_codes, p_station_from)
    and public.arr_matches(o.stations_to || o.stations_any || o.station_codes, p_station_to)
    and not public.arr_hit(o.station_exclusions, p_station_from)
    and not public.arr_hit(o.station_exclusions, p_station_to)
    and public.arr_matches(o.wagon_kinds, p_wagon_kind)
    and public.arr_matches(o.wagon_types, p_wagon_type)
    and not public.arr_hit(o.wagon_exclusions, p_wagon_kind)
    and not public.arr_hit(o.wagon_exclusions, p_wagon_type)
    and public.arr_matches(o.cargo_names, p_cargo)
    and public.arr_matches(o.cargo_codes, p_cargo_code)
    and not public.arr_hit(o.cargo_exclusions, p_cargo)
    and public.arr_matches(o.consignees, p_consignee)
    and public.arr_matches(o.consignors, p_consignor)
    and (p_operation is null or p_operation = '' or cardinality(o.operations) = 0 or p_operation = any(o.operations))
  order by o.order_date desc nulls last, o.created_at desc
$$;

-- ==== AUTO EXPIRE ====
create or replace function public.expire_due_orders()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  with upd as (
    update public.orders
       set status = 'expired', archived_at = now()
     where status = 'active' and valid_to is not null and valid_to < current_date
     returning id, number
  )
  insert into public.audit_log (order_id, order_number, action, details, actor_email)
  select id, number, 'auto_archived', jsonb_build_object('reason','срок действия истёк'), 'system'
  from upd;
  select count(*) into n from public.audit_log where action = 'auto_archived' and created_at > now() - interval '1 minute';
  return coalesce(n,0);
end;
$$;