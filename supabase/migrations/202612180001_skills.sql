-- This separate list keeps older clients' pet and keyboard cursors unchanged.
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';

create table if not exists maotao_private.skill_downloads (
  actor uuid not null references maotao_private.profiles(owner) on delete cascade,
  skill text not null check (skill in ('water','stretch','eyes','daily','breathe')),
  revision bigint not null default 1 check (revision>0),
  primary key(actor,skill)
);
alter table maotao_private.skill_downloads enable row level security;
revoke all on maotao_private.skill_downloads from public, anon, authenticated;

-- Retrying a download can restore a locally removed skill. Settings and
-- play history remain on each device. No global counter is exposed.
create or replace function public.mt_download_skill(p_skill text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=maotao_private.actor(); version bigint;
begin
  if p_skill is null or p_skill not in ('water','stretch','eyes','daily','breathe') then
    raise exception 'mt_missing';
  end if;
  insert into maotao_private.skill_downloads as d(actor,skill) values(u,p_skill)
    on conflict(actor,skill) do update set revision=d.revision+1
    returning revision into version;
  return jsonb_build_object('id',p_skill,'revision',version);
end; $$;

create or replace function public.mt_my_skills()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=maotao_private.actor();
begin
  return jsonb_build_object(
    'publicId',(select 'MT-'||public_id::text from maotao_private.profiles where owner=u),
    'items',coalesce((select jsonb_agg(jsonb_build_object(
      'id',d.skill,'revision',d.revision) order by d.skill)
      from maotao_private.skill_downloads d where d.actor=u),'[]'::jsonb));
end; $$;

revoke all on function public.mt_download_skill(text),public.mt_my_skills()
  from public, anon, authenticated;
grant execute on function public.mt_download_skill(text),public.mt_my_skills()
  to authenticated;
notify pgrst,'reload schema';
commit;
select 'maotao_skill_downloads_ready' as migration_status;
