-- MaoTao account profiles and galleries. All user data lives outside the Data API schema.
begin;
create schema if not exists maotao_private;
revoke all on schema maotao_private from public, anon, authenticated;
create table if not exists maotao_private.profiles (
  owner uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9][a-z0-9_]{2,23}$'),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 20 and nickname !~ '[[:cntrl:]]'),
  avatar smallint not null default 0 check (avatar between 0 and 5),
  bio text not null default '' check (char_length(bio) <= 80 and bio !~ '[[:cntrl:]]')
);
create table if not exists maotao_private.works (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references maotao_private.profiles(owner) on delete cascade,
  kind text not null check (kind in ('pet','keyboard')),
  name text not null check (char_length(btrim(name)) between 1 and 24 and name !~ '[[:cntrl:]]'),
  design jsonb not null check (jsonb_typeof(design)='object' and octet_length(design::text) <= 5242880),
  live boolean not null default true,
  created_at timestamptz not null default now(),
  unique(owner,kind,name)
);
create index if not exists mt_public_idx on maotao_private.works(kind, created_at desc, id desc) where live;
create index if not exists mt_personal_idx on maotao_private.works(owner,created_at desc);
create table if not exists maotao_private.events (
  work_id uuid not null references maotao_private.works(id) on delete cascade,
  actor uuid not null references maotao_private.profiles(owner) on delete cascade,
  action text not null check (action in ('like','download')),
  primary key (work_id, action, actor)
);
create index if not exists mt_actor_idx on maotao_private.events(actor);
create table if not exists maotao_private.registrations (
  bucket text primary key, started timestamptz not null, attempts int not null
);
alter table maotao_private.profiles enable row level security;
alter table maotao_private.works enable row level security;
alter table maotao_private.events enable row level security;
alter table maotao_private.registrations enable row level security;
revoke all on all tables in schema maotao_private from public, anon, authenticated;

