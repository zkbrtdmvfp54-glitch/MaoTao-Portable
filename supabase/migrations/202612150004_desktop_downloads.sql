-- An account's private download list holds references only, never another copy
-- of a design, a local draft, the user's settings, or a public download log.
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';

create table if not exists maotao_private.downloads (
  revision bigserial primary key,
  actor uuid not null references maotao_private.profiles(owner) on delete cascade,
  kind text not null check (kind in ('pet','keyboard')),
  work_id uuid references maotao_private.works(id) on delete cascade,
  slug text,
  foreign key (kind,slug) references maotao_private.curated_works(kind,slug) on delete cascade,
  check (num_nonnulls(work_id,slug)=1),
  unique(actor,work_id),
  unique(actor,kind,slug)
);
create index if not exists mt_downloads_actor_idx on maotao_private.downloads(actor,revision);
alter table maotao_private.downloads enable row level security;
revoke all on maotao_private.downloads from public, anon, authenticated;
revoke all on sequence maotao_private.downloads_revision_seq from public, anon, authenticated;

-- Include downloads from the previous gallery without changing any public counts.
insert into maotao_private.downloads(actor,kind,work_id)
  select e.actor,w.kind,e.work_id from maotao_private.events e
  join maotao_private.works w on w.id=e.work_id where e.action='download'
  on conflict do nothing;
insert into maotao_private.downloads(actor,kind,slug)
  select actor,kind,slug from maotao_private.curated_events where action='download'
  on conflict do nothing;

-- A repeated download makes a locally removed skin available again. The original
-- counter functions keep their one-download-per-viewer guarantee.
create or replace function public.mt_download(p_kind text,p_id text,p_official boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor(); w uuid; creator uuid; stats jsonb;
begin
  if p_kind is null or p_kind not in ('pet','keyboard') or p_id is null or p_official is null then
    raise exception 'mt_missing';
  end if;
  -- Serialize revisions for this account so a later commit cannot skip an earlier one.
  perform 1 from maotao_private.profiles where owner=u for no key update;
  if p_official then
    stats:=public.mt_curated_activity(p_kind,p_id,'download',true);
    insert into maotao_private.downloads(actor,kind,slug) values(u,p_kind,p_id)
      on conflict(actor,kind,slug) do update set revision=excluded.revision;
  else
    if p_id !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then raise exception 'mt_missing'; end if;
    select id,owner into w,creator from maotao_private.works where id=p_id::uuid and kind=p_kind and live for update;
    if not found then raise exception 'mt_missing'; end if;
    if creator=u then
      stats:=maotao_private.counts(w,u);
    else
      stats:=public.mt_activity(w,'download',true);
    end if;
    insert into maotao_private.downloads(actor,kind,work_id) values(u,p_kind,w)
      on conflict(actor,work_id) do update set revision=excluded.revision;
  end if;
  return stats;
end; $$;

-- Fetch at most 40 changed references. The desktop uses its bundled official
-- designs or the normal visibility-checked mt_work endpoint for the full data.
create or replace function public.mt_my_downloads(p_after bigint default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor();
begin
  if p_after is null or p_after<0 then raise exception 'mt_bad_page'; end if;
  return jsonb_build_object(
    'publicId',(select 'MT-'||public_id::text from maotao_private.profiles where owner=u),
    'items',coalesce((select jsonb_agg(jsonb_build_object(
        'revision',x.revision,'kind',x.kind,'id',coalesce(x.slug,x.work_id::text),
        'official',x.slug is not null) order by x.revision)
      from (
        select d.revision,d.kind,d.slug,d.work_id from maotao_private.downloads d
        left join maotao_private.works w on w.id=d.work_id and w.kind=d.kind
        where d.actor=u and d.revision>p_after and (d.slug is not null or w.live)
        order by d.revision limit 40
      ) x),'[]'::jsonb));
end; $$;

revoke all on function public.mt_download(text,text,boolean),public.mt_my_downloads(bigint)
  from public, anon, authenticated;
grant execute on function public.mt_download(text,text,boolean),public.mt_my_downloads(bigint)
  to authenticated;
notify pgrst, 'reload schema';
commit;
select 'maotao_desktop_downloads_ready' as migration_status;
