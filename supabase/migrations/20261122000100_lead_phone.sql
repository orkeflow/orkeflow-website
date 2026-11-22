-- The form already asks for a phone number; until now pipeline mode dropped it on the way in.
alter table public.leads add column phone text check (char_length(phone) <= 32);

-- Postgres keys functions by their argument list, so the old 8-argument version goes and one
-- 9-argument version replaces it. p_phone defaults to null: callers without a phone still work.
drop function public.create_lead_run(text, text, text, text, text, text, text, text);

create function public.create_lead_run(
  p_request_id text, p_submission_id text, p_name text, p_email text,
  p_site text, p_need text, p_service text, p_source_page text default null, p_phone text default null
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_lead uuid;
  v_run uuid;
begin
  insert into public.leads (request_id, submission_id, name, email, site, need, service, source_page, phone)
  values (p_request_id, p_submission_id, p_name, p_email, p_site, p_need, p_service, p_source_page, nullif(p_phone, ''))
  returning id into v_lead;
  insert into public.pipeline_runs (lead_id) values (v_lead) returning id into v_run;
  return v_run;
end $$;

revoke execute on function public.create_lead_run(text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_lead_run(text, text, text, text, text, text, text, text, text) to service_role;
