alter table public.orders add column if not exists updated_by uuid references auth.users(id) on delete set null;

drop policy if exists "orders delete super" on public.orders;
create policy "orders delete staff" on public.orders for delete to authenticated using (public.is_staff(auth.uid()));

create or replace function public.list_app_users()
returns table (id uuid, email text, full_name text, created_at timestamptz, role app_role)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.email, p.full_name, p.created_at,
         (select ur.role from public.user_roles ur where ur.user_id = p.id
           order by case ur.role when 'super_admin' then 1 when 'admin' then 2 else 3 end limit 1) as role
  from public.profiles p
  where public.is_staff(auth.uid())
  order by p.created_at
$$;

grant execute on function public.list_app_users() to authenticated;

do $$
begin
  perform cron.schedule('expire-due-orders-daily', '5 0 * * *', $cron$select public.expire_due_orders();$cron$);
exception when others then null;
end $$;