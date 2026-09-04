revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.orders_search_sync() from public, anon, authenticated;
revoke execute on function public.expire_due_orders() from authenticated;