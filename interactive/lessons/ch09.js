// Lesson for level-2-associate/ch09-medallion-and-pipelines.md.
// Exam: Sections 2 and 3 (Lakeflow Declarative Pipelines, Gold objects, data quality).
LESSONS.push({
  id: 'ch09',
  title: 'Ch 9: Medallion and pipelines',
  intro: 'Bronze, Silver and Gold in detail, and Lakeflow Spark Declarative Pipelines (formerly Delta Live Tables): dataset types, old and new syntax, expectations, run modes, AUTO CDC with SCD types, and monitoring.',
  missions: [
    {type: 'mcq', title: 'Layer by layer', hint: 'Which layer?',
     options: ['Bronze', 'Silver', 'Gold'],
     items: [
      {q: 'Schema is loose: often strings or raw JSON, plus load time and file name.', a: 0, why: 'Raw history exactly as received.'},
      {q: 'Deduplicated, typed, bad rows filtered, joined with reference data.', a: 1, why: 'The single trusted source.'},
      {q: 'Metrics and features designed for reporting; used by dashboards and ML.', a: 2, why: 'Fast, simple queries.'},
      {q: 'The reason you can rebuild everything when business logic changes.', a: 0, why: 'Never lose raw data.'},
      {q: 'Data quality rules make this layer reliable for analysts and data scientists.', a: 1, why: 'The 2026 outline: apply checks so Silver and Gold are reliable.'}],
     explain: `<pre><code>files/streams --> BRONZE (raw) --> SILVER (clean) --> GOLD (aggregated) --> dashboards, ML
                    ^ never lose raw data: reprocess from here when logic changes</code></pre>`},

    {type: 'mcq', title: 'Datasets and syntax', hint: 'Declarative: describe the result, the engine plans the route. Know old and new names.',
     items: [
      {q: 'Ingest a growing source, handling each new row once.', o: ['Streaming table', 'Materialized view', 'Temporary view', 'Global temp view'], a: 0, why: 'Bronze and append-only transformations.'},
      {q: 'Daily revenue aggregate, kept refreshed (maybe incrementally).', o: ['Streaming table', 'Materialized view', 'Temporary view', 'A widget'], a: 1, why: 'Aggregations and joins for Gold.'},
      {q: 'An intermediate step inside the pipeline, not published to the catalog.', o: ['Streaming table', 'Materialized view', 'Temporary view', 'External table'], a: 2, why: 'Private to the pipeline.'},
      {q: 'Old syntax <code>CREATE LIVE TABLE m AS ...</code> today is written…', o: ['CREATE OR REFRESH MATERIALIZED VIEW m AS ...', 'CREATE TABLE m', 'CREATE TEMP VIEW m', 'CREATE STREAMING TABLE m'], a: 0, why: 'And CREATE STREAMING LIVE TABLE became CREATE OR REFRESH STREAMING TABLE.'},
      {q: 'Old code reads <code>STREAM(LIVE.bronze)</code>. New code reads…', o: ['STREAM(bronze): plain names, no LIVE prefix', 'LIVE(bronze)', 'bronze.live', 'It is not possible'], a: 0, why: 'Both mean the same.'},
      {q: 'Python: <code>import dlt</code> and <code>@dlt.table</code> today are…', o: ['from pyspark import pipelines as dp; @dp.table / @dp.materialized_view / @dp.temporary_view', 'import delta', 'import lakeflow as lf', 'Unchanged'], a: 0, why: 'Expect both styles in real projects.'}],
     explain: `<pre><code>from pyspark import pipelines as dp
from pyspark.sql import functions as F

@dp.table(comment="Raw orders from files")            # streaming table
def bronze_orders():
    return (spark.readStream.format("cloudFiles")
            .option("cloudFiles.format", "json")
            .load("/Volumes/workspace/default/demo/landing"))

@dp.table(comment="Cleaned orders")
@dp.expect_or_drop("valid_id", "order_id IS NOT NULL")
def silver_orders():
    return spark.readStream.table("bronze_orders").withColumn("amount", F.col("amount").cast("double"))

@dp.materialized_view(comment="Revenue per day")
def gold_daily_revenue():
    return spark.read.table("silver_orders").groupBy("order_date").agg(F.sum("amount").alias("revenue"))</code></pre>
      <p>Dataset functions must only <b>return</b> a DataFrame: no INSERTs or other side effects, because they may run more than once.</p>`},

    {type: 'mcq', title: 'Expectations', hint: 'Built-in data quality. What happens to the bad row?',
     items: [
      {q: '<code>CONSTRAINT positive EXPECT (amount > 0)</code> with no ON VIOLATION.', o: ['Row kept, violation recorded in metrics', 'Row dropped', 'Update fails', 'Row fixed'], a: 0, why: 'Warn is the default. Python: @dp.expect.'},
      {q: 'Remove bad rows but keep the pipeline running.', o: ['EXPECT (cond)', 'EXPECT (cond) ON VIOLATION DROP ROW', 'ON VIOLATION FAIL UPDATE', 'A CHECK constraint'], a: 1, why: 'Python: expect_or_drop. The dropped count is recorded.'},
      {q: 'The data is unusable if any order_date is before 2020. Stop everything.', o: ['ON VIOLATION FAIL UPDATE', 'DROP ROW', 'Warn', 'Ignore'], a: 0, why: 'Python: expect_or_fail. Reserve it for truly fatal rules.'},
      {q: 'Apply several rules at once in Python.', o: ['expect_all, expect_all_or_drop, expect_all_or_fail', 'expect_many', 'A loop of @dp.expect only', 'Impossible'], a: 0, why: 'Pass a dictionary of name: condition.'}],
     explain: `<pre><code>CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT has_id    EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT positive  EXPECT (amount > 0),
  CONSTRAINT valid_day EXPECT (order_date >= '2020-01-01') ON VIOLATION FAIL UPDATE
)
AS SELECT * FROM STREAM(bronze_orders);</code></pre>`},

    {type: 'mcq', title: 'Run modes', hint: 'Pipeline settings.',
     items: [
      {q: 'Process available data, then stop. Cheaper.', o: ['Triggered', 'Continuous', 'Development', 'Production'], a: 0, why: 'Continuous runs until stopped with compute always on.'},
      {q: 'Testing: reuse the cluster, no automatic retries, fast iteration.', o: ['Development mode', 'Production mode', 'Continuous', 'Full refresh'], a: 0, why: 'Production mode uses a fresh cluster per update with automatic retries.'},
      {q: 'Which mode retries failures automatically?', o: ['Development', 'Production', 'Triggered only', 'None'], a: 1, why: 'Also recovers from transient errors.'},
      {q: 'A full refresh of a streaming table…', o: ['Only reads new data', 'Re-reads all source data; if source files were deleted, that history is gone', 'Deletes the pipeline', 'Is free'], a: 1, why: 'Be careful with full refreshes on Bronze.'}],
     explain: `<p>Update type: triggered or continuous. Environment: development or production. Other settings: target catalog and schema, source files, serverless or classic compute, configuration key-values, release channel.</p>`},

    {type: 'mcq', title: 'AUTO CDC and SCD types', hint: 'Applying insert, update and delete events from a business system.',
     items: [
      {q: 'Customer address changes must be reportable over time.', o: ['SCD Type 1', 'SCD Type 2', 'A temp view', 'VACUUM'], a: 1, why: 'Type 2 keeps every version as a row with __START_AT and __END_AT.'},
      {q: 'Only the latest value matters (fixing a typo in a name).', o: ['SCD Type 1', 'SCD Type 2', 'CDF', 'A clone'], a: 0, why: 'Type 1 overwrites; history is lost.'},
      {q: 'Change events arrive out of order. Which clause keeps the newest change?', o: ['KEYS', 'SEQUENCE BY', 'APPLY AS DELETE WHEN', 'COLUMNS * EXCEPT'], a: 1, why: 'The sequence column orders changes so an old update never overwrites a newer one.'},
      {q: 'The older name of AUTO CDC?', o: ['MERGE INTO', 'APPLY CHANGES INTO (dlt.apply_changes)', 'COPY INTO', 'CHANGE DATA FEED'], a: 1, why: 'New Python: dp.create_auto_cdc_flow; new SQL: CREATE FLOW … AS AUTO CDC INTO.'},
      {q: 'AUTO CDC vs a hand-written MERGE: which statement is true?', o: ['MERGE handles out-of-order events automatically', 'AUTO CDC makes SCD Type 2 one setting; MERGE gives full control and runs anywhere', 'AUTO CDC runs in any notebook', 'They are identical'], a: 1, why: 'AUTO CDC only runs inside declarative pipelines.'}],
     explain: `<pre><code>CREATE OR REFRESH STREAMING TABLE customers_silver;

APPLY CHANGES INTO customers_silver          -- newer: CREATE FLOW ... AS AUTO CDC INTO
FROM STREAM(customers_bronze)
KEYS (customer_id)
APPLY AS DELETE WHEN operation = 'DELETE'
SEQUENCE BY updated_at
COLUMNS * EXCEPT (operation, updated_at)
STORED AS SCD TYPE 2;</code></pre>`},

    {type: 'tf', title: 'Monitoring and traps', hint: 'Quick fire.',
     items: [
      {q: 'Every pipeline writes an event log you can query as a table with event_log().', a: true, why: 'Use it for audits and alerts. The UI also shows the dependency graph and expectation metrics.'},
      {q: 'A streaming table keeps working when someone updates rows in its source table.', a: false, why: 'Streaming tables expect append-only sources. Use a materialized view, CDF, or skip change commits.'},
      {q: 'It is fine to run spark.sql("INSERT ...") inside a dataset function.', a: false, why: 'Functions may run more than once; only return a DataFrame.'},
      {q: 'Pipelines detect dependencies between datasets automatically.', a: true, why: 'Plain jobs make you order tasks yourself.'},
      {q: 'A SQL-first team that already uses dbt could reasonably build Gold models with dbt on Databricks.', a: true, why: 'Team skills decide. Pipelines shine at ingestion and CDC.'}],
     explain: `<table><tr><th></th><th>Notebooks and jobs</th><th>Declarative pipelines</th></tr><tr><td>Dependencies</td><td>You order tasks</td><td>Automatic</td></tr><tr><td>Incremental</td><td>You build checkpoints</td><td>Built in</td></tr><tr><td>Quality</td><td>You write checks</td><td>Expectations</td></tr><tr><td>Lineage, monitoring</td><td>Add-ons</td><td>Built in</td></tr><tr><td>Flexibility</td><td>Maximum</td><td>Structured</td></tr></table>`},

    {type: 'check', title: 'Do it for real', hint: 'Build your first declarative pipeline in Free Edition, reusing the demo volume from Chapter 8.',
     tasks: [
      {title: 'Create an ETL pipeline', how: 'Jobs &amp; Pipelines → Create → ETL pipeline. Name it coffee_pipeline, target workspace.default, serverless.'},
      {title: 'Write the three datasets in SQL', how: '<pre><code>CREATE OR REFRESH STREAMING TABLE p_bronze_orders\nAS SELECT *, _metadata.file_path AS _source_file\nFROM STREAM read_files(\'/Volumes/workspace/default/demo/landing\', format =&gt; \'json\');\n\nCREATE OR REFRESH STREAMING TABLE p_silver_orders (\n  CONSTRAINT has_id EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,\n  CONSTRAINT positive EXPECT (amount &gt; 0)\n)\nAS SELECT order_id, CAST(amount AS DOUBLE) AS amount FROM STREAM(p_bronze_orders);\n\nCREATE OR REFRESH MATERIALIZED VIEW p_gold_summary\nAS SELECT COUNT(*) AS orders, SUM(amount) AS revenue FROM p_silver_orders;</code></pre>'},
      {title: 'Run it and read the graph', how: 'Start the pipeline. Open the dependency graph and each dataset\'s data quality metrics.'},
      {title: 'Break the data on purpose', how: 'Drop a file with <code>{"order_id": null, "amount": "-1"}</code> into the landing folder, run again, and find the dropped row in the metrics.'},
      {title: 'Query the event log', how: '<pre><code>%sql\nSELECT timestamp, event_type, message FROM event_log(TABLE(workspace.default.p_silver_orders)) ORDER BY timestamp DESC LIMIT 20</code></pre>'}],
     explain: `<p>You declared Bronze, Silver and Gold, let the engine order them, enforced expectations, watched metrics and read the event log.</p>`}
  ],
  summary: `
    <h3>Medallion</h3>
    <p>Bronze (raw, metadata, loose schema, rebuild source), Silver (deduped, typed, validated, joined), Gold (aggregated, for BI and ML).</p>
    <h3>Declarative pipelines</h3>
    <p>Lakeflow Spark Declarative Pipelines (formerly Delta Live Tables): declare what, the engine plans order, incremental processing, retries and lineage. Streaming table (incremental, append-only source), materialized view (aggregates), temporary view (private). New syntax: CREATE OR REFRESH STREAMING TABLE / MATERIALIZED VIEW, plain names, STREAM(name), @dp.table, @dp.materialized_view. Old: LIVE tables, LIVE.name, import dlt.</p>
    <h3>Expectations</h3>
    <p>Warn (default), DROP ROW, FAIL UPDATE; expect, expect_or_drop, expect_or_fail and the expect_all forms.</p>
    <h3>Modes</h3>
    <p>Triggered vs continuous; development (reuse cluster, no retries) vs production (fresh cluster, retries). Full refresh re-reads all source data.</p>
    <h3>CDC</h3>
    <p>AUTO CDC (formerly APPLY CHANGES INTO) with KEYS, SEQUENCE BY (out-of-order safety), APPLY AS DELETE WHEN, COLUMNS EXCEPT, SCD TYPE 1 (overwrite) or 2 (history with __START_AT/__END_AT).</p>
    <h3>Monitoring and traps</h3>
    <p>Dependency graph, expectation metrics, event_log(). Append-only sources for streaming tables; no side effects in dataset functions; FAIL only for fatal rules.</p>`
});
