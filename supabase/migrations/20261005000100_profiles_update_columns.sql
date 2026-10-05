-- Owners change role/org/name only; id, email and created_at are immutable from the API.
revoke update on public.profiles from authenticated;
grant update (role, org_id, full_name) on public.profiles to authenticated;
