create table if not exists public.regional_recipe_votes (
  user_id uuid not null references auth.users(id) on delete cascade,
  region_code text not null check (region_code ~ '^[A-Z]{2}$'),
  recipe_key text not null check (recipe_key ~ '^[a-f0-9]{64}$'),
  recipe jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, region_code, recipe_key)
);

create index if not exists regional_recipe_votes_region_recipe_idx
  on public.regional_recipe_votes (region_code, recipe_key, created_at desc);

alter table public.regional_recipe_votes enable row level security;
revoke all on public.regional_recipe_votes from anon, authenticated;

create or replace function public.record_regional_recipe_vote(
  p_user_id uuid,
  p_region_code text,
  p_recipe_key text,
  p_recipe jsonb
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted_count integer;
begin
  insert into public.regional_recipe_votes (user_id, region_code, recipe_key, recipe)
  values (p_user_id, p_region_code, p_recipe_key, p_recipe)
  on conflict (user_id, region_code, recipe_key) do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count = 1;
end;
$$;

create or replace function public.get_regional_recipe_recommendations(
  p_region_code text,
  p_limit integer default 5
) returns table (recipe jsonb, votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select (array_agg(v.recipe order by v.created_at desc))[1], count(*)
  from public.regional_recipe_votes as v
  where v.region_code = p_region_code
  group by v.region_code, v.recipe_key
  having count(distinct v.user_id) >= 2
  order by count(*) desc, max(v.created_at) desc
  limit least(greatest(coalesce(p_limit, 5), 1), 10);
$$;

revoke all on function public.record_regional_recipe_vote(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.get_regional_recipe_recommendations(text, integer) from public, anon, authenticated;
grant execute on function public.record_regional_recipe_vote(uuid, text, text, jsonb) to service_role;
grant execute on function public.get_regional_recipe_recommendations(text, integer) to service_role;
