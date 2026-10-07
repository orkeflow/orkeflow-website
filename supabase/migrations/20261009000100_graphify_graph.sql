-- The graph graphify built from this site's code, uploaded by `npm run agent:learn` as
-- site/graph.json and drawn on /panel/graphify. Staff read it; only the service role writes it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('graphify', 'graphify', false, 5242880, array['application/json'])
on conflict (id) do nothing;

create policy graphify_internal_read on storage.objects for select to authenticated
  using (bucket_id = 'graphify' and (select public.is_internal()));
