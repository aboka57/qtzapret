create policy "order docs read" on storage.objects for select to authenticated
  using (bucket_id = 'order-documents');
create policy "order docs insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'order-documents' and public.is_staff(auth.uid()));
create policy "order docs update" on storage.objects for update to authenticated
  using (bucket_id = 'order-documents' and public.is_staff(auth.uid()));
create policy "order docs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'order-documents' and public.is_staff(auth.uid()));

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('expire-orders-daily', '10 0 * * *', $$select public.expire_due_orders();$$);