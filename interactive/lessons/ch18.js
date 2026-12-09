// Lesson for level-3-practitioner/ch18-advanced-streaming.md.
LESSONS.push({
  id: 'ch18',
  title: 'Ch 18: Advanced streaming',
  intro: 'Streams that run for months: state and the RocksDB store, watermarked deduplication, stream-static and stream-stream joins, Kafka, rate limits, exactly-once foreachBatch writes, safe code changes and monitoring.',
  missions: [
    {type: 'mcq', title: 'State', hint: 'Stateless forgets each row; stateful remembers between micro-batches.',
     items: [
      {q: 'Which of these is stateful?', o: ['filter', 'withColumn', 'dropDuplicates', 'select'], a: 2, why: 'It remembers every key seen. Also windowed aggregations, stream-stream joins and transformWithState.'},
      {q: 'A groupBy(window(...)) stream runs for months without a watermark. What happens?', o: ['Nothing special', 'State grows without limit until the stream fails', 'It switches to batch', 'Old windows are dropped automatically'], a: 1, why: 'Every stateful stream needs a watermark.'},
      {q: 'Very large state causes long GC pauses. Which state store helps?', o: ['The default in-memory store', 'RocksDB (state on local disk, off the JVM heap)', 'A temp view', 'A Delta table'], a: 1, why: 'State is saved with the checkpoint either way.'},
      {q: 'How do you pick a watermark delay?', o: ['Always 10 minutes', 'Measure real lateness (e.g. the 99th percentile of ingest_time - event_time) and balance it against state size and latency', 'As long as possible', 'As short as possible'], a: 1, why: 'Longer: more late data accepted, larger state, slower append-mode results.'}],
     explain: `<table><tr><th>Operation</th><th>State kept</th></tr><tr><td>Windowed aggregation</td><td>One running aggregate per window and key</td></tr><tr><td>dropDuplicates</td><td>Every key seen</td></tr><tr><td>Stream-stream join</td><td>Buffered rows from both sides</td></tr><tr><td>applyInPandasWithState / transformWithState</td><td>Your custom state</td></tr></table>`},

    {type: 'mcq', title: 'Deduplicate and join', hint: 'Bounded state is the goal.',
     items: [
      {q: 'Remove duplicate event_ids that arrive within 2 hours, with bounded state, even if duplicates have different event times.', o: ['dropDuplicates(["event_id"]) without watermark', 'withWatermark("event_time", "2 hours").dropDuplicatesWithinWatermark(["event_id"])', 'dropDuplicates(["event_id", "event_time"])', 'DISTINCT in a view'], a: 1, why: 'Without a watermark, state grows forever; with event_time in the key, only identical timestamps match.'},
      {q: 'Deduplicate against ALL history, not just a window.', o: ['A longer watermark', 'MERGE in foreachBatch against the target (insert when not matched)', 'complete mode', 'RocksDB'], a: 1, why: 'Correct but more expensive.'},
      {q: 'A stream joined to a Delta dimension table (stream-static). Does it see dimension updates?', o: ['No, never', 'Yes: the static side is re-read each micro-batch', 'Only after restart', 'Only with CDF'], a: 1, why: 'Stream-static joins keep no state.'},
      {q: 'Stream-stream LEFT OUTER join of impressions and clicks. What is required?', o: ['Nothing', 'Watermarks on both sides plus a time-range join condition', 'A broadcast hint', 'complete mode'], a: 1, why: 'Unmatched impressions are emitted only after the watermark passes.'}],
     explain: `<pre><code>imp = spark.readStream.table("ads.bronze.impressions").withWatermark("imp_time", "2 hours").alias("imp")
clk = spark.readStream.table("ads.bronze.clicks").withWatermark("click_time", "3 hours").alias("clk")
matched = imp.join(clk, F.expr("""
    imp.ad_id = clk.ad_id AND
    click_time &gt;= imp_time AND click_time &lt;= imp_time + INTERVAL 1 HOUR"""), "leftOuter")</code></pre>`},

    {type: 'mcq', title: 'Kafka and rate limits', hint: 'Sources and backfills.',
     items: [
      {q: 'Kafka delivers key and value as…', o: ['Strings', 'Binary: cast and parse them (from_json)', 'JSON structs', 'Delta rows'], a: 1, why: 'Keep partition and offset columns in Bronze for replays and debugging.'},
      {q: 'You change startingOffsets to "latest" and restart with the same checkpoint. What happens?', o: ['It jumps to latest', 'Nothing: after the first run, offsets come from the checkpoint', 'The stream fails', 'It reprocesses all'], a: 1, why: 'startingOffsets only applies to the very first run.'},
      {q: 'A backfill from Kafka tries to read months of data in one batch. Cap it with…', o: ['maxOffsetsPerTrigger', 'maxFilesPerTrigger', 'skipChangeCommits', 'startingVersion'], a: 0, why: 'Files and Auto Loader: maxFilesPerTrigger / cloudFiles.maxFilesPerTrigger, maxBytesPerTrigger.'},
      {q: 'Start a Delta stream source from version 15 on the first run.', o: ['startingVersion = 15', 'maxBytesPerTrigger', 'readChangeFeed only', 'txnVersion'], a: 0, why: 'Or startingTimestamp.'}],
     explain: `<pre><code>raw = (spark.readStream.format("kafka")
    .option("kafka.bootstrap.servers", "broker1:9092")
    .option("subscribe", "pos-transactions")
    .option("startingOffsets", "earliest")     # first run only
    .option("maxOffsetsPerTrigger", 100000)
    .load())
parsed = raw.select(F.from_json(F.col("value").cast("string"), schema).alias("d"),
                    "partition", "offset", "timestamp").select("d.*", "partition", "offset", "timestamp")</code></pre>`},

    {type: 'mcq', title: 'Exactly-once foreachBatch', hint: 'A batch can run twice if the stream fails after writing but before the checkpoint records it.',
     items: [
      {q: 'Which two Delta writer options make a plain append in foreachBatch idempotent?', o: ['txnAppId and txnVersion', 'mergeSchema and overwriteSchema', 'replaceWhere and partitionBy', 'checkpointLocation and trigger'], a: 0, why: 'Delta records the last version per app id in the txn action and skips repeats.'},
      {q: 'What should txnVersion be?', o: ['A random number', 'The batch_id passed to your function', 'The current time', 'Always 1'], a: 1, why: 'txnAppId must be stable per stream and never reused by another stream.'},
      {q: 'One stream writes to two tables (fan-out). Why persist() the batch?', o: ['Required by Delta', 'So the batch is computed once, not once per write', 'For security', 'To keep state'], a: 1, why: 'Unpersist at the end.'},
      {q: 'The other way to make foreachBatch correct on replay?', o: ['Idempotent logic: MERGE on a key', 'complete mode', 'A longer watermark', 'Bigger cluster'], a: 0, why: 'Writing the same rows twice then changes nothing.'}],
     explain: `<pre><code>APP_ID = "orders_fanout_v1"
def write_both(batch_df, batch_id):
    batch_df.persist()
    (batch_df.filter("channel = 'online'").write.format("delta")
        .option("txnAppId", APP_ID).option("txnVersion", batch_id)
        .mode("append").saveAsTable("sales.silver.online_orders"))
    (batch_df.filter("channel = 'store'").write.format("delta")
        .option("txnAppId", APP_ID).option("txnVersion", batch_id)
        .mode("append").saveAsTable("sales.silver.store_orders"))
    batch_df.unpersist()</code></pre>`},

    {type: 'tf', title: 'Safe changes and monitoring', hint: 'Restarting with the same checkpoint after a code change: allowed?',
     items: [
      {q: 'Adding a stateless filter or select, same checkpoint.', a: true, why: 'Generally safe.'},
      {q: 'Changing the grouping key of a streaming aggregation, same checkpoint.', a: false, why: 'The state schema changes: start a new checkpoint.'},
      {q: 'Changing spark.sql.shuffle.partitions for a stateful query, same checkpoint.', a: false, why: 'It is fixed in the checkpoint.'},
      {q: 'Changing the trigger interval or maxFilesPerTrigger, same checkpoint.', a: true, why: 'Rate and trigger changes are fine.'},
      {q: 'Reading a different source table or topic, same checkpoint.', a: false, why: 'New checkpoint, plus a plan to avoid reprocessing (startingVersion, or an idempotent MERGE).'},
      {q: 'If inputRowsPerSecond stays above processedRowsPerSecond, the stream is falling behind.', a: true, why: 'More compute, bigger batches, less work per row. Alert on backlog with a StreamingQueryListener.'},
      {q: 'Real-time mode supports Delta as a sink and works with Photon.', a: false, why: 'It is in Public Preview (runtime 16.4+), for sub-second latency, with sinks such as Kafka, not Delta, and without Photon. Most needs are met by scheduled availableNow.'}],
     explain: `<pre><code>q.lastProgress    # numInputRows, inputRowsPerSecond, processedRowsPerSecond, durationMs, stateOperators
q.recentProgress  # recent reports
q.status          # waiting or processing?</code></pre>
      <table><tr><th>Option</th><th>Latency</th><th>Cost</th></tr><tr><td>Scheduled availableNow</td><td>Minutes to hours</td><td>Lowest</td></tr><tr><td>Continuous micro-batch</td><td>Seconds</td><td>Always on</td></tr><tr><td>Real-time mode (preview)</td><td>Sub-second</td><td>Highest</td></tr></table>`},

    {type: 'check', title: 'Do it for real', hint: 'Free Edition supports availableNow streams; that is enough to see state, dedup and idempotent writes.',
     tasks: [
      {title: 'Create an events table with duplicates', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.events AS\nSELECT * FROM VALUES\n  (1, TIMESTAMP\'2026-12-01 10:00:00\', \'click\'),\n  (1, TIMESTAMP\'2026-12-01 10:05:00\', \'click\'),\n  (2, TIMESTAMP\'2026-12-01 10:10:00\', \'view\')\nAS t(event_id, event_time, kind);</code></pre>'},
      {title: 'Deduplicate within a watermark', how: '<pre><code>base = "/Volumes/workspace/default/demo/_chk"\n(spark.readStream.table("workspace.default.events")\n   .withWatermark("event_time", "2 hours")\n   .dropDuplicatesWithinWatermark(["event_id"])\n .writeStream.option("checkpointLocation", f"{base}/dedup")\n   .trigger(availableNow=True).toTable("workspace.default.events_dedup")).awaitTermination()\ndisplay(spark.table("workspace.default.events_dedup"))</code></pre>Two rows: event 1 once, event 2 once.'},
      {title: 'Fan out with idempotent writes', how: '<pre><code>APP_ID = "events_fanout_v1"\ndef fan(batch_df, batch_id):\n    for kind in ["click", "view"]:\n        (batch_df.filter(f"kind = \'{kind}\'").write.format("delta")\n            .option("txnAppId", APP_ID).option("txnVersion", batch_id)\n            .mode("append").saveAsTable(f"workspace.default.events_{kind}"))\n(spark.readStream.table("workspace.default.events_dedup").writeStream\n   .foreachBatch(fan).option("checkpointLocation", f"{base}/fanout")\n   .trigger(availableNow=True).start()).awaitTermination()</code></pre>'},
      {title: 'Read the progress', how: 'Assign the started query to <code>q</code> before awaitTermination and print <code>q.lastProgress</code>: find numInputRows and stateOperators.'},
      {title: 'Break a checkpoint rule (safely)', how: 'First add a row so a batch actually runs: <code>INSERT INTO workspace.default.events VALUES (3, TIMESTAMP\'2026-12-01 10:20:00\', \'view\')</code>. Then change the dedup key to ["event_id", "kind"] and rerun with the same checkpoint. Expect a state schema error (the exact message varies by runtime); then use a new checkpoint folder.'}],
     explain: `<p>You ran a stateful, watermarked dedup, an exactly-once fan-out and a forbidden checkpoint change.</p>`}
  ],
  summary: `
    <h3>State</h3>
    <p>Stateful: windows, dropDuplicates, stream-stream joins, custom state. Watermarks bound state; RocksDB for large state. Choose the delay from measured lateness.</p>
    <h3>Dedup and joins</h3>
    <p>dropDuplicatesWithinWatermark for bounded dedup by key; MERGE for dedup against all history. Stream-static: no state, static side re-read each batch. Stream-stream: watermarks + time-range condition; outer rows after the watermark.</p>
    <h3>Sources</h3>
    <p>Kafka: binary key/value, keep partition/offset, startingOffsets first run only, maxOffsetsPerTrigger. Files: maxFilesPerTrigger, maxBytesPerTrigger. Delta: startingVersion/Timestamp, skipChangeCommits.</p>
    <h3>Exactly once</h3>
    <p>foreachBatch may replay a batch: MERGE on a key, or txnAppId + txnVersion (= batch_id). Persist for fan-out.</p>
    <h3>Operations</h3>
    <p>New checkpoint for stateful logic, shuffle partitions or source changes; triggers, rate limits and stateless changes are fine. Monitor lastProgress, recentProgress, status, listeners; input rate above processing rate = falling behind. Latency: availableNow, continuous micro-batch, real-time mode (preview).</p>`
});
