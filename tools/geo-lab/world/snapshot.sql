WITH capped AS MATERIALIZED (
 SELECT e.id,e.updated_at,world_json(e) AS item
 FROM live_entities e
 WHERE e.geom && ST_MakeEnvelope($1,$2,$3,$4,4979)
 AND ($5::text[] IS NULL OR layer=ANY($5))
 AND ($6::text[] IS NULL OR h3_cell=ANY($6))
 ORDER BY updated_at DESC,id
 LIMIT least(5000,greatest(1,$7::int))+1
), page AS (
 SELECT * FROM capped ORDER BY updated_at DESC,id LIMIT least(5000,greatest(1,$7::int))
), result AS (
 SELECT coalesce(jsonb_agg(item ORDER BY updated_at DESC,id),'[]'::jsonb) entities,
 count(*)::int entity_count FROM page
)
SELECT entities,entity_count,(SELECT count(*) FROM capped)>entity_count truncated,
 at_time cursor_ts,seq max_seq,md5(entities::text) state_digest
FROM result CROSS JOIN world_clock;
