-- strict membership: exact normalized match on name or code
create or replace function public.arr_hit_strict(arr text[], val text)
returns boolean
language sql
immutable
set search_path to 'public'
as $$
  select case
    when arr is null or cardinality(arr) = 0 then false
    when public.norm_key(val) = '' then false
    else exists (
      select 1 from unnest(arr) e
      where public.norm_key(e) <> ''
        and public.norm_key(e) = public.norm_key(val)
    )
  end
$$;

-- soft: empty array in the order = no restriction on that dimension
create or replace function public.arr_matches_strict(arr text[], val text)
returns boolean
language sql
immutable
set search_path to 'public'
as $$
  select case
    when public.norm_key(val) = '' then true
    when arr is null or cardinality(arr) = 0 then true
    else public.arr_hit_strict(arr, val)
  end
$$;

drop function if exists public.check_restrictions(text, text, text, text, text, text, text, text, text, date);

create or replace function public.check_restrictions(
  p_number text default null,
  p_station_to text default null,
  p_wagon_kind text default null,
  p_wagon_type text default null,
  p_cargo text default null,
  p_cargo_code text default null,
  p_consignee text default null,
  p_consignor text default null,
  p_operation text default null,
  p_date date default null
)
returns setof orders
language sql
stable
set search_path to 'public'
as $$
  select o.* from public.orders o
  where o.status = 'active'
    and (o.valid_from is null or o.valid_from <= coalesce(p_date, current_date))
    and (o.valid_to is null or o.valid_to >= coalesce(p_date, current_date))
    -- number: partial, normalized
    and (
      coalesce(public.norm_key(p_number), '') = ''
      or public.norm_key(o.number) like '%' || public.norm_key(p_number) || '%'
    )
    -- station: must be explicitly present in the order
    and (
      coalesce(public.norm_key(p_station_to), '') = ''
      or public.arr_hit_strict(o.stations_to || o.stations_any || o.station_codes, p_station_to)
    )
    and not public.arr_hit_strict(o.station_exclusions, p_station_to)
    and public.arr_matches_strict(o.wagon_kinds, p_wagon_kind)
    and public.arr_matches_strict(o.wagon_types, p_wagon_type)
    and not public.arr_hit_strict(o.wagon_exclusions, p_wagon_kind)
    and not public.arr_hit_strict(o.wagon_exclusions, p_wagon_type)
    and public.arr_matches_strict(o.cargo_names, p_cargo)
    and public.arr_matches_strict(o.cargo_codes, p_cargo_code)
    and not public.arr_hit_strict(o.cargo_exclusions, p_cargo)
    and public.arr_matches_strict(o.consignees, p_consignee)
    and public.arr_matches_strict(o.consignors, p_consignor)
    and (p_operation is null or p_operation = '' or cardinality(o.operations) = 0 or p_operation = any(o.operations))
  order by o.order_date desc nulls last, o.created_at desc
$$;

revoke execute on function public.check_restrictions(text, text, text, text, text, text, text, text, text, date) from anon;
