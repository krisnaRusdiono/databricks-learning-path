// Lesson for level-4-advanced/ch22-cost-and-operations.md.
LESSONS.push({
  id: 'ch22',
  title: 'Ch 22: Cost and operations',
  intro: 'Where the money goes and how to keep it there: DBUs and cloud costs, billing queries on system tables, guardrails like cluster policies and budgets, cost levers ranked by impact, and a runbook for the failures you will meet.',
  missions: [
    {type: 'mcq', title: 'Where the money goes', hint: 'Who do you pay, and what drives it?',
     items: [
      {q: 'DBUs (Databricks units) are paid to…', o: ['Your cloud provider', 'Databricks', 'Nobody', 'The storage vendor'], a: 1, why: 'Driven by compute type, size, hours and features such as Photon and serverless.'},
      {q: 'On classic compute, the VMs themselves are paid to…', o: ['Databricks', 'Your cloud provider', 'Both twice', 'Included in DBUs'], a: 1, why: 'Serverless prices include the VM cost.'},
      {q: 'A nightly ETL job runs on an all-purpose cluster. Moving it to job compute…', o: ['Costs more per DBU', 'Costs much less per DBU for the same work', 'Costs the same', 'Is not allowed'], a: 1, why: 'All-purpose is priced for interactive work. SQL warehouse rates depend on tier (classic, pro, serverless), and serverless rates include the VMs, so compare total cost, not the DBU rate alone.'},
      {q: 'Storage costs grow because of…', o: ['Only new data', 'Data size, old versions kept (no VACUUM) and small files', 'Grants', 'Dashboards'], a: 1, why: 'Network costs come from data leaving a region and NAT gateways.'}]},

    {type: 'mcq', title: 'Billing queries', hint: 'Reading system.billing tables.',
     items: [
      {q: 'Which two system tables give estimated cost?', o: ['system.access.audit and system.lakeflow.jobs', 'system.billing.usage and system.billing.list_prices', 'system.billing.usage only', 'information_schema.tables'], a: 1, why: 'Usage has quantities; list_prices has prices per SKU over time.'},
      {q: 'Which field links spend to a job?', o: ['custom_tags', 'usage_metadata.job_id', 'sku_name', 'usage_date'], a: 1, why: 'Join to system.lakeflow.jobs for names.'},
      {q: 'Why does the join to list_prices check price_start_time and price_end_time?', o: ['Style', 'Prices change over time; each usage row must use the price valid at that moment', 'To filter by team', 'Performance only'], a: 1, why: 'Otherwise one usage row can match several prices.'},
      {q: 'Does list_prices give the price your company actually pays?', o: ['Yes', 'No: list prices, not your negotiated discount', 'Only on serverless', 'Only on AWS'], a: 1, why: 'Hence "estimated list cost".'},
      {q: 'Cost per team needs…', o: ['Nothing', 'A tag on compute (custom_tags) or a serverless budget policy', 'A row filter', 'A separate metastore'], a: 1, why: "<code>u.custom_tags['team']</code> groups spend by team."},
      {q: 'Costs jumped 40%. Fastest first query?', o: ['Read every job definition', 'Usage grouped by day and product, then drill down by job and tag', 'Restart all clusters', 'Check audit logs'], a: 1, why: 'Find when and where, then who.'}],
     explain: `<pre><code>SELECT u.usage_date, u.billing_origin_product,
       SUM(u.usage_quantity)                     AS dbus,
       SUM(u.usage_quantity * p.pricing.default) AS est_list_cost
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name
 AND u.usage_start_time &gt;= p.price_start_time
 AND (p.price_end_time IS NULL OR u.usage_start_time &lt; p.price_end_time)
WHERE u.usage_date &gt;= current_date() - 30
GROUP BY ALL
ORDER BY u.usage_date, est_list_cost DESC;</code></pre>`},

    {type: 'mcq', title: 'Guardrails', hint: 'Which guardrail prevents it?',
     options: ['Cluster policy', 'Tags and budget policies', 'Budgets and alerts', 'Auto stop on warehouses', 'Job compute instead of all-purpose', 'Predictive optimization'],
     items: [
      {q: 'Engineers keep creating 40-node all-purpose clusters with no auto termination.', a: 0, why: 'Limit size, force auto termination, require tags.'},
      {q: 'Nobody can tell which team owns half the spend.', a: 1, why: 'Untraceable spend.'},
      {q: 'Finance wants an email when the marketing team crosses its monthly threshold.', a: 2, why: 'No surprise bills.'},
      {q: 'A SQL warehouse ran idle all night.', a: 3, why: 'Stops after minutes without queries.'},
      {q: 'Scheduled ETL runs on an interactive cluster at interactive prices.', a: 4, why: 'Job compute is cheaper per DBU.'},
      {q: 'Nobody remembers to run VACUUM and OPTIMIZE.', a: 5, why: 'Databricks runs them for managed tables.'}],
     explain: `<pre><code>{
  "cluster_type":            {"type": "fixed", "value": "job"},
  "autoscale.max_workers":   {"type": "range", "maxValue": 20},
  "node_type_id":            {"type": "allowlist", "values": ["m6i.xlarge", "m6i.2xlarge"]},
  "aws_attributes.availability": {"type": "fixed", "value": "SPOT_WITH_FALLBACK"},
  "custom_tags.cost_center": {"type": "unlimited", "isOptional": false}
}</code></pre><p>An AWS-shaped policy for production jobs; node types differ per cloud.</p>`},

    {type: 'order', title: 'Cost levers by usual impact', hint: 'Biggest savings first.',
     steps: ['Turn off what is idle (auto termination, auto stop)', 'Use the right compute type (job or serverless, not all-purpose)', 'Read less data (clustering, compaction, select columns, filter early)', 'Run less often (does it really need hourly?)', 'Process incrementally instead of full rebuilds', 'Right-size from Spark UI evidence', 'Spot instances for fault-tolerant batch workers'],
     doneMsg: 'Stop idle compute first: it is the cheapest saving there is.'},

    {type: 'mcq', title: 'The runbook', hint: 'Symptom → most likely first check.',
     items: [
      {q: 'A job that takes 20 minutes now takes 2 hours.', o: ['Delete the checkpoint', 'Compare this run\'s Spark UI with a normal run: volume jump, new hot key, small files, VM shortage', 'Double the cluster', 'Grant MODIFY'], a: 1, why: 'Evidence before fixes.'},
      {q: 'A stream is falling behind.', o: ['Check lastProgress: input rate vs processed rate', 'Restart it hourly', 'VACUUM the source', 'Disable the watermark'], a: 0, why: 'Causes: volume spike, state growth, slow sink.'},
      {q: 'A user cannot see a table.', o: ['Make them admin', 'SHOW GRANTS, parent USE privileges, workspace binding', 'Restart the warehouse', 'Clone the table'], a: 1, why: 'Usually a missing USE SCHEMA or the wrong group.'},
      {q: 'The dashboard is slow only at 9 a.m.', o: ['Bigger cluster size', 'Check warehouse queue time: add clusters for concurrency', 'OPTIMIZE nightly', 'Use a temp view'], a: 1, why: 'Queuing means too few clusters, not too small ones.'},
      {q: 'A job failed overnight.', o: ['Rerun blindly', 'Read the run output and which task failed: upstream schema change, permissions, out of memory, missing files', 'Delete the job', 'Disable retries'], a: 1, why: 'Find the task and the error first.'}]},

    {type: 'check', title: 'Do it for real', hint: 'System tables may need a trial or company workspace. If yours has none, write the query and what you expect it to show.',
     tasks: [
      {title: 'Find the billing tables', how: '<pre><code>%sql\nSHOW TABLES IN system.billing;\nDESCRIBE system.billing.usage;</code></pre>Note the columns you will need: usage_date, sku_name, usage_quantity, usage_metadata, custom_tags.'},
      {title: 'Cost per day and product', how: 'Run the 30-day query from the "Billing queries" mission. Which product costs most?'},
      {title: 'Top 10 jobs', how: 'Group by <code>u.usage_metadata.job_id</code> for this month, then join <code>system.lakeflow.jobs</code> to see job names.'},
      {title: 'Check your own compute settings', how: 'Open your cluster or warehouse: confirm auto termination or auto stop is on, and add a <code>team</code> tag if the UI allows it.'},
      {title: 'Write a mini runbook', how: 'For your Capstone 1 pipeline, write one line each: job failed, job slow, costs jumped, user cannot see table. What would you check first?'}],
     explain: `<p>Capstone 3 turns these queries into a cost dashboard and this runbook into a five-failure document.</p>`}
  ],
  summary: `
    <h3>Cost sources</h3>
    <p>DBUs to Databricks; VMs, storage and network to your cloud (serverless includes VMs). Job compute costs far less per DBU than all-purpose; SQL warehouse rates depend on tier, and serverless includes VMs, so compare total cost.</p>
    <h3>Billing queries</h3>
    <p>system.billing.usage × system.billing.list_prices (price valid at usage time) = estimated list cost by product, job (usage_metadata.job_id) and tag (custom_tags). Names from system.lakeflow.jobs. List price, not your discount.</p>
    <h3>Guardrails</h3>
    <p>Cluster policies, tags and budget policies, budgets and alerts, warehouse auto stop, job compute, predictive optimization.</p>
    <h3>Levers</h3>
    <p>Stop idle compute, right compute type, read less, run less often, process incrementally, right-size from evidence, spot workers.</p>
    <h3>Runbook</h3>
    <p>Failed: run output and task. Slow: compare Spark UI with a normal run. Stream behind: lastProgress rates. Costs: usage by product, job, tag. Cannot see table: grants, USE privileges, binding. 9 a.m. slowness: queue time, add clusters.</p>`
});