-- Accessible only from the hosted signup function. Bucket IDs rotate every hour.
create or replace function public.mt_signup_limit(p_bucket text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare attempts_now integer;
begin
  if p_bucket is null or p_bucket !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from maotao_private.registrations where started < now() - interval '2 hours';
  insert into maotao_private.registrations as r (bucket, started, attempts) values (p_bucket,now(),1)
    on conflict (bucket) do update set attempts = r.attempts + 1
    returning attempts into attempts_now;
  return attempts_now <= 10;
end; $$;

create or replace function maotao_private.actor()
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid();
begin
  if u is null or not exists (
    select 1 from maotao_private.profiles p where p.owner=u
    and p.handle=auth.jwt()->'app_metadata'->>'maotao_handle'
  ) then raise exception 'mt_login_required' using errcode='42501'; end if;
  return u;
end; $$;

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
  return (select jsonb_build_object('handle',p.handle,'nickname',p.nickname,'avatar',p.avatar,'bio',p.bio,
    'pets', (select count(*) from maotao_private.works where owner=u and kind='pet' and live),
    'keyboards', (select count(*) from maotao_private.works where owner=u and kind='keyboard' and live),
    'likes', (select count(*) from maotao_private.events e join maotao_private.works w on w.id=e.work_id where w.owner=u and e.action='like'),
    'downloads', (select count(*) from maotao_private.events e join maotao_private.works w on w.id=e.work_id where w.owner=u and e.action='download'))
    from maotao_private.profiles p where p.owner=u and p.handle=h);
end; $$;

create or replace function public.mt_profile(p_nickname text, p_avatar int, p_bio text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor();
begin
  update maotao_private.profiles set nickname=btrim(p_nickname),avatar=p_avatar,bio=btrim(p_bio) where owner=u;
  return public.mt_me();
end; $$;

-- Accept only the component the creator explicitly publishes. Never publish a full local save.
create or replace function maotao_private.checked_design(k text, d jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  valid text[];
  field text;
  val jsonb;
  t text;
  header bytea;
begin
  if k is null or k not in ('pet','keyboard') or d is null or jsonb_typeof(d)<>'object'
    or octet_length(d::text)>5242880 then raise exception 'mt_bad_design'; end if;
  if k='pet' then
    if d->>'species' is distinct from 'cat' or coalesce(d->>'coat','')='' or coalesce(d->>'length','') not in ('short','long','auto') then raise exception 'mt_bad_design'; end if;
    valid:=array['species','nativeHat','coat','length','volume','ruff','tail','chest','crownFur','groom','furStyle','headSize','eyeSize','earSize','bodyW','eyeStyle','eyeColor','hat','fur','bib','stripe','pattern','eye','head','body','tailPaint','armL','armR'];
  else
    if coalesce(d->>'layout','') not in ('65','104') or coalesce(d->>'shape','') not in ('round','soft','square') then raise exception 'mt_bad_design'; end if;
    valid:=array['layout','leftMouse','mugStyle','mugColor','strength','theme','shell','main','mods','accent','shape','charm','rainbow','multi','ambient','light','shine','keys','icons'];
  end if;
  for field,val in select * from jsonb_each(d) loop
    if not field=any(valid) then raise exception 'mt_bad_design'; end if;
    t:=val#>>'{}';
    if field in ('head','body','tailPaint','armL','armR') then
      if jsonb_typeof(val)<>'string' then raise exception 'mt_bad_paint'; end if;
      if t='' then continue; end if;
      if octet_length(t)>=1600000 or left(t,22)<>'data:image/png;base64,' or length(t)<66 then raise exception 'mt_bad_paint'; end if;
      header:=decode(substr(t,23,44),'base64');
      if encode(substring(header from 1 for 16),'hex')<>'89504e470d0a1a0a0000000d49484452'
        or get_byte(header,16)<>0 or get_byte(header,17)<>0 or get_byte(header,20)<>0 or get_byte(header,21)<>0
        or (get_byte(header,18)*256+get_byte(header,19)) not between 1 and 1024
        or (get_byte(header,22)*256+get_byte(header,23)) not between 1 and 1024
        or substr(t,23) ~ '[^A-Za-z0-9+/=]' then raise exception 'mt_bad_paint'; end if;
    elsif field in ('keys','icons') then
      if jsonb_typeof(val)<>'object' or octet_length(val::text)>8192 then raise exception 'mt_bad_design'; end if;
      if exists(select 1 from jsonb_each_text(val) as kv where kv.key !~ '^[A-Z][a-zA-Z0-9]{0,22}$' or kv.value is null or
        (case when field='keys' then kv.value !~ '^#[a-fA-F0-9]{6}$' else kv.value not in ('paw','star','heart') end))
        then raise exception 'mt_bad_design'; end if;
    elsif field in ('nativeHat','leftMouse','rainbow','multi','ambient') then
      if jsonb_typeof(val)<>'boolean' then raise exception 'mt_bad_design'; end if;
    elsif field in ('theme','strength','volume','ruff','tail','chest','crownFur','headSize','eyeSize','earSize','bodyW') then
      if jsonb_typeof(val)<>'number' or (t::numeric not between 0 and 150) then raise exception 'mt_bad_design'; end if;
    elsif jsonb_typeof(val)<>'string' or t !~ '^(#[a-fA-F0-9]{6}|[A-Za-z0-9_]{1,25})$' then
      raise exception 'mt_bad_design';
    end if;
  end loop;
  return d;
end; $$;

create or replace function public.mt_publish(p_kind text, p_name text, p_design jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor(); created uuid;
begin
  perform 1 from maotao_private.profiles where owner=u for update;
  if (select count(*) from maotao_private.works where owner=u)>=40 then raise exception 'mt_quota'; end if;
  insert into maotao_private.works(owner,kind,name,design)
    values(u,p_kind,btrim(p_name),maotao_private.checked_design(p_kind,p_design)) returning id into created;
  return created;
end; $$;

create or replace function public.mt_visibility(p_id uuid,p_live boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor();
begin
  update maotao_private.works set live=p_live where owner=u and id=p_id;
  if not found then raise exception 'mt_missing'; end if;
  return p_live;
end; $$;

create or replace function public.mt_remove(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor();
begin
  delete from maotao_private.works where id=p_id and owner=u and not live;
  if not found then raise exception 'mt_missing'; end if;
  return true;
end; $$;

create or replace function maotao_private.counts(w uuid, u uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('likes',count(*) filter (where action='like'),
    'downloads',count(*) filter (where action='download'),
    'liked',coalesce(bool_or(actor=u and action='like'),false))
  from maotao_private.events where work_id=w;
$$;

create or replace function public.mt_activity(p_id uuid,p_action text,p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor(); creator uuid;
begin
  select owner into creator from maotao_private.works where id=p_id and live for update;
  if not found then raise exception 'mt_missing'; end if;
  if creator=u or p_action is null or p_action not in ('like','download') or p_on is null
     or (p_action='download' and not p_on) then raise exception 'mt_bad_action'; end if;
  if p_on then
    insert into maotao_private.events(work_id,actor,action) values(p_id,u,p_action) on conflict do nothing;
  else
    delete from maotao_private.events where work_id=p_id and actor=u and action='like';
  end if;
  return maotao_private.counts(p_id,u);
end; $$;

-- The list is paged and omits the five PNGs. Fetch full-size designs individually.
create or replace function public.mt_gallery(p_kind text,p_mine boolean default false,p_offset integer default 0,
  p_search text default '',p_style text default '',p_layout text default '')
returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid();
begin
  if p_mine then u:=maotao_private.actor(); end if;
  if p_kind not in ('keyboard','pet') or p_offset is null or p_offset < 0 or p_offset > 50000 then raise exception 'mt_bad_page'; end if;
  return query
    select jsonb_build_object('id',w.id,'kind',w.kind,'name',w.name,'author',p.nickname,'avatar',p.avatar,
      'mine',coalesce(w.owner=u,false),'live',w.live,'created',w.created_at,
      'painted',coalesce(w.design->>'head','')<>'' or coalesce(w.design->>'body','')<>''
        or coalesce(w.design->>'tailPaint','')<>'' or coalesce(w.design->>'armL','')<>'' or coalesce(w.design->>'armR','')<>'',
      'data',w.design-array['head','body','tailPaint','armL','armR'])
      || maotao_private.counts(w.id,u)
    from maotao_private.works w join maotao_private.profiles p on p.owner=w.owner
    where w.kind=p_kind and (case when p_mine then w.owner=u else w.live end)
      and (p_search='' or strpos(lower(w.name||' '||p.nickname),lower(left(p_search,60)))>0)
      and (p_style='' or p_style=case when w.kind='keyboard' then w.design->>'shape'
        when w.design->>'length'='long' then w.design->>'furStyle' else w.design->>'length' end)
      and (p_layout='' or w.design->>'layout'=p_layout)
    order by w.created_at desc,w.id desc limit 13 offset p_offset;
end; $$;

create or replace function public.mt_work(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
  select jsonb_build_object('id',w.id,'kind',w.kind,'name',w.name,'author',p.nickname,'avatar',p.avatar,
    'mine',coalesce(w.owner=u,false),'live',w.live,'created',w.created_at,'data',w.design)
    || maotao_private.counts(w.id,u) into result
  from maotao_private.works w join maotao_private.profiles p on p.owner=w.owner
  where w.id=p_id and (w.live or w.owner=u);
  if not found then raise exception 'mt_missing'; end if;
  return result;
end; $$;

revoke all on all functions in schema maotao_private from public, anon, authenticated;
revoke all on function public.mt_signup_limit(text) from public, anon, authenticated;
grant execute on function public.mt_signup_limit(text) to service_role;
revoke all on function public.mt_me(), public.mt_profile(text,int,text), public.mt_publish(text,text,jsonb),
  public.mt_visibility(uuid,boolean), public.mt_remove(uuid), public.mt_activity(uuid,text,boolean),
  public.mt_gallery(text,boolean,int,text,text,text), public.mt_work(uuid) from public, anon, authenticated;
grant execute on function public.mt_me(), public.mt_profile(text,int,text), public.mt_publish(text,text,jsonb),
  public.mt_visibility(uuid,boolean), public.mt_remove(uuid), public.mt_activity(uuid,text,boolean) to authenticated;
grant execute on function public.mt_gallery(text,boolean,int,text,text,text), public.mt_work(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
select 'maotao_gallery_v1_ready' as migration_status;
