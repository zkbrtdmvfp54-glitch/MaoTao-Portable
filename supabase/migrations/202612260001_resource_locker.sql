-- Apply after the account migrations. The anonymous role has no access.
-- Personal save slots have no authority over public profiles or other users.
begin;

create table if not exists maotao_private.resource_locker (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  payload jsonb,
  touched_at timestamptz not null default now()
);
create table if not exists maotao_private.resource_receipts (
  owner uuid references maotao_private.resource_locker(owner) on delete cascade,
  device text not null check (device ~ '^[0-9a-f]{32}$'),
  receipt text not null check (receipt ~ '^[0-9a-f]{32}$'),
  revision bigint not null,
  primary key(owner,device)
);
alter table maotao_private.resource_locker enable row level security;
alter table maotao_private.resource_receipts enable row level security;
revoke all on maotao_private.resource_locker,maotao_private.resource_receipts from public,anon,authenticated;

-- Always bind to the verified JWT. p_owner is an assertion about the
-- intended account, never a selector supplied by the client.
create or replace function public.mt_locker_read(p_owner uuid,p_device text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
  if u is null or p_owner is distinct from u or p_device is null or p_device !~ '^[0-9a-f]{32}$' then
    raise exception 'mt_login_required' using errcode='42501';
  end if;
  select jsonb_build_object('revision',l.revision,'value',l.payload,'receipt',r.receipt)
  into result from maotao_private.resource_locker l
    left join maotao_private.resource_receipts r on r.owner=u and r.device=p_device
    where l.owner=u;
  return coalesce(result,jsonb_build_object('revision',0,'value',null,'receipt',null));
end $$;

create or replace function public.mt_locker_write(p_owner uuid,p_device text,p_revision bigint,p_receipt text,p_value jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=auth.uid(); v bigint; prior text;
begin
  if u is null or p_owner is distinct from u then
    raise exception 'mt_login_required' using errcode='42501';
  end if;
  if p_device is null or p_device !~ '^[0-9a-f]{32}$'
      or p_receipt is null or p_receipt !~ '^[0-9a-f]{32}$'
      or p_revision is null or p_revision < 0
      or jsonb_typeof(p_value) is distinct from 'object'
      or octet_length(p_value::text)>215000
      or p_value->'schema' is distinct from '1'::jsonb
      or jsonb_typeof(p_value->'fish') is distinct from 'number'
      or (p_value->>'fish') !~ '^[0-9]{1,10}$' or (p_value->>'fish')::numeric>9000000000
      or jsonb_typeof(p_value->'items') is distinct from 'array'
      or jsonb_typeof(p_value->'slots') is distinct from 'array' or jsonb_array_length(p_value->'slots')<>3
      or jsonb_typeof(p_value->'progress') is distinct from 'object'
      or jsonb_typeof(p_value->'wearing') is distinct from 'object'
      or jsonb_typeof(p_value->'collections') is distinct from 'object'
      or jsonb_typeof(p_value->'paid') is distinct from 'object'
      or jsonb_typeof(p_value->'credits') is distinct from 'array'
      or jsonb_typeof(p_value->'rod') is distinct from 'string'
      or p_value - array['schema','fish','rod','items','slots','wearing','collections','paid','credits','progress'] <> '{}'::jsonb
      or (p_value->'progress') - array['pins','papers','ride','bubbleBest','bubbleStars','pianoBest','pianoStars'] <> '{}'::jsonb then
    raise exception 'mt_bad_resource' using errcode='22023';
  end if;
  insert into maotao_private.resource_locker(owner) values(u) on conflict (owner) do nothing;
  select revision into v from maotao_private.resource_locker where owner=u for update;
  select receipt into prior from maotao_private.resource_receipts where owner=u and device=p_device;
  -- A stale write cannot overwrite even one field. The caller re-reads the
  -- row including its last receipt before computing any new wallet delta.
  if v<>p_revision or prior=p_receipt then
    return jsonb_build_object('conflict',true,'revision',v);
  end if;
  v:=v+1;
  update maotao_private.resource_locker set revision=v,payload=p_value,touched_at=now() where owner=u;
  insert into maotao_private.resource_receipts(owner,device,receipt,revision)
    values(u,p_device,p_receipt,v) on conflict(owner,device)
    do update set receipt=excluded.receipt,revision=excluded.revision;
  return jsonb_build_object('revision',v,'receipt',p_receipt);
end $$;

revoke all on function public.mt_locker_read(uuid,text),public.mt_locker_write(uuid,text,bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.mt_locker_read(uuid,text),public.mt_locker_write(uuid,text,bigint,text,jsonb) to authenticated;
commit;
