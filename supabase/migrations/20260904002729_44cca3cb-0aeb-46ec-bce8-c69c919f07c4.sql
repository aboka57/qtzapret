revoke execute on function public.list_app_users() from public;
revoke execute on function public.expire_due_orders() from public, anon;
revoke execute on function public.has_role(uuid, app_role) from public, anon;
revoke execute on function public.is_staff(uuid) from public, anon;
revoke execute on function public.is_super(uuid) from public, anon;
grant execute on function public.list_app_users() to authenticated;
grant execute on function public.has_role(uuid, app_role) to authenticated;
grant execute on function public.is_staff(uuid) to authenticated;
grant execute on function public.is_super(uuid) to authenticated;