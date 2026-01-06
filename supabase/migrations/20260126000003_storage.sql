-- Create storage bucket for files
insert into storage.buckets (id, name, public)
values ('files', 'files', true)
on conflict (id) do nothing;

-- Storage policies
create policy "Anyone can view files"
  on storage.objects for select
  using (bucket_id = 'files');

create policy "Authenticated users can upload files"
  on storage.objects for insert
  with check (bucket_id = 'files' and auth.role() = 'authenticated');

create policy "Users can update their files"
  on storage.objects for update
  using (bucket_id = 'files' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can delete their files"
  on storage.objects for delete
  using (bucket_id = 'files' and auth.uid()::text = (storage.foldername(name))[1]);
