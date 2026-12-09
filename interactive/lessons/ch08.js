// Lesson for level-2-associate/ch08-ingestion-and-streaming.md.
// Exam: Section 2, Data Ingestion and Loading (21%).
LESSONS.push({
  id: 'ch08',
  title: 'Ch 8: Ingestion and streaming',
  intro: 'Getting data in, the biggest exam section after transformation: every ingestion method, Lakeflow Connect, COPY INTO, Auto Loader and its schema modes, Structured Streaming, triggers, checkpoints, windows, watermarks and foreachBatch.',
  missions: [
    {type: 'mcq', title: 'Pick the ingestion method', hint: 'The exam asks you to prioritise between methods by volume, frequency, source and governance.',
     options: ['UI file upload', 'COPY INTO', 'Auto Loader', 'Lakeflow Connect managed connector', 'JDBC or REST client in a notebook', 'Lakehouse Federation'],
     items: [
      {q: 'A landing folder receives millions of new JSON files a day, and new columns appear sometimes.', a: 2, why: 'Scales to millions of files with rich schema evolution.'},
      {q: 'A few hundred CSV files a week; the team only writes SQL; reruns must not duplicate.', a: 1, why: 'Simple, idempotent SQL for thousands of files.'},
      {q: 'Ingest Salesforce and SQL Server into Unity Catalog with incremental changes, without writing code.', a: 3, why: 'Databricks runs and maintains the pipeline.'},
      {q: 'Pull data from an internal API no connector supports, on a schedule.', a: 4, why: 'Land it in storage or a table from a notebook, scheduled by a Lakeflow Job.'},
      {q: 'Quickly test with one small spreadsheet export.', a: 0, why: 'Drag the file into a table in the UI.'},
      {q: 'Query a partner\'s PostgreSQL in place, without copying it.', a: 5, why: 'Foreign tables. Delta Sharing is the other "no copy" option.'}],
     explain: `<p><b>Lakeflow Connect, two families:</b> <b>standard connectors</b> (cloud storage, file upload, SFTP, Kafka: you use Auto Loader, read_files, COPY INTO or streaming reads) and <b>managed connectors</b> (SaaS apps and databases: configured in the UI, run by Databricks, incremental change capture into UC tables).</p>
      <p>Others: spark.read / read_files() for one-off batch, partner tools (Fivetran, dbt), JDBC/ODBC, streaming sources (Kafka, Kinesis, Event Hubs), Federation and Delta Sharing for in-place access.</p>`},

    {type: 'mcq', title: 'COPY INTO vs Auto Loader', hint: 'The exam\'s favourite comparison.',
     items: [
      {q: 'You run the same COPY INTO twice. What is loaded the second time?', o: ['Everything again', 'Only files not loaded before', 'Nothing ever', 'An error'], a: 1, why: 'COPY INTO is idempotent: it remembers loaded files in the target table\'s metadata.'},
      {q: 'Force COPY INTO to reload files it already loaded.', o: ['COPY_OPTIONS (\'force\' = \'true\')', 'FORMAT_OPTIONS (\'header\' = \'true\')', 'PATTERN', 'mergeSchema'], a: 0, why: 'COPY_OPTIONS control behaviour; FORMAT_OPTIONS are reader options.'},
      {q: 'Where does Auto Loader remember which files it processed?', o: ['The target table', 'The checkpoint', 'A widget', 'Nowhere'], a: 1, why: 'COPY INTO uses the table\'s metadata; Auto Loader uses the checkpoint.'},
      {q: 'The format name for Auto Loader is…', o: ['autoloader', 'cloudFiles', 'delta', 'files'], a: 1, why: 'spark.readStream.format("cloudFiles").option("cloudFiles.format", "json")'},
      {q: 'A folder so big that listing it is slow. Which discovery mode?', o: ['Directory listing', 'File notification (cloud events and queues)', 'PATTERN', 'force'], a: 1, why: 'Needs cloud permissions but scales better. Directory listing is the default.'}],
     explain: `<pre><code>COPY INTO workspace.default.bronze_orders
FROM '/Volumes/workspace/default/demo/landing'
FILEFORMAT = JSON
FORMAT_OPTIONS ('inferSchema' = 'true')
COPY_OPTIONS ('mergeSchema' = 'true');</code></pre>
      <table><tr><th></th><th>Auto Loader</th><th>COPY INTO</th></tr><tr><td>Scale</td><td>Millions of files</td><td>Thousands</td></tr><tr><td>Style</td><td>Streaming API</td><td>SQL command</td></tr><tr><td>Schema evolution</td><td>Rich</td><td>Basic (mergeSchema)</td></tr><tr><td>Remembers files in</td><td>Checkpoint</td><td>Target table metadata</td></tr></table>`},

    {type: 'mcq', title: 'Auto Loader schemas', hint: 'What happens when the data changes shape?',
     items: [
      {q: 'A new column appears. With <code>addNewColumns</code> (the default when no schema is given), the stream…', o: ['Ignores it', 'Stops, records the new column in the schema, and works after a restart', 'Puts it in _rescued_data and never changes', 'Fails forever'], a: 1, why: 'Jobs usually retry so the restart is automatic.'},
      {q: 'Never change the schema; put anything unexpected aside.', o: ['addNewColumns', 'rescue', 'failOnNewColumns', 'none'], a: 1, why: 'New or mismatched data lands in _rescued_data.'},
      {q: 'An amount arrives as "12,50" instead of a number. Where does it go?', o: ['It is dropped', '_rescued_data', 'It becomes 12.5', 'The stream crashes'], a: 1, why: 'Nothing is silently lost. Query WHERE _rescued_data IS NOT NULL.'},
      {q: 'JSON and CSV columns are inferred as which type by default?', o: ['Their real types', 'STRING', 'VARIANT', 'BINARY'], a: 1, why: 'Set cloudFiles.inferColumnTypes = true, or pin columns with cloudFiles.schemaHints.'},
      {q: 'Which option is required when Auto Loader infers the schema?', o: ['cloudFiles.schemaLocation', 'cloudFiles.format only', 'checkpointLocation only', 'none'], a: 0, why: 'It stores the inferred schema and its history.'},
      {q: 'Record which file each row came from.', o: ['_metadata.file_path', '_rescued_data', 'input_file()', 'DESCRIBE DETAIL'], a: 0, why: '.withColumn("_source_file", F.col("_metadata.file_path"))'}],
     explain: `<pre><code>bronze = (spark.readStream.format("cloudFiles")
    .option("cloudFiles.format", "json")
    .option("cloudFiles.schemaLocation", chk + "/schema")
    .option("cloudFiles.inferColumnTypes", "true")
    .option("cloudFiles.schemaHints", "amount DECIMAL(10,2), order_ts TIMESTAMP")
    .option("cloudFiles.schemaEvolutionMode", "addNewColumns")
    .load(landing)
    .withColumn("_source_file", F.col("_metadata.file_path"))
    .withColumn("_ingested_at", F.current_timestamp()))
(bronze.writeStream.option("checkpointLocation", chk)
    .trigger(availableNow=True).toTable("workspace.default.bronze_orders"))</code></pre>
      <p>Modes: addNewColumns, rescue, failOnNewColumns, none.</p>`},

    {type: 'mcq', title: 'Streams, outputs and triggers', hint: 'A stream is a table that never stops growing.',
     items: [
      {q: 'Process everything new (in several batches if needed), then stop. Best for scheduled incremental jobs.', o: ['Default trigger', 'processingTime="10 seconds"', 'availableNow=True', 'continuous'], a: 2, why: 'Streaming guarantees with batch-style cost. once=True is the older version.'},
      {q: 'Dashboard data must be within about a minute.', o: ['availableNow=True daily', 'processingTime="1 minute"', 'once=True', 'No streaming'], a: 1, why: 'Compute stays on.'},
      {q: 'Which output mode works only with aggregations and rewrites the whole result each time?', o: ['append', 'complete', 'update', 'overwrite'], a: 1, why: 'Avoid on large aggregations.'},
      {q: 'The default output mode, writing only new rows?', o: ['append', 'complete', 'update', 'merge'], a: 0, why: 'For queries where finished rows never change.'},
      {q: 'Most real pipelines are…', o: ['Continuous streaming', 'Incremental batch: only new data, then stop', 'Full daily reloads', 'Manual'], a: 1, why: 'Streaming\'s "only new data" without 24-hour compute.'}],
     explain: `<p>Source → query → sink, with a checkpoint remembering progress. Output modes: append (default), complete (aggregations, full rewrite), update (changed rows). Triggers: default (back-to-back micro-batches), processingTime, availableNow (process all, stop), once (legacy). Serverless and Free Edition support only availableNow.</p>`},

    {type: 'mcq', title: 'Checkpoints, windows, watermarks', hint: 'Exam favourites.',
     items: [
      {q: 'A colleague reuses your checkpoint path for a second stream. Result?', o: ['Fine', 'Both streams\' progress tracking breaks; they may skip or duplicate data', 'Faster', 'Only the second fails'], a: 1, why: 'One checkpoint per stream, always.'},
      {q: 'You deleted a stream\'s checkpoint. What happens on restart?', o: ['It continues', 'It reprocesses everything from the start (possible duplicates)', 'It refuses to start', 'Nothing'], a: 1, why: 'Never delete or share checkpoints.'},
      {q: 'What gives exactly-once processing?', o: ['Delta sink plus checkpoint', 'collect()', 'A temp view', 'complete mode'], a: 0, why: 'The checkpoint tracks offsets; Delta commits atomically.'},
      {q: 'Counts per fixed 5-minute block, no overlap. Window type?', o: ['Tumbling', 'Sliding', 'Session', 'Watermark'], a: 0, why: 'Sliding windows overlap (10 minutes every 5); session windows end after inactivity.'},
      {q: '<code>.withWatermark("event_time", "10 minutes")</code> means…', o: ['Run every 10 minutes', 'Wait up to 10 minutes for late events before closing a window and freeing state', 'Delete data older than 10 minutes', 'Retry 10 times'], a: 1, why: 'It only affects stateful operations: windows, dedup, joins.'},
      {q: 'A plain filter-and-write stream with a watermark: does the watermark drop late rows?', o: ['Yes', 'No: watermarks act only in stateful operations', 'Only in SQL', 'Only on serverless'], a: 1, why: 'A classic trap.'}],
     explain: `<pre><code>counts = (spark.readStream.table("bronze_events")
    .withWatermark("event_time", "10 minutes")
    .groupBy(F.window("event_time", "5 minutes"), "device")
    .count())</code></pre>`},

    {type: 'mcq', title: 'MERGE from a stream and Delta sources', hint: 'Upserts and reading Delta as a stream.',
     items: [
      {q: 'Streams cannot run MERGE directly. How do you upsert from a stream?', o: ['foreachBatch with a MERGE per micro-batch', 'complete mode', 'A watermark', 'COPY INTO'], a: 0, why: 'Make the function idempotent: it may rerun for the same batch after a failure.'},
      {q: '<code>spark.readStream.table("bronze")</code> fails after someone ran UPDATE on bronze. Why?', o: ['Wrong format', 'Streaming reads expect an append-only source', 'Missing watermark', 'Checkpoint too old'], a: 1, why: 'Use skipChangeCommits to ignore changes, or read the Change Data Feed.'},
      {q: 'Check a running stream\'s health and throughput.', o: ['query.status and query.lastProgress', 'DESCRIBE HISTORY', 'df.explain()', 'SHOW TABLES'], a: 0, why: 'query.awaitTermination() blocks; query.stop() stops.'}],
     explain: `<pre><code>def upsert(batch_df, batch_id):
    batch_df.createOrReplaceTempView("updates")
    batch_df.sparkSession.sql("""
        MERGE INTO workspace.default.silver_orders t
        USING updates s ON t.order_id = s.order_id
        WHEN MATCHED THEN UPDATE SET *
        WHEN NOT MATCHED THEN INSERT *""")

(spark.readStream.table("workspace.default.bronze_orders")
    .writeStream.foreachBatch(upsert)
    .option("checkpointLocation", "/Volumes/workspace/default/demo/_ckpt_silver")
    .trigger(availableNow=True).start())</code></pre>`},

    {type: 'check', title: 'Do it for real', hint: 'Incremental ingestion in Free Edition (availableNow only). Change workspace.default if needed.',
     tasks: [
      {title: 'Create a landing volume and drop file 1', how: '<pre><code>%sql\nCREATE VOLUME IF NOT EXISTS workspace.default.demo</code></pre><pre><code>base = "/Volumes/workspace/default/demo"\ndbutils.fs.put(f"{base}/landing/orders_1.json",\n  \'{"order_id": 1, "amount": "10.50"}\\n{"order_id": 2, "amount": "7.00"}\', True)</code></pre>'},
      {title: 'Run Auto Loader once', how: '<pre><code>from pyspark.sql import functions as F\n(spark.readStream.format("cloudFiles")\n   .option("cloudFiles.format", "json")\n   .option("cloudFiles.schemaLocation", f"{base}/_chk/schema")\n   .load(f"{base}/landing")\n   .withColumn("_source_file", F.col("_metadata.file_path"))\n .writeStream.option("checkpointLocation", f"{base}/_chk")\n   .trigger(availableNow=True)\n   .toTable("workspace.default.bronze_orders")).awaitTermination()\ndisplay(spark.table("workspace.default.bronze_orders"))</code></pre>Note amount is a string: JSON is inferred as strings.'},
      {title: 'Drop file 2 with a new column and run again', how: '<pre><code>dbutils.fs.put(f"{base}/landing/orders_2.json", \'{"order_id": 3, "amount": "5.25", "coupon": "NEW"}\', True)</code></pre>Run the same cell. It stops once to add coupon (addNewColumns); run it again. Only file 2 is processed.'},
      {title: 'COPY INTO the same files', how: '<pre><code>%sql\nCREATE TABLE IF NOT EXISTS workspace.default.bronze_copy;\nCOPY INTO workspace.default.bronze_copy FROM \'/Volumes/workspace/default/demo/landing\'\nFILEFORMAT = JSON COPY_OPTIONS (\'mergeSchema\' = \'true\');</code></pre>Run it twice: the second run loads 0 files.'},
      {title: 'Try rescue mode', how: 'Use a new checkpoint folder, add <code>.option("cloudFiles.schemaEvolutionMode", "rescue")</code>, and find coupon inside _rescued_data instead of its own column.'}],
     explain: `<p>You saw incremental ingestion for real: checkpoints remembering files, schema evolution, strings by default, source-file lineage, and COPY INTO's idempotence.</p>`}
  ],
  summary: `
    <h3>Methods</h3>
    <p>UI upload, spark.read / read_files, COPY INTO (idempotent SQL, thousands of files), Auto Loader (cloudFiles, millions of files), Lakeflow Connect standard connectors (files, Kafka) and managed connectors (SaaS, databases), partner tools, JDBC/REST in notebooks, streaming sources, Federation and Delta Sharing.</p>
    <h3>Auto Loader</h3>
    <p>Directory listing (default) or file notification. Schema modes: addNewColumns (stop, evolve, restart), rescue (_rescued_data), failOnNewColumns, none. schemaLocation required for inference; JSON/CSV inferred as strings unless inferColumnTypes or schemaHints. _metadata.file_path for lineage.</p>
    <h3>Structured Streaming</h3>
    <p>A table that keeps growing. Output modes: append (default), complete (aggregations), update. Triggers: default, processingTime, availableNow (best for scheduled jobs; the only one on serverless), once (legacy). One checkpoint per stream, never delete or share; Delta + checkpoint = exactly once.</p>
    <h3>Time and upserts</h3>
    <p>Tumbling, sliding and session windows; watermarks bound lateness in stateful operations only. foreachBatch + MERGE for upserts (make it idempotent). Delta stream sources must be append-only, or use skipChangeCommits or CDF. Monitor with status, lastProgress, awaitTermination, stop.</p>`
});
