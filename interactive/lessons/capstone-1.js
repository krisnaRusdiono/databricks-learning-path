// Lesson for projects/capstone-1-coffee-shop-pipeline.md.
// A guided build in Free Edition: every step is copy-paste, tick it when it works.
LESSONS.push({
  id: 'capstone-1',
  title: 'Capstone 1: Coffee Shop Pipeline',
  intro: 'Build one end-to-end pipeline with your own hands: Bronze, Silver, Gold, automated, broken on purpose, restored, secured and visualised. It touches most Associate exam topics. Plan 8 to 12 hours over several sittings; your ticks are saved.',
  missions: [
    {type: 'check', title: 'Land the data and build Bronze', hint: 'Create a notebook called coffee_bronze. Each grey block is one cell.',
     tasks: [
      {title: 'Create the volume', how: '<pre><code>%sql\nCREATE VOLUME IF NOT EXISTS workspace.default.coffee</code></pre>'},
      {title: 'Generate sales batch 1', how: 'In a separate notebook called <b>coffee_data</b> (so the job never runs it). This makes 50 sales for 1 December, plus one duplicate and one row with no sale_id, on purpose.<pre><code>import json, random\nrandom.seed(1)\nbase = "/Volumes/workspace/default/coffee"\nproducts = ["latte", "espresso", "cappuccino", "mocha", "tea"]\n\ndef batch(n, day, start):\n    rows = [{"sale_id": start + i,\n             "sale_ts": f"2026-12-{day:02d} {8 + i % 10:02d}:{i % 60:02d}:00",\n             "product": random.choice(products),\n             "amount": str(random.choice([3.5, 4.0, 4.5, 5.25]))} for i in range(n)]\n    rows += [rows[0], {"sale_id": None, "sale_ts": f"2026-12-{day:02d} 12:00:00",\n                       "product": "latte", "amount": "4.0"}]\n    return "\\n".join(json.dumps(r) for r in rows)\n\ndbutils.fs.put(f"{base}/landing/sales_1.json", batch(50, 1, 1), True)</code></pre>'},
      {title: 'Ingest with Auto Loader into bronze_sales', how: '<pre><code>from pyspark.sql import functions as F\nbase = "/Volumes/workspace/default/coffee"\n(spark.readStream.format("cloudFiles")\n   .option("cloudFiles.format", "json")\n   .option("cloudFiles.schemaLocation", f"{base}/_chk/bronze/schema")\n   .load(f"{base}/landing")\n   .withColumn("_source_file", F.col("_metadata.file_path"))\n   .withColumn("_ingested_at", F.current_timestamp())\n .writeStream.option("checkpointLocation", f"{base}/_chk/bronze")\n   .trigger(availableNow=True)\n   .toTable("workspace.default.bronze_sales")).awaitTermination()</code></pre>'},
      {title: 'Check Bronze', how: '<pre><code>%sql\nSELECT COUNT(*) AS rows, COUNT(sale_id) AS with_id FROM workspace.default.bronze_sales</code></pre>Expect 52 rows, 51 with an id. Bronze keeps everything, mistakes included.'}],
     explain: `<p>Bronze is raw and complete: strings as received, plus <code>_source_file</code> and <code>_ingested_at</code> for lineage. The checkpoint means rerunning the cell loads nothing new.</p>`},

    {type: 'check', title: 'Build Silver and Gold', hint: 'A SQL notebook called coffee_transform.',
     tasks: [
      {title: 'Silver: types, no nulls, no duplicates', how: '<pre><code>CREATE OR REPLACE TABLE workspace.default.silver_sales AS\nSELECT CAST(sale_id AS BIGINT)        AS sale_id,\n       CAST(sale_ts AS TIMESTAMP)     AS sale_ts,\n       product,\n       CAST(amount AS DECIMAL(10, 2)) AS amount,\n       _source_file\nFROM workspace.default.bronze_sales\nWHERE sale_id IS NOT NULL\nQUALIFY ROW_NUMBER() OVER (PARTITION BY sale_id ORDER BY _ingested_at DESC) = 1;</code></pre>Expect 50 rows.'},
      {title: 'Gold: revenue per day', how: '<pre><code>CREATE OR REPLACE TABLE workspace.default.gold_daily_revenue AS\nSELECT CAST(sale_ts AS DATE) AS sale_date, COUNT(*) AS sales, SUM(amount) AS revenue\nFROM workspace.default.silver_sales\nGROUP BY ALL;</code></pre>'},
      {title: 'Gold: top products', how: '<pre><code>CREATE OR REPLACE TABLE workspace.default.gold_top_products AS\nSELECT product, COUNT(*) AS sales, SUM(amount) AS revenue\nFROM workspace.default.silver_sales\nGROUP BY product;</code></pre>'},
      {title: 'Document it', how: '<pre><code>COMMENT ON TABLE workspace.default.gold_daily_revenue IS \'Revenue per day from silver_sales. Refreshed by the coffee job.\';</code></pre>Then open the table in Catalog → Lineage and follow it back to the landing folder.'}],
     explain: `<p>Silver fixes types, drops bad rows and keeps one row per <code>sale_id</code>; Gold answers business questions. Rebuilding Silver with CREATE OR REPLACE is simple and idempotent; at scale you would MERGE only new rows (Ch 6) or use a declarative pipeline (Ch 9).</p>`},

    {type: 'check', title: 'Automate it', hint: 'Turn the notebooks into a scheduled job.',
     tasks: [
      {title: 'Create the job', how: 'Jobs &amp; Pipelines → Create → Job <b>coffee_daily</b>. Task <b>bronze</b> runs coffee_bronze; task <b>transform</b> runs coffee_transform and depends on bronze.'},
      {title: 'Schedule it', how: 'Add a trigger: Scheduled, daily at 06:00 in your time zone. (Or try File arrival on /Volumes/workspace/default/coffee/landing.)'},
      {title: 'Feed batch 2 and run', how: 'In coffee_data, add a cell <code>dbutils.fs.put(f"{base}/landing/sales_2.json", batch(40, 2, 51), True)</code>. Run the job. gold_daily_revenue now has two days.'},
      {title: 'Prove it is idempotent', how: 'Run the job again without new files. Row counts must not change: the checkpoint skips old files and Silver is rebuilt from Bronze.'},
      {title: 'Add a failure alert', how: 'Job → Notifications: email on failure. Optional: set retries to 1 on each task.'}],
     explain: `<p>A two-task job with a dependency, a schedule, notifications and idempotent steps: safe to retry, safe to rerun.</p>`},

    {type: 'check', title: 'Break it and restore it', hint: 'Practise the failures the exam asks about.',
     tasks: [
      {title: 'Send a file with a new column', how: '<pre><code>dbutils.fs.put(f"{base}/landing/sales_3.json",\n  \'{"sale_id": 200, "sale_ts": "2026-12-03 09:00:00", "product": "latte", "amount": "4.5", "store": "Bali"}\', True)</code></pre>Run the job. The bronze task stops once (addNewColumns records <code>store</code>); repair or rerun and it succeeds. Find <code>store</code> in bronze_sales.'},
      {title: 'Trip schema enforcement', how: '<pre><code>%sql\nINSERT INTO workspace.default.silver_sales\nSELECT 999, current_timestamp(), \'latte\', 4.00, \'manual\', \'extra\';</code></pre>Read the error: Delta refuses a write that does not match the table schema.'},
      {title: 'Delete rows by accident', how: '<pre><code>%sql\nDELETE FROM workspace.default.silver_sales WHERE product = \'latte\';\nDESCRIBE HISTORY workspace.default.silver_sales;</code></pre>Note the version number before the DELETE.'},
      {title: 'Restore them', how: '<pre><code>%sql\nRESTORE TABLE workspace.default.silver_sales TO VERSION AS OF &lt;version before the delete&gt;;\nSELECT COUNT(*) FROM workspace.default.silver_sales;</code></pre>Check DESCRIBE HISTORY again: the restore is a new version, history is kept.'}],
     explain: `<p>You watched schema evolution in Auto Loader, schema enforcement in Delta, and recovery with time travel and RESTORE.</p>`},

    {type: 'check', title: 'Secure and visualise', hint: 'Governance and the business view.',
     tasks: [
      {title: 'Create a reader group', how: 'Settings → Identity and access → Groups → add <b>coffee_analysts</b>. If your workspace does not let you, use the built-in <code>account users</code> group in the steps below.'},
      {title: 'Grant Gold only', how: '<pre><code>%sql\nGRANT USE CATALOG ON CATALOG workspace TO `coffee_analysts`;\nGRANT USE SCHEMA  ON SCHEMA  workspace.default TO `coffee_analysts`;\nGRANT SELECT ON TABLE workspace.default.gold_daily_revenue TO `coffee_analysts`;\nGRANT SELECT ON TABLE workspace.default.gold_top_products  TO `coffee_analysts`;\nSHOW GRANTS ON TABLE workspace.default.gold_daily_revenue;</code></pre>In a real project Gold would be its own schema, and one schema-level grant would cover current and future tables.'},
      {title: 'Build the dashboard', how: 'New → Dashboard. Dataset: <code>SELECT * FROM workspace.default.gold_daily_revenue</code>. Add a counter (total revenue), a line chart (revenue by sale_date) and a bar chart from gold_top_products.'},
      {title: 'Schedule a refresh', how: 'Schedule the dashboard to refresh after the job\'s run time, so viewers never wait.'}],
     explain: `<p>Readers get the three-part grant (USE CATALOG, USE SCHEMA, SELECT) on Gold only; Bronze and Silver stay invisible. The dashboard reads small, clean Gold tables.</p>`},

    {type: 'mcq', title: 'Defend your design', hint: 'Exam-style questions about the pipeline you just built.',
     items: [
      {q: 'Why does Bronze keep the duplicate and the row with no sale_id?', o: ['Bronze keeps raw history exactly as received, so you can reprocess when rules change', 'It is a bug', 'Auto Loader cannot filter', 'Gold needs them'], a: 0, why: 'Cleaning belongs in Silver.'},
      {q: 'You rerun the bronze cell with no new files. How many rows load?', o: ['52 again', 'None: the checkpoint remembers processed files', 'Only the duplicate', 'It fails'], a: 1, why: 'That is what makes the job safe to retry.'},
      {q: 'Silver uses QUALIFY ROW_NUMBER() ... = 1. What does it guarantee?', o: ['Sorted output', 'One row per sale_id, the most recently ingested', 'No nulls in amount', 'Faster reads'], a: 1, why: 'The same pattern fixes the MERGE "multiple source rows matched" error.'},
      {q: 'A file with a new column made the bronze task stop once. Why is that acceptable?', o: ['It is not; switch off schema inference', 'addNewColumns records the column and works after a restart; jobs retry or repair', 'The file was lost', 'It needs a full refresh'], a: 1, why: 'Use rescue mode if the schema must never change.'},
      {q: 'After DELETE and RESTORE, is the DELETE version gone from history?', o: ['Yes', 'No: RESTORE adds a new version; history keeps every step', 'Only after VACUUM', 'Only in Gold'], a: 1, why: 'VACUUM removes old data files later, which limits how far back you can travel.'},
      {q: 'Analysts can read gold_daily_revenue but not silver_sales. Why?', o: ['Silver is external', 'They have SELECT only on the Gold tables; nothing inherits sideways', 'A row filter', 'DENY on Silver'], a: 1, why: 'Grants are explicit; Unity Catalog has no SQL DENY.'},
      {q: 'Daily volume grows to millions of files and Silver rebuilds take hours. Next step?', o: ['Bigger cluster only', 'Process incrementally: stream or MERGE new Bronze rows into Silver, or move to a declarative pipeline', 'Delete Bronze', 'Use a temp view'], a: 1, why: 'Incremental beats full recompute at scale.'}],
     explain: `<p>If you can answer these from your own build, you have practised ingestion, medallion design, idempotence, schema evolution and enforcement, time travel, governance and dashboards: most of the Associate exam. Next: the question bank, aiming for 51 of 60.</p>`}
  ],
  summary: `
    <h3>What you built</h3>
    <p>Volume landing zone → Auto Loader Bronze (raw, lineage columns, checkpoint) → Silver (cast, filter nulls, dedupe with QUALIFY) → Gold (daily revenue, top products) → a scheduled two-task job with alerts → a dashboard.</p>
    <h3>What you proved</h3>
    <p>Idempotent reruns, schema evolution (addNewColumns) vs schema enforcement (Delta rejects mismatched writes), DELETE then RESTORE as a new version, least-privilege grants (USE CATALOG + USE SCHEMA + SELECT on Gold only), comments and lineage.</p>
    <h3>Stretch goals</h3>
    <p>Rebuild it as a declarative pipeline with expectations (Ch 9), MERGE new rows into Silver instead of rebuilding (Ch 6), deploy it with a Declarative Automation Bundle (Ch 10), add a column mask on a customer column (Ch 11).</p>`
});
