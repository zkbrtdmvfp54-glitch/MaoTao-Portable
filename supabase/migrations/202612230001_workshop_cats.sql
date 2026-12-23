-- Static portraits ship with the web and desktop catalog. Existing likes and
-- downloads are keyed by slug and must be retained on subsequent deployments.
insert into maotao_private.curated_works(kind,slug) values
  ('pet','xiaoguai'), ('pet','xiaoba')
on conflict (kind,slug) do nothing;
