// Lesson for level-1-explorer/ch04-spark-fundamentals.md.
// Exam: Section 3 (joins, tuning parameters) and Section 6 (skew, shuffle, spill).
LESSONS.push({
  id: 'ch04',
  title: 'Ch 4: Spark fundamentals',
  intro: 'How Spark thinks: jobs, stages and tasks, narrow and wide transformations, actions, the optimizer, partitions, joins, caching, file formats and read and write options.',
  missions: [
    {type: 'order', title: 'From action to tasks', hint: 'Put the pieces of a Spark run in order, from what you call to what the machines do.',
     steps: ['You call an action (count, write…)', 'Spark creates a job', 'The job splits into stages at each shuffle', 'Each stage splits into tasks, one per partition', 'Tasks run in parallel on the workers'],
     doneMsg: 'Job → stages → tasks.',
     explain: `<pre><code>ACTION -> JOB -> STAGE 1 (read + filter) --shuffle--> STAGE 2 (group + aggregate)
                    tasks (one per partition)              tasks</code></pre>
      <p>Pizza analogy: the order is the job, dough prep and baking are stages, the cooks are tasks, and the shuffle is when everyone hands half-made pizzas to other cooks.</p>`},

    {type: 'mcq', title: 'Narrow, wide or action?', hint: 'Wide transformations shuffle data between machines: the expensive part.',
     options: ['Narrow transformation', 'Wide transformation (shuffle)', 'Action'],
     items: [
      {q: '<code>df.filter(F.col("fare") > 20)</code>', a: 0, why: 'Each output partition needs only one input partition.'},
      {q: '<code>df.groupBy("city").count()</code>', a: 1, why: 'Rows of one city sit on many machines, so they must be shuffled together.'},
      {q: '<code>df.withColumn("tax", F.col("price") * 0.1)</code>', a: 0, why: 'Row by row, no data movement.'},
      {q: '<code>orders.join(customers, "customer_id")</code>', a: 1, why: 'Joins usually shuffle, unless one side is broadcast.'},
      {q: '<code>df.count()</code>', a: 2, why: 'Returns a result, so it triggers the work.'},
      {q: '<code>df.orderBy("fare")</code>', a: 1, why: 'A global sort is a full shuffle.'},
      {q: '<code>df.write.saveAsTable("t")</code>', a: 2, why: 'Writing is an action.'},
      {q: '<code>df.distinct()</code>', a: 1, why: 'Duplicates may sit on different machines.'}],
     explain: `<ul><li><b>Narrow</b> (no shuffle, fast): select, filter, withColumn, drop, union.</li><li><b>Wide</b> (shuffle, slower): groupBy, join, distinct, orderBy, repartition.</li><li><b>Actions</b>: collect, take, first, head, count (return to driver); show, display; write.</li></ul><p>Danger: <code>collect()</code> pulls every row into the driver and can crash it. Prefer take(10) or limit(10).</p>`},

    {type: 'mcq', title: 'APIs and the optimizer', hint: 'Why DataFrames and SQL are the default.',
     items: [
      {q: 'Which API should you use by default?', o: ['RDD', 'DataFrame (or SQL)', 'Dataset in Python', 'None'], a: 1, why: 'DataFrames are optimised by Catalyst. RDDs are not. Datasets exist only in Scala and Java.'},
      {q: 'SQL vs the DataFrame API for the same query: which is faster?', o: ['SQL', 'DataFrame', 'Neither: they compile to the same plan', 'It depends on the weekday'], a: 2, why: 'Pick the one you read best.'},
      {q: 'Order Catalyst\'s phases: which comes first?', o: ['Code generation', 'Analysis (check tables and columns exist)', 'Physical planning', 'Logical optimisation'], a: 1, why: 'Analysis → logical optimisation (e.g. push filters early) → physical planning (choose join strategy) → code generation.'},
      {q: 'In <code>df.explain()</code> output you see <code>PushedFilters: [GreaterThan(fare_amount,20.0)]</code>. Meaning?', o: ['The filter failed', 'The filter is applied during the file scan, so less data is read', 'The filter runs last', 'Nothing'], a: 1, why: 'Lazy evaluation lets Spark see the whole plan and push filters down.'},
      {q: 'Which operator in a plan marks a shuffle?', o: ['Scan', 'Exchange', 'Project', 'Filter'], a: 1, why: 'Exchange = data moves between machines.'},
      {q: '<code>result.explain()</code> on a huge table takes how long?', o: ['Minutes: it runs the query', 'An instant: it shows the plan and runs nothing', 'It fails', 'Same as count()'], a: 1, why: 'explain is not an action.'}],
     explain: `<p>Because transformations are lazy, Catalyst sees the whole plan and rewrites it in four phases: analysis, logical optimisation, physical planning, code generation. Read plans bottom-up with <code>df.explain()</code>: Scan with PushedFilters, Exchange for shuffles, BroadcastHashJoin, HashAggregate twice around an Exchange, and AdaptiveSparkPlan when AQE may still change it.</p>`},

    {type: 'mcq', title: 'Partitions, joins and tuning', hint: 'On the 2026 exam: broadcast joins and the basic tuning settings.',
     items: [
      {q: 'Reduce 200 partitions to 10 before writing fewer files. Cheapest?', o: ['repartition(10)', 'coalesce(10)', 'orderBy', 'cache()'], a: 1, why: 'coalesce merges neighbours with no shuffle. repartition does a full shuffle but gives even sizes and can increase.'},
      {q: 'How many partitions does a shuffle create by default?', o: ['8', '64', '200 (spark.sql.shuffle.partitions)', 'One per core'], a: 2, why: 'AQE can coalesce small ones at runtime.'},
      {q: 'One table is tiny (country codes), the other huge. Best join?', o: ['Sort-merge join', 'Broadcast hash join', 'Cartesian', 'Shuffle hash join'], a: 1, why: 'Copy the small table to every worker; the big table is never shuffled.'},
      {q: 'Spark broadcasts automatically when one side is under which setting (10 MB by default)?', o: ['spark.sql.shuffle.partitions', 'spark.sql.autoBroadcastJoinThreshold', 'spark.executor.memory', 'spark.default.parallelism'], a: 1, why: 'Set it to -1 to turn automatic broadcasting off. You can also hint: big.join(broadcast(small), "key").'},
      {q: 'Two large tables joined on a key. What does Spark use by default?', o: ['Broadcast hash join', 'Sort-merge join', 'Nested loop', 'No join'], a: 1, why: 'Shuffle and sort both sides, then merge.'},
      {q: 'What does Adaptive Query Execution (AQE) do?', o: ['Nothing on Databricks', 'Changes the plan while running: coalesces small partitions, switches to broadcast, splits skewed partitions', 'Caches everything', 'Adds workers'], a: 1, why: 'On by default in modern Spark and Databricks.'},
      {q: 'After changing <code>spark.sql.shuffle.partitions</code>, what must you do?', o: ['Nothing', 'Re-measure the run time, one change at a time', 'Restart the workspace', 'Drop the table'], a: 1, why: 'The exam guide says it literally: understand the parameters and re-measure.'}],
     explain: `<ul><li><b>Partition:</b> the slice one task processes. Too few = idle workers; too many tiny ones = overhead.</li>
      <li><b>repartition(n):</b> up or down, full shuffle, even sizes. <b>coalesce(n):</b> down only, no shuffle, maybe uneven.</li>
      <li><b>Joins:</b> broadcast hash (one side small), sort-merge (both large, default), shuffle hash (one smaller but too big to broadcast), nested loop or cartesian (no key, slow).</li>
      <li><b>Tuning settings:</b> spark.sql.shuffle.partitions (200), spark.sql.autoBroadcastJoinThreshold (10 MB, -1 = off), spark.default.parallelism (RDD default partitions), spark.executor.memory and spark.driver.memory. Change one, re-measure.</li></ul>`},

    {type: 'mcq', title: 'Caching', hint: 'Spark cache vs Databricks disk cache.',
     items: [
      {q: 'You call <code>df.cache()</code> and nothing seems to happen. Why?', o: ['It failed', 'cache is lazy: nothing is stored until an action runs', 'It needs a restart', 'It only works in SQL'], a: 1, why: 'count() after cache() caches the whole DataFrame; take(1) may cache only part.'},
      {q: 'When is caching worth it?', o: ['Always', 'When you reuse the same computed DataFrame several times', 'Before every write', 'Never'], a: 1, why: 'It costs memory. Free it with unpersist().'},
      {q: 'Which cache works automatically, copying remote files to workers\' local SSDs?', o: ['df.persist()', 'The Databricks disk cache', 'A temp view', 'MEMORY_ONLY'], a: 1, why: 'You do nothing; it refreshes when files change.'},
      {q: 'The default storage level for a DataFrame cache?', o: ['MEMORY_ONLY', 'MEMORY_AND_DISK', 'DISK_ONLY', 'NONE'], a: 1, why: 'RAM first, spills to disk if needed.'}],
     explain: `<p>Spark cache (<code>cache()</code>/<code>persist()</code>): you control it, lazy, freed with unpersist, levels MEMORY_ONLY, MEMORY_AND_DISK (default), DISK_ONLY. Databricks disk cache: automatic copies of remote files on local SSDs. Note: serverless compute (Free Edition) does not support <code>df.cache()</code>; study it by reading.</p>`},

    {type: 'mcq', title: 'Formats, reading and writing', hint: 'Read options, corrupt rows and write modes.',
     items: [
      {q: 'Best practice for reading CSV in production?', o: ['inferSchema always', 'An explicit schema: faster and safer', 'Read as text', 'No header'], a: 1, why: 'inferSchema needs an extra pass over the data and can guess wrong.'},
      {q: 'Stop the read at the first bad row.', o: ['PERMISSIVE', 'DROPMALFORMED', 'FAILFAST', 'ignore'], a: 2, why: 'PERMISSIVE (default) keeps bad rows with nulls; DROPMALFORMED drops them silently.'},
      {q: '<code>df.write.saveAsTable("t")</code> with no mode, and t already exists. What happens?', o: ['Rows are appended', 'Data is replaced', 'It fails (errorifexists is the default)', 'Nothing'], a: 2, why: 'Modes: append, overwrite, errorifexists (default), ignore.'},
      {q: 'Which format is row-based binary, good for streaming and schema evolution?', o: ['Parquet', 'Avro', 'ORC', 'CSV'], a: 1, why: 'Parquet and ORC are columnar; Avro is row-based.'},
      {q: 'pandas vs PySpark: which is eager (runs immediately)?', o: ['pandas', 'PySpark', 'Both', 'Neither'], a: 0, why: 'pandas runs on one machine, eagerly. spark_df.toPandas() pulls everything to the driver, like collect().'}],
     explain: `<p>Formats: CSV (text rows, no types), JSON (nested), Parquet (columnar, typed), ORC (columnar), Avro (row-based binary), Delta (Parquet + log, ACID), text and binaryFile (raw). CSV options: header, inferSchema, sep, schema. Corrupt rows: PERMISSIVE, DROPMALFORMED, FAILFAST. Write modes: append, overwrite, errorifexists (default), ignore.</p>`},

    {type: 'tf', title: 'Traps', hint: 'Classic Spark mistakes.',
     items: [
      {q: '<code>repartition(1)</code> is a cheap way to write one file from a big table.', a: false, why: 'All data goes through one task. Slow on big data.'},
      {q: '<code>orderBy</code> on a huge table is a full shuffle, so sort only when you must.', a: true, why: 'For example, only the final output.'},
      {q: '<code>spark.table("t").filter(...).groupBy("a").count().orderBy("count")</code> has about three stages.', a: true, why: 'Two wide operations (groupBy, orderBy) cut the work into three stages.'},
      {q: 'In the Spark UI, one task taking 10 minutes while the others take 30 seconds points to data skew.', a: true, why: 'One partition is far bigger. Fix with AQE skew handling or by salting the key.'},
      {q: 'Adding workers always fixes a slow stage.', a: false, why: 'Not when one skewed task or the driver is the bottleneck.'}],
     explain: `<p>Shuffles are the expensive part: avoid needless wide operations, sort only at the end, never squeeze big data into one partition. Skew shows as one task far longer than its stage; disk spill means partitions do not fit in memory.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Free Edition is serverless: you see a query profile rather than the full Spark UI, and cache() is not available. Everything below works.',
     tasks: [
      {title: 'Feel lazy evaluation', how: '<pre><code>df = spark.range(1, 1000001)\nevens = df.filter("id % 2 = 0")   # instant: only a plan\nprint(evens.count())               # the work happens here</code></pre>'},
      {title: 'Read a plan', how: '<pre><code>result = (spark.table("samples.nyctaxi.trips")\n    .filter("fare_amount > 20")\n    .select("pickup_zip", "fare_amount"))\nresult.explain()</code></pre>Find PushedFilters in the output.'},
      {title: 'See a broadcast join in the plan', how: '<pre><code>trips = spark.table("samples.nyctaxi.trips")\nzips = spark.createDataFrame([(10001, "Manhattan"), (11201, "Brooklyn")], "zip INT, borough STRING")\nq = (trips.filter("fare_amount > 20")\n          .join(zips, trips.pickup_zip == zips.zip)\n          .groupBy("borough").count())\nq.explain()</code></pre>Find BroadcastHashJoin, Exchange and HashAggregate.'},
      {title: 'Same query in SQL and Python', how: 'Write the borough count above as a %sql query too. Compare the plans with EXPLAIN in SQL.'},
      {title: 'Open the query profile', how: 'After running q.count(), open the performance or query profile link under the cell and find the slowest step.'}],
     explain: `<p>You saw laziness, filter pushdown, a broadcast join and a shuffle in real plans: the skills behind every performance question.</p>`}
  ],
  summary: `
    <h3>How Spark runs</h3>
    <p>Action → job → stages (split at shuffles) → tasks (one per partition), in parallel on workers.</p>
    <h3>APIs and Catalyst</h3>
    <p>Use DataFrames and SQL (same plan, optimised by Catalyst); avoid RDDs; Datasets are Scala/Java only. Catalyst: analysis → logical optimisation → physical planning → code generation. See plans with explain().</p>
    <h3>Transformations and actions</h3>
    <p>Narrow: select, filter, withColumn, drop, union. Wide (shuffle): groupBy, join, distinct, orderBy, repartition. Actions: collect, take, first, head, count, show, display, write. Never collect() big data.</p>
    <h3>Partitions, joins, tuning</h3>
    <p>repartition (shuffle, up or down, even) vs coalesce (no shuffle, down only). Shuffle partitions default 200. AQE adjusts plans at runtime. Joins: broadcast hash (small side, under autoBroadcastJoinThreshold 10 MB), sort-merge (default for big), shuffle hash, nested loop. Tune one setting at a time and re-measure.</p>
    <h3>Caching and formats</h3>
    <p>cache()/persist() are lazy and cost memory (default MEMORY_AND_DISK); the Databricks disk cache is automatic. CSV, JSON, Parquet, ORC, Avro, Delta, text, binaryFile. Explicit schemas, corrupt-row modes (PERMISSIVE default, DROPMALFORMED, FAILFAST), write modes (errorifexists default, append, overwrite, ignore). pandas is eager and single-machine.</p>`
});
