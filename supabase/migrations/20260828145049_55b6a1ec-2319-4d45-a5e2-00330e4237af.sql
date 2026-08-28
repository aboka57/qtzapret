alter function public.norm_key(text) set search_path = public;
alter function public.arr_hit(text[], text) set search_path = public;
alter function public.arr_matches(text[], text) set search_path = public;

revoke all on function public.handle_new_user() from anon, authenticated, public;
revoke all on function public.orders_search_sync() from anon, authenticated, public;
revoke all on function public.expire_due_orders() from anon, authenticated, public;
revoke all on function public.has_role(uuid, public.app_role) from anon, public;
revoke all on function public.is_staff(uuid) from anon, public;
revoke all on function public.is_super(uuid) from anon, public;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
grant execute on function public.is_staff(uuid) to authenticated;
grant execute on function public.is_super(uuid) to authenticated;
revoke all on function public.check_restrictions(text,text,text,text,text,text,text,text,text,date) from anon, public;
grant execute on function public.check_restrictions(text,text,text,text,text,text,text,text,text,date) to authenticated;