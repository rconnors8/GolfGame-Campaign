-- Row Level Security for Campaign Mode. Run after schema.sql.
-- Rule: a signed in user may read and write only if their auth user id is in team_members.

create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.team_members where user_id = auth.uid());
$$;

revoke all on function public.is_team_member() from public;
grant execute on function public.is_team_member() to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'team_members','completions','metrics','expenses','budget',
    'gate_overrides','badges','comments','major_days'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists team_only on public.%I', t);
    execute format(
      'create policy team_only on public.%I for all to authenticated
         using (public.is_team_member()) with check (public.is_team_member())', t);
  end loop;
end $$;

-- Private storage bucket for screenshots and receipts.
insert into storage.buckets (id, name, public)
values ('proofs', 'proofs', false)
on conflict (id) do update set public = false;

drop policy if exists proofs_team_only on storage.objects;
create policy proofs_team_only on storage.objects for all to authenticated
  using (bucket_id = 'proofs' and public.is_team_member())
  with check (bucket_id = 'proofs' and public.is_team_member());
