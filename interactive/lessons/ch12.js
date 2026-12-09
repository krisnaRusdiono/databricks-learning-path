// Lesson for level-2-associate/ch12-sql-dashboards-performance-cost.md.
// Exam: Section 6, Troubleshooting, Monitoring and Optimization (10%), and compute choices.
LESSONS.push({
  id: 'ch12',
  title: 'Ch 12: SQL, dashboards, cost',
  intro: 'The analyst side of the platform and the art of fixing slow things: the Databricks SQL toolbox, charts and dashboards, diagnosing slow queries, the performance checklist, warehouse sizing and cost levers.',
  missions: [
    {type: 'mcq', title: 'The analytics toolbox', hint: 'Which tool?',
     options: ['SQL editor', 'Query parameters', 'AI/BI dashboard', 'Alert', 'Genie space', 'Query profile', 'JDBC/ODBC connector'],
     items: [
      {q: 'Business users ask "what were sales in Bali last week?" in plain words.', a: 4, why: 'Curate tables, instructions and sample questions for it.'},
      {q: 'Email the sales team when yesterday\'s revenue falls below half the 7-day average.', a: 3, why: 'An alert checks a query on a schedule and notifies on a condition.'},
      {q: 'One query that serves any region the viewer picks.', a: 1, why: 'WHERE region = :region.'},
      {q: 'Find which join made a SQL query slow.', a: 5, why: 'Step-by-step breakdown of where time went.'},
      {q: 'Power BI reads Gold tables.', a: 6, why: 'Through a SQL warehouse.'},
      {q: 'A revenue overview canvas with filters for managers.', a: 2, why: 'Datasets plus visualisations, filters and text.'}],
     explain: `<p>Databricks SQL = SQL editor + SQL warehouses (Classic, Pro, Serverless) + parameters + AI/BI dashboards + alerts + Genie + query history and profile + BI connectors. All governed by Unity Catalog.</p>`},

    {type: 'mcq', title: 'Pick the chart', hint: 'Match the question to the visualisation.',
     options: ['Counter', 'Line', 'Bar', 'Scatter', 'Heatmap', 'Funnel', 'Map', 'Table'],
     items: [
      {q: 'Today\'s revenue, one big number.', a: 0, why: 'Put it at the top.'},
      {q: 'Revenue per day over the last 90 days.', a: 1, why: 'Change over time.'},
      {q: 'Compare revenue across 12 product categories.', a: 2, why: 'Categories.'},
      {q: 'Visit → cart → checkout → paid drop-off.', a: 5, why: 'Steps.'},
      {q: 'Does basket size relate to discount size?', a: 3, why: 'Two numbers.'},
      {q: 'Orders by hour of day and weekday.', a: 4, why: 'Intensity across two categories.'},
      {q: 'Exact order values finance must look up.', a: 7, why: 'Tables are for lookup.'}],
     explain: `<p>Design tips: the key number on top, filters so one dashboard serves many, point at <b>Gold</b> tables or materialized views, serverless warehouse with scheduled refreshes, and check that viewers have data access (or that the dashboard runs with the publisher's credentials).</p>`},

    {type: 'mcq', title: 'Why is it slow?', hint: 'Symptom → cause → fix.',
     items: [
      {q: 'One task runs 20 times longer than the rest of its stage.', o: ['Small files', 'Data skew: one key has far more rows', 'Missing GRANT', 'Photon'], a: 1, why: 'Let AQE handle skew, broadcast the small side, or salt the hot key.'},
      {q: 'The query profile shows 98% of files read and none pruned.', o: ['Cluster the table on the filter column, and avoid functions on it in filters', 'More warehouse clusters', 'VACUUM', 'A Python UDF'], a: 0, why: 'WHERE year(order_date) = 2025 can block skipping; use a date range instead.'},
      {q: 'A join outputs 50 times more rows than both inputs.', o: ['Healthy', 'A wrong or non-unique join key (row explosion)', 'Skew', 'Spill'], a: 1, why: 'Check the keys.'},
      {q: 'Gigabytes spilled to disk.', o: ['Bigger workers or warehouse size, reduce data earlier, more shuffle partitions', 'More users', 'A dashboard', 'A temp view'], a: 0, why: 'Partitions do not fit in memory.'},
      {q: 'Python code is very slow on large data.', o: ['Row-by-row Python UDF: replace with built-ins or a Pandas UDF', 'Small files', 'A watermark', 'BROWSE'], a: 0, why: 'Built-ins run inside the optimiser.'},
      {q: 'Thousands of tiny files.', o: ['OPTIMIZE or predictive optimization', 'More clusters', 'CROSS JOIN', 'Genie'], a: 0, why: 'The small-file problem.'}],
     explain: `<p>Read the query profile in order: files and bytes pruned, time per operator, spill, rows out of joins, queued time. <b>Measure first, then tune.</b></p>`},

    {type: 'order', title: 'The performance checklist', hint: 'Order these from the first thing to do to the last resort.',
     steps: ['Read the query profile or Spark UI to find the slow step', 'Filter early and select only the columns you need', 'Keep files healthy and cluster on filter columns (OPTIMIZE, liquid clustering)', 'Broadcast small tables; prefer built-ins to UDFs', 'Right-size compute (bigger workers for spill, autoscaling for variable load)'],
     doneMsg: 'Measure, reduce data, fix layout, fix the code, then pay for more compute.',
     explain: `<p>The full list: Delta tables, filter early, avoid SELECT * on wide tables, OPTIMIZE and liquid clustering, Photon or serverless, broadcast small tables, built-ins over UDFs, fresh statistics (ANALYZE TABLE t COMPUTE STATISTICS), AQE on, right-size compute, and read the profile before changing anything.</p>`},

    {type: 'mcq', title: 'Warehouses and cost', hint: 'Size vs clusters, and the money levers.',
     items: [
      {q: 'Fifty analysts log in at 9 a.m. and queries queue. Change?', o: ['A bigger size', 'More max clusters (scaling)', 'Photon off', 'Smaller size'], a: 1, why: 'More clusters fixes queueing; it does not make one heavy query faster.'},
      {q: 'One heavy query is slow and spills, with no queue.', o: ['More clusters', 'A bigger size (2X-Small up to 4X-Large)', 'An alert', 'Genie'], a: 1, why: 'Size helps single heavy queries.'},
      {q: 'A warehouse sits idle most of the day.', o: ['Largest size', 'Serverless with a short auto stop', 'Classic, always on', 'More clusters'], a: 1, why: 'Pay only when used.'},
      {q: 'Your second run of a query is suddenly fast. Careful: why?', o: ['It got optimised forever', 'Query result caching; test on a fresh query or with caching off', 'Photon learned', 'Skew vanished'], a: 1, why: 'A fair comparison needs a cold run.'},
      {q: 'Which system table shows who spends what?', o: ['system.billing.usage', 'system.access.audit', 'information_schema.tables', 'event_log()'], a: 0, why: 'Combine with tags for chargeback.'},
      {q: 'Enforce tags, size caps and auto termination on every cluster.', o: ['Cluster policies', 'Genie', 'Alerts', 'Widgets'], a: 0, why: 'Other levers: auto termination, job compute, autoscaling, right-sized warehouses, predictive optimization.'}],
     explain: `<table><tr><th>Symptom</th><th>Change</th></tr><tr><td>Single queries slow, spill, heavy</td><td>Bigger size</td></tr><tr><td>Many users queue</td><td>More max clusters</td></tr><tr><td>Idle most of the day</td><td>Serverless, short auto stop</td></tr></table>`},

    {type: 'check', title: 'Do it for real', hint: 'In Free Edition\'s SQL area.',
     tasks: [
      {title: 'Write a parameterised query', how: '<pre><code>SELECT pickup_zip, COUNT(*) AS trips, ROUND(AVG(fare_amount), 2) AS avg_fare\nFROM samples.nyctaxi.trips\nWHERE fare_amount &gt;= :min_fare\nGROUP BY pickup_zip ORDER BY trips DESC LIMIT 10</code></pre>Run it with two different values.'},
      {title: 'Read its query profile', how: 'Query history → your query → query profile. Find files read vs pruned and the slowest operator.'},
      {title: 'Build a dashboard', how: 'New → Dashboard. Add a dataset from your query, a counter for total trips, a bar chart per zip and a filter for min_fare.'},
      {title: 'Create an alert', how: 'Make a query returning one number (e.g. trips with fare_amount &gt; 100) and an alert when it is above 0.'},
      {title: 'Try Genie', how: 'Create a Genie space on samples.nyctaxi.trips and ask "which pickup zip has the most trips?". Check its SQL.'},
      {title: 'See filter pushdown break', how: 'Compare the profiles of <code>WHERE year(tpep_pickup_datetime) = 2016</code> and <code>WHERE tpep_pickup_datetime &gt;= \'2016-01-01\' AND tpep_pickup_datetime &lt; \'2017-01-01\'</code>.'}],
     explain: `<p>You used the whole analyst toolbox and read a real query profile.</p>`}
  ],
  summary: `
    <h3>Toolbox</h3>
    <p>SQL editor, SQL warehouses, query parameters, AI/BI dashboards, alerts, Genie, query history and profile, JDBC/ODBC for BI tools.</p>
    <h3>Dashboards</h3>
    <p>Counter, line, bar, pie/stacked bar, scatter, heatmap, funnel, map, table. Key number first, filters, Gold tables, serverless and scheduled refresh, check viewer access.</p>
    <h3>Slow queries</h3>
    <p>Small files → OPTIMIZE; no pruning → clustering, no functions on filter columns; skew → AQE, broadcast, salt; spill → bigger workers, less data, more partitions; slow join → broadcast, check keys for row explosion; Python UDF → built-ins; recomputation → cache or materialise; driver crash → no collect().</p>
    <h3>Checklist and cost</h3>
    <p>Measure first. Delta, filter early, cluster, Photon or serverless, broadcast, built-ins, statistics, AQE, right-size. Warehouses: size for heavy queries, clusters for queueing, serverless with short auto stop for idle. Cost levers: auto termination, job compute, autoscaling, right sizing, policies, tags, system.billing.usage, predictive optimization. Beware result caching in tests.</p>`
});
