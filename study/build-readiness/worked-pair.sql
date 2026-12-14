-- Introductory example. These two scenarios each have one build, zero holds,
-- and the next delivery arrives after the build. The inputs are cutoff snapshots.
-- The general scheduling and reconciliation exercise belongs in readiness.sql.
WITH capacity AS (
  SELECT b.scenario, b.build_id, b.units, m.part,
         (s.gross - s.held) // m.per_unit AS kits
  FROM builds b
  JOIN scenarios c USING (scenario)
  JOIN bom m USING (assembly)
  JOIN stock s ON s.scenario=b.scenario AND s.part=m.part AND s.as_of=c.cutoff
  WHERE c.cohort='worked'
)
SELECT scenario, build_id, least(units,min(kits))::INTEGER AS stock_units,
       least(units,min(kits))::INTEGER AS projected_units,
       CASE WHEN min(kits)<units THEN 'short' ELSE 'stock' END AS state,
       CASE WHEN min(kits)<units THEN arg_min(part,kits) END AS attention_part
FROM capacity
GROUP BY scenario, build_id, units
ORDER BY scenario, build_id;
