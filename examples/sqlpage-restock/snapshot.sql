-- Feed this file to psql on stdin. The report UUID comes from the SQLPage link.
BEGIN READ ONLY;
SELECT json_build_object(
    'report_id', id, 'status', status, 'top_sku', top_sku, 'top_units', top_units::text
)
FROM public.sales_reports
WHERE id = :'report_id'::uuid AND status = 'done'
  AND sku_count BETWEEN 1 AND row_count
  AND units >= row_count AND top_units > 0
  -- Each other product sold at least one unit and none outsold the winner.
  AND units BETWEEN top_units::numeric + sku_count - 1 AND top_units::numeric * sku_count;
COMMIT;
