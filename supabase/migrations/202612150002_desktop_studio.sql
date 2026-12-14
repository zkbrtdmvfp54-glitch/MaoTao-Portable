-- Support the extra appearance knobs in the desktop paint studio.
-- Only visual properties are accepted. Paint goes through the normal five PNG validators.
begin;
create or replace function public.mt_publish(p_kind text, p_name text, p_design jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid:=maotao_private.actor(); created uuid; data jsonb; extra jsonb; field text; val jsonb;
begin
  if jsonb_typeof(p_design) is distinct from 'object' or octet_length(p_design::text)>5242880 then
    raise exception 'mt_bad_design';
  end if;
  data:=maotao_private.checked_design(p_kind,p_design-'studio');
  if p_design?'studio' then
    extra:=p_design->'studio';
    if p_kind<>'pet' or data->>'coat' is distinct from 'custom' or jsonb_typeof(extra)<>'object'
      or octet_length(extra::text)>4096 then raise exception 'mt_bad_design'; end if;
    for field,val in select * from jsonb_each(extra) loop
      if field in ('calicoColor','innerColor','noseColor','eyeLeft','eyeRight','blushColor','lineColor') then
        if jsonb_typeof(val)<>'string' or (val#>>'{}') !~ '^#[a-fA-F0-9]{6}$' then raise exception 'mt_bad_design'; end if;
      elsif field in ('tabby','spots','vanCap','lightMuzzle','lightBib','tuxedo','whiteSocks','calicoPatches',
                      'points','showInnerEar','showNoseMouth','blushEnabled','shaded','earTufts') then
        if jsonb_typeof(val)<>'boolean' then raise exception 'mt_bad_design'; end if;
      elsif field in ('blushStrength','furScale','faceSpread','sockHeight','patternIntensity','headW','earSpread','eyeSpread','eyeTilt','tailThick') then
        if jsonb_typeof(val)<>'number' or (val#>>'{}')::numeric not between -1 and 150 then raise exception 'mt_bad_design'; end if;
      elsif field in ('facePattern','bodyPattern','tailPattern') then
        if jsonb_typeof(val)<>'string' or (val#>>'{}') not in ('auto','none','bicolor_v','colorpoint','bangs_center',
          'bangs_side','calico_face','cow_patch','tabby_mask','saddle','shaded_back','tuxedo_bib','tabby_mackerel',
          'calico','tortie','tip','rings','bicolor') then raise exception 'mt_bad_design'; end if;
      else raise exception 'mt_bad_design';
      end if;
    end loop;
    data:=data||jsonb_build_object('studio',extra);
  end if;
  perform 1 from maotao_private.profiles where owner=u for update;
  if (select count(*) from maotao_private.works where owner=u)>=40 then raise exception 'mt_quota'; end if;
  insert into maotao_private.works(owner,kind,name,design)
    values(u,p_kind,btrim(p_name),data) returning id into created;
  return created;
end; $$;
revoke all on function public.mt_publish(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.mt_publish(text,text,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
select 'maotao_desktop_studio_ready' as migration_status;
