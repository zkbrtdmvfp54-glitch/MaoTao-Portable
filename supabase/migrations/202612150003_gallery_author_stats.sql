-- A public creator number belongs to the profile, never to a work or sign-in name.
-- Existing profiles are numbered once. MT-100000 is reserved for the curated collection.
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';
alter table maotao_private.profiles
  add column if not exists public_id bigint generated always as identity (start with 100001);
create unique index if not exists mt_profile_public_id on maotao_private.profiles(public_id);

create or replace function public.mt_me()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=auth.uid(); h text:=auth.jwt()->'app_metadata'->>'maotao_handle';
begin
  if u is null or h is null or h !~ '^[a-z0-9][a-z0-9_]{2,23}$' then
    raise exception 'mt_login_required' using errcode='42501';
  end if;
  if not exists(select 1 from maotao_private.profiles where owner=u) then
    insert into maotao_private.profiles(owner,handle,nickname)
      values(u,h,'毛桃创作者') on conflict (owner) do nothing;
  end if;
  return (select jsonb_build_object('handle',p.handle,'publicId','MT-'||p.public_id::text,
    'nickname',p.nickname,'avatar',p.avatar,'bio',p.bio,
    'pets', (select count(*) from maotao_private.works where owner=u and kind='pet' and live),
    'keyboards', (select count(*) from maotao_private.works where owner=u and kind='keyboard' and live),
    'likes', (select count(*) from maotao_private.events e join maotao_private.works w on w.id=e.work_id where w.owner=u and e.action='like'),
    'downloads', (select count(*) from maotao_private.events e join maotao_private.works w on w.id=e.work_id where w.owner=u and e.action='download'))
    from maotao_private.profiles p where p.owner=u and p.handle=h);
end; $$;

create or replace function public.mt_gallery(p_kind text,p_mine boolean default false,p_offset integer default 0,
  p_search text default '',p_style text default '',p_layout text default '')
returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid();
begin
  if p_mine then u:=maotao_private.actor(); end if;
  if p_kind not in ('keyboard','pet') or p_offset is null or p_offset < 0 or p_offset > 50000 then raise exception 'mt_bad_page'; end if;
  return query
    select jsonb_build_object('id',w.id,'kind',w.kind,'name',w.name,'author',p.nickname,
      'authorId','MT-'||p.public_id::text,'avatar',p.avatar,
      'mine',coalesce(w.owner=u,false),'live',w.live,'created',w.created_at,
      'painted',coalesce(w.design->>'head','')<>'' or coalesce(w.design->>'body','')<>''
        or coalesce(w.design->>'tailPaint','')<>'' or coalesce(w.design->>'armL','')<>'' or coalesce(w.design->>'armR','')<>'',
      'data',w.design-array['head','body','tailPaint','armL','armR'])
      || maotao_private.counts(w.id,u)
    from maotao_private.works w join maotao_private.profiles p on p.owner=w.owner
    where w.kind=p_kind and (case when p_mine then w.owner=u else w.live end)
      and (p_search='' or strpos(lower(w.name||' '||p.nickname||' MT-'||p.public_id::text),lower(left(p_search,60)))>0)
      and (p_style='' or p_style=case when w.kind='keyboard' then w.design->>'shape'
        when w.design->>'length'='long' then w.design->>'furStyle' else w.design->>'length' end)
      and (p_layout='' or w.design->>'layout'=p_layout)
    order by w.created_at desc,w.id desc limit 13 offset p_offset;
end; $$;

create or replace function public.mt_work(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
  select jsonb_build_object('id',w.id,'kind',w.kind,'name',w.name,'author',p.nickname,
    'authorId','MT-'||p.public_id::text,'avatar',p.avatar,
    'mine',coalesce(w.owner=u,false),'live',w.live,'created',w.created_at,'data',w.design)
    || maotao_private.counts(w.id,u) into result
  from maotao_private.works w join maotao_private.profiles p on p.owner=w.owner
  where w.id=p_id and (w.live or w.owner=u);
  if not found then raise exception 'mt_missing'; end if;
  return result;
end; $$;

-- The static official designs have stable slugs, independent of community UUIDs.
create table if not exists maotao_private.curated_works (
  kind text not null check (kind in ('pet','keyboard')),
  slug text not null,
  primary key(kind,slug)
);
insert into maotao_private.curated_works(kind,slug)
  select 'pet',unnest(array['cranberry','ribbon','taro','floss','frost','moon','berry','dj','toast',
    'cloud','garden','sugar','surf','bear','day','milk','pear','plum'])
  union all
  select 'keyboard',unnest(array['rain','latte','sakura','mint','deep','retro','neon','berrymilk',
    'peach','ice','lemon','ink','straw'])
  on conflict do nothing;
create table if not exists maotao_private.curated_events (
  kind text not null,
  slug text not null,
  actor uuid not null references maotao_private.profiles(owner) on delete cascade,
  action text not null check (action in ('like','download')),
  primary key (kind,slug,action,actor),
  foreign key (kind,slug) references maotao_private.curated_works(kind,slug) on delete cascade
);
create index if not exists mt_curated_actor_idx on maotao_private.curated_events(actor);
alter table maotao_private.curated_works enable row level security;
alter table maotao_private.curated_events enable row level security;
revoke all on maotao_private.curated_works, maotao_private.curated_events from public, anon, authenticated;

create or replace function maotao_private.curated_counts(k text,s text,u uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('likes',count(*) filter (where action='like'),
    'downloads',count(*) filter (where action='download'),
    'liked',coalesce(bool_or(actor=u and action='like'),false))
  from maotao_private.curated_events where kind=k and slug=s;
$$;

-- One request per gallery even when it displays the entire curated catalog.
create or replace function public.mt_curated_stats(p_kind text)
returns setof jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',w.slug) || maotao_private.curated_counts(w.kind,w.slug,auth.uid())
  from maotao_private.curated_works w where w.kind=p_kind;
$$;

create or replace function public.mt_curated_activity(p_kind text,p_slug text,p_action text,p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor();
begin
  perform 1 from maotao_private.curated_works where kind=p_kind and slug=p_slug for update;
  if not found then raise exception 'mt_missing'; end if;
  if p_action is null or p_action not in ('like','download') or p_on is null
    or (p_action='download' and not p_on) then raise exception 'mt_bad_action'; end if;
  if p_on then
    insert into maotao_private.curated_events(kind,slug,actor,action)
      values(p_kind,p_slug,u,p_action) on conflict do nothing;
  else
    delete from maotao_private.curated_events where kind=p_kind and slug=p_slug and actor=u and action='like';
  end if;
  return maotao_private.curated_counts(p_kind,p_slug,u);
end; $$;

revoke all on function maotao_private.curated_counts(text,text,uuid),
  public.mt_curated_stats(text), public.mt_curated_activity(text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.mt_curated_stats(text) to anon, authenticated;
grant execute on function public.mt_curated_activity(text,text,text,boolean) to authenticated;
notify pgrst, 'reload schema';
commit;
select 'maotao_gallery_author_stats_ready' as migration_status;
