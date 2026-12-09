// Lesson for level-3-practitioner/ch19-data-modeling-patterns.md.
LESSONS.push({
  id: 'ch19',
  title: 'Ch 19: Data modeling patterns',
  intro: 'Designing tables people can trust: Kimball, Data Vault and one big table, star schemas with identity keys, hand-written SCD Type 2 with MERGE, incremental patterns, late data with replaceWhere, and quarantining bad rows.',
  missions: [
    {type: 'mcq', title: 'Pick the modelling style', hint: 'Which style fits?',
     options: ['Kimball star schema', 'Data Vault', 'One big table (OBT)'],
     items: [
      {q: 'Easiest for BI tools and analysts; facts plus dimensions; usually Gold.', a: 0, why: 'Well understood, needs design up front.'},
      {q: 'Hubs, links and satellites; auditable; absorbs many changing sources; often Silver integration.', a: 1, why: 'Needs a presentation layer on top.'},
      {q: 'One wide denormalised table for a single dashboard; simplest queries.', a: 2, why: 'Duplication and wide updates are the price.'}],
     explain: `<pre><code>          dim_date
             |
dim_store -- fact_sales -- dim_product
             |
         dim_customer</code></pre>
      <p>Common lakehouse shape: Silver = clean, conformed entities (sometimes Data Vault); Gold = star schemas and a few wide tables.</p>`},

    {type: 'mcq', title: 'Star schema details', hint: 'Keys and constraints in Unity Catalog.',
     items: [
      {q: 'Generate surrogate keys for dim_customer.', o: ['ROW_NUMBER() each load', 'BIGINT GENERATED ALWAYS AS IDENTITY', 'uuid() in the dashboard', 'The business key'], a: 1, why: 'Unique, but not guaranteed consecutive.'},
      {q: 'Does Unity Catalog enforce a PRIMARY KEY constraint?', o: ['Yes', 'No: PK/FK constraints are informational; your pipeline must guarantee uniqueness', 'Only with RELY', 'Only on Gold'], a: 1, why: 'CHECK and NOT NULL constraints are enforced; PK/FK are not.'},
      {q: 'What does RELY on a primary key do?', o: ['Enforces it', 'Lets the optimiser use it to simplify queries', 'Makes it a foreign key', 'Nothing'], a: 1, why: 'Only declare RELY if the key really is unique.'},
      {q: 'Fact tables hold…; dimensions hold…', o: ['Descriptions; numbers', 'Numbers and keys; descriptions', 'Only keys; only text', 'Raw JSON; aggregates'], a: 1, why: 'Cluster facts by common filters, e.g. CLUSTER BY (date_key, store_sk).'}],
     explain: `<pre><code>CREATE TABLE sales.gold.dim_customer (
  customer_sk BIGINT GENERATED ALWAYS AS IDENTITY,
  customer_id STRING NOT NULL,
  name STRING, city STRING,
  valid_from TIMESTAMP, valid_to TIMESTAMP, is_current BOOLEAN,
  CONSTRAINT pk_customer PRIMARY KEY (customer_sk) RELY
);</code></pre>`},

    {type: 'mcq', title: 'SCD Type 2 by hand', hint: 'One MERGE must close the old row AND insert the new version.',
     items: [
      {q: 'Why is each changed customer fed into the MERGE twice?', o: ['For speed', 'Once with its real key (to close the current row) and once with a NULL merge key (never matches, so it is inserted)', 'To deduplicate', 'It is a bug'], a: 1, why: 'A single MERGE cannot update and insert for the same source row.'},
      {q: 'C-1 moves from Jakarta to Bandung. After the MERGE, how many rows does C-1 have?', o: ['1', '2: Jakarta closed (is_current = false, valid_to set) and Bandung current', '3', '0'], a: 1, why: 'History preserved.'},
      {q: 'A brand-new customer C-9 appears. What happens?', o: ['Inserted twice', 'Inserted once: its real key finds no current row; the NULL-key half only covers existing customers with changes', 'Ignored', 'MERGE fails'], a: 1, why: 'The second half joins to current dimension rows.'},
      {q: '<code>u.city &lt;&gt; c.city</code> when one side is NULL returns…', o: ['true', 'NULL, so the change is missed: use NOT (a &lt;=&gt; b)', 'false', 'An error'], a: 1, why: '&lt;=&gt; is the null-safe equality operator.'},
      {q: 'The declarative-pipeline equivalent?', o: ['STORED AS SCD TYPE 2 in AUTO CDC', 'VACUUM', 'A temp view', 'CDF'], a: 0, why: 'One line instead of a hand-written MERGE.'}],
     explain: `<pre><code>MERGE INTO sales.gold.dim_customer AS t
USING (
  SELECT u.customer_id AS merge_key, u.* FROM staged_updates u
  UNION ALL
  SELECT NULL AS merge_key, u.*
  FROM staged_updates u
  JOIN sales.gold.dim_customer c ON u.customer_id = c.customer_id AND c.is_current = true
  WHERE NOT (u.name &lt;=&gt; c.name) OR NOT (u.city &lt;=&gt; c.city)
) AS s
ON t.customer_id = s.merge_key AND t.is_current = true
WHEN MATCHED AND (NOT (t.name &lt;=&gt; s.name) OR NOT (t.city &lt;=&gt; s.city)) THEN
  UPDATE SET is_current = false, valid_to = s.updated_at
WHEN NOT MATCHED THEN
  INSERT (customer_id, name, city, valid_from, valid_to, is_current)
  VALUES (s.customer_id, s.name, s.city, s.updated_at, NULL, true);</code></pre>`},

    {type: 'mcq', title: 'Incremental and late data', hint: 'How does each pattern know what is new?',
     items: [
      {q: '<code>WHERE updated_at &gt; (SELECT max(updated_at) FROM target)</code>. The risk?', o: ['None', 'Late rows with older timestamps are skipped forever', 'Duplicates', 'Too slow'], a: 1, why: 'Checkpoints and change feeds do not have this problem.'},
      {q: 'Source has updates and deletes and CDF enabled. Process only what changed.', o: ['Full rebuild', 'Read the change data feed', 'High-water mark', 'A temp view'], a: 1, why: 'Handles updates and deletes.'},
      {q: 'Events arrive up to 3 days late for a nightly batch aggregate. Pattern?', o: ['Ignore them', 'Recompute a lookback window (last 3 days) and overwrite it with replaceWhere', 'Append duplicates', 'A watermark in batch'], a: 1, why: 'Late events within 3 days are corrected automatically.'},
      {q: 'What does replaceWhere do?', o: ['Deletes the table', 'Overwrites only rows matching the condition, atomically; the rest stays untouched', 'A MERGE', 'Filters reads'], a: 1, why: 'Also the standard tool for backfilling one month.'},
      {q: 'A sale arrives before its customer exists in dim_customer.', o: ['Drop the sale', 'Insert an "unknown" placeholder (inferred member) and update it when the real row arrives', 'Fail the job', 'Wait forever'], a: 1, why: 'Facts never lose their key.'}],
     explain: `<pre><code>(spark.table("sales.silver.orders")
   .filter("order_date &gt;= current_date() - 3")
   .groupBy("order_date", "store_id").agg(F.sum("amount").alias("revenue"))
   .write.mode("overwrite")
   .option("replaceWhere", "order_date &gt;= current_date() - 3")
   .saveAsTable("sales.gold.daily_store_revenue"))</code></pre>
      <p>Patterns: full rebuild, high-water mark, streaming checkpoint, change data feed, materialized view refresh.</p>`},

    {type: 'mcq', title: 'Quarantine and logic placement', hint: 'Where does each piece of logic belong?',
     items: [
      {q: 'Why quarantine invalid rows instead of dropping them?', o: ['It is faster', 'You can inspect, fix and replay them, and a growing quarantine warns you early', 'Required by Delta', 'Saves storage'], a: 1, why: 'Dropping hides problems.'},
      {q: 'The quarantine filter is <code>NOT is_valid OR is_valid IS NULL</code>. Why the IS NULL part?', o: ['Style', 'A rule on a NULL value evaluates to NULL, not false; those rows would vanish from both tables', 'Performance', 'Delta requires it'], a: 1, why: 'Three-valued logic again.'},
      {q: 'Cleaning or filtering in Bronze is…', o: ['Good', 'Bad: you lose the raw record', 'Required', 'Only for JSON'], a: 1, why: 'Bronze only adds ingestion metadata.'},
      {q: 'Report-specific aggregations belong in…', o: ['Bronze', 'Silver', 'Gold', 'Quarantine'], a: 2, why: 'Silver: types, dedup, standard names, reference joins, quality rules.'},
      {q: 'Gold as a view vs a table: heavy joins read by many dashboards.', o: ['View', 'Table or materialized view (precomputed)', 'Temp view', 'Either, no difference'], a: 1, why: 'Views are always fresh but recompute every time.'}],
     explain: `<pre><code>rules = {"has_id": "order_id IS NOT NULL", "positive_amount": "amount &gt; 0", "known_store": "store_id IS NOT NULL"}
all_ok = " AND ".join(f"({r})" for r in rules.values())
checked = bronze.withColumn("is_valid", F.expr(all_ok))
checked.filter("is_valid").drop("is_valid").write.mode("append").saveAsTable("sales.silver.orders")
checked.filter("NOT is_valid OR is_valid IS NULL").write.mode("append").saveAsTable("sales.quarantine.orders")</code></pre>`},

    {type: 'mcq', title: 'VARIANT and metric views', hint: 'Semi-structured data and shared business metrics.',
     items: [
      {q: 'Turn a JSON string column into VARIANT.', o: ['from_json with a schema', 'parse_json(raw_json)', 'CAST AS STRUCT', 'to_json'], a: 1, why: 'No schema needed up front.'},
      {q: 'Read the amount as a decimal from a VARIANT column.', o: ["variant_get(payload, '$.amount', 'DECIMAL(10,2)') or payload:amount::DECIMAL(10,2)", 'payload.amount', 'get_json_object only', 'explode(payload)'], a: 0, why: 'Function form or path syntax with a cast.'},
      {q: 'Some rows have a coupon field of the wrong type. Return NULL instead of failing.', o: ['variant_get', 'try_variant_get', 'COALESCE', 'A watermark'], a: 1, why: 'The try_ version is forgiving.'},
      {q: 'Every dashboard computes revenue differently. Define it once in Unity Catalog.', o: ['A temp view per dashboard', 'A metric view (dimensions and measures in YAML)', 'A comment', 'A materialized view per team'], a: 1, why: 'Queried with MEASURE(revenue), aggregated correctly for any grouping.'},
      {q: 'How do you query a measure from a metric view?', o: ['SELECT revenue', 'SELECT MEASURE(revenue) … GROUP BY ALL', 'CALL revenue()', 'DESCRIBE revenue'], a: 1, why: 'MEASURE() tells the engine to apply the defined aggregation.'}],
     explain: `<pre><code>CREATE VIEW sales.gold.sales_metrics
WITH METRICS LANGUAGE YAML AS $$
version: 1.1
source: sales.gold.fact_sales
dimensions:
  - name: order_month
    expr: date_trunc('MONTH', order_date)
measures:
  - name: revenue
    expr: SUM(amount)
$$;
SELECT order_month, MEASURE(revenue) FROM sales.gold.sales_metrics GROUP BY ALL;</code></pre>`},

    {type: 'check', title: 'Do it for real', hint: 'Build a slowly changing dimension in Free Edition.',
     tasks: [
      {title: 'Create the dimension with an identity key', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.dim_customer (\n  customer_sk BIGINT GENERATED ALWAYS AS IDENTITY,\n  customer_id STRING NOT NULL, city STRING,\n  valid_from TIMESTAMP, valid_to TIMESTAMP, is_current BOOLEAN);\nINSERT INTO workspace.default.dim_customer (customer_id, city, valid_from, valid_to, is_current)\nVALUES (\'C-1\', \'Jakarta\', TIMESTAMP\'2026-01-01\', NULL, true),\n       (\'C-2\', \'Bali\',    TIMESTAMP\'2026-01-01\', NULL, true);</code></pre>'},
      {title: 'Stage changes', how: '<pre><code>%sql\nCREATE OR REPLACE TEMP VIEW staged_updates AS SELECT * FROM VALUES\n  (\'C-1\', \'Bandung\', TIMESTAMP\'2026-06-01\'),\n  (\'C-2\', \'Bali\',    TIMESTAMP\'2026-06-01\'),\n  (\'C-3\', \'Medan\',   TIMESTAMP\'2026-06-01\')\nAS t(customer_id, city, updated_at);</code></pre>C-1 moved, C-2 unchanged, C-3 is new.'},
      {title: 'Run the SCD2 MERGE', how: '<pre><code>%sql\nMERGE INTO workspace.default.dim_customer AS t\nUSING (\n  SELECT u.customer_id AS merge_key, u.* FROM staged_updates u\n  UNION ALL\n  SELECT NULL AS merge_key, u.* FROM staged_updates u\n  JOIN workspace.default.dim_customer c ON u.customer_id = c.customer_id AND c.is_current\n  WHERE NOT (u.city &lt;=&gt; c.city)\n) AS s\nON t.customer_id = s.merge_key AND t.is_current\nWHEN MATCHED AND NOT (t.city &lt;=&gt; s.city) THEN UPDATE SET is_current = false, valid_to = s.updated_at\nWHEN NOT MATCHED THEN INSERT (customer_id, city, valid_from, valid_to, is_current)\n  VALUES (s.customer_id, s.city, s.updated_at, NULL, true);\nSELECT * FROM workspace.default.dim_customer ORDER BY customer_id, valid_from;</code></pre>Expect 4 rows: C-1 twice (Jakarta closed, Bandung current), C-2 once, C-3 once.'},
      {title: 'Run it again', how: 'Rerun the MERGE unchanged. Nothing changes: the MERGE is idempotent.'},
      {title: 'Backfill with replaceWhere', how: '<pre><code>from pyspark.sql import functions as F\n(spark.table("samples.nyctaxi.trips")\n   .withColumn("d", F.to_date("tpep_pickup_datetime"))\n   .groupBy("d").agg(F.sum("fare_amount").alias("fares"))\n   .write.mode("overwrite").saveAsTable("workspace.default.daily_fares"))\n(spark.table("samples.nyctaxi.trips")\n   .withColumn("d", F.to_date("tpep_pickup_datetime"))\n   .filter("d &gt;= \'2016-02-01\' AND d &lt; \'2016-02-08\'")\n   .groupBy("d").agg((F.sum("fare_amount") * 2).alias("fares"))\n   .write.mode("overwrite").option("replaceWhere", "d &gt;= \'2016-02-01\' AND d &lt; \'2016-02-08\'")\n   .saveAsTable("workspace.default.daily_fares"))</code></pre>Only that week doubled; every other day is untouched.'},
      {title: 'Quarantine', how: 'Adapt the quarantine code to samples.nyctaxi.trips with rules fare_amount &gt; 0 and trip_distance &gt; 0, and count the rows in each output.'}],
     explain: `<p>You built an SCD2 dimension with identity keys, proved the MERGE is idempotent, backfilled one week with replaceWhere, and quarantined bad rows.</p>`}
  ],
  summary: `
    <h3>Styles</h3>
    <p>Kimball star (Gold, BI-friendly), Data Vault (hubs, links, satellites; Silver integration), OBT (one wide Gold table). Silver = conformed entities; Gold = consumption.</p>
    <h3>Star schema</h3>
    <p>Identity columns for surrogate keys (unique, not consecutive). PK/FK constraints informational; RELY lets the optimiser use them. Facts = numbers and keys; dimensions = descriptions.</p>
    <h3>SCD2 by hand</h3>
    <p>MERGE over a UNION ALL: real key closes the current row, NULL key inserts the new version; new customers inserted once. Null-safe comparisons with &lt;=&gt;. AUTO CDC does it in one line.</p>
    <h3>Incremental and late data</h3>
    <p>Full rebuild, high-water mark (misses late rows), checkpoints, CDF, materialized views. Lookback windows plus replaceWhere; replaceWhere for backfills; inferred members for early facts.</p>
    <h3>Quality and placement</h3>
    <p>Quarantine instead of drop (watch NULL rule results). Bronze: no logic. Silver: types, dedup, names, reference joins, rules. Gold: metrics, aggregations, stars; tables or MVs for heavy, many-reader logic; views for light logic.</p>`
});
