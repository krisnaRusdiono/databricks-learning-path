// Lesson for level-3-practitioner/ch16-spark-performance.md.
// Professional exam: cost and performance optimisation; Associate: troubleshooting.
LESSONS.push({
  id: 'ch16',
  title: 'Ch 16: Spark performance',
  intro: 'Tuning like a professional: measure first, read the fingerprints of the six usual causes, do partition maths, know what AQE fixes and what it cannot, choose joins on purpose, salt skew, and stop the anti-patterns.',
  missions: [
    {type: 'order', title: 'The tuning loop', hint: 'Never tune by guessing. Put the loop in order.',
     steps: ['Measure: find the slowest stage in the Spark UI or query profile', 'Diagnose: name the cause (skew, spill, shuffle, small files, bad join, UDF)', 'Fix one thing', 'Measure again and keep the change only if it helped'],
     doneMsg: 'One change at a time, or you will never know what worked.',
     explain: `<p>The biggest wins usually come from <b>reading and moving less data</b>, not from configuration settings.</p>`},

    {type: 'mcq', title: 'Read the fingerprint', hint: 'What does the Spark UI or plan tell you?',
     options: ['Data skew', 'Spill', 'Large shuffle', 'Small files', 'Bad join strategy', 'Python UDF'],
     items: [
      {q: 'Stage summary: median task 3 s, max task 14 min; max shuffle read 38 GB vs median 48 MB.', a: 0, why: 'One key (often NULL, "unknown" or one giant customer) holds most rows.'},
      {q: '"Spill (memory)" and "Spill (disk)" are non-zero for most tasks.', a: 1, why: 'Partitions do not fit in memory: more partitions, more memory per core, filter earlier.'},
      {q: 'Thousands of tiny tasks, each reading a few KB.', a: 3, why: 'OPTIMIZE, auto compaction, optimized writes.'},
      {q: 'The plan shows a sort-merge join where one side is 5 MB.', a: 4, why: 'Broadcast hint, or refresh statistics so the optimiser knows it is small.'},
      {q: '<code>ArrowEvalPython</code> or <code>BatchEvalPython</code> appears in the plan next to a slow stage.', a: 5, why: 'Built-ins first; a pandas UDF if you must.'},
      {q: '"Shuffle write" is 2 TB for a join where you only need 4 columns.', a: 2, why: 'Select columns and filter before the join; broadcast small tables.'}],
     explain: `<table><tr><th>Spark UI tab</th><th>Look at</th></tr><tr><td>Jobs</td><td>Which action took the time</td></tr><tr><td>Stages</td><td>Duration, input, shuffle read/write, spill</td></tr><tr><td>Stage detail</td><td>Min / median / max task time: max ≫ median is skew</td></tr><tr><td>SQL / DataFrame</td><td>Plan graph, rows per operator, join chosen</td></tr><tr><td>Executors</td><td>Memory, GC time (&gt;10% is a warning), failed tasks</td></tr><tr><td>Storage</td><td>What is cached</td></tr></table>
      <p>On serverless (and Free Edition) you read the <b>query profile</b> instead of the full Spark UI.</p>`},

    {type: 'mcq', title: 'Partition maths and AQE', hint: 'Aim for shuffle partitions of about 100 to 200 MB.',
     items: [
      {q: 'A join shuffles 400 GB with the default 200 shuffle partitions. Each partition is about…', o: ['200 MB', '2 GB, so it spills', '20 MB', '400 MB'], a: 1, why: '400 GB / 200 = 2 GB.'},
      {q: 'Same join on 160 cores. A good shuffle partition count?', o: ['200', 'About 2,000, for example 1,920 or 2,080 (multiples of 160)', '160', '20,000'], a: 1, why: '400 GB / 200 MB ≈ 2,000, rounded to a multiple of the core count.'},
      {q: 'A join shuffles 1 TB. Roughly how many partitions?', o: ['200', 'About 5,000 to 10,000', '50', '1 million'], a: 1, why: '1 TB / 100–200 MB.'},
      {q: 'Which of these does AQE NOT fix?', o: ['Coalescing tiny shuffle partitions', 'Switching to a broadcast join when a side turns out small', 'Splitting skewed join partitions', 'A skewed groupBy or a slow Python UDF'], a: 3, why: 'Nor reading far more data than you need.'},
      {q: 'How does AQE decide?', o: ['From guesses at planning time', 'From real statistics of finished stages, at runtime', 'From the cluster size only', 'Randomly'], a: 1, why: 'It is on by default. With AQE you can set a high partition count and let it coalesce.'}],
     explain: `<table><tr><th>Setting</th><th>Default</th><th>Controls</th></tr><tr><td>spark.sql.files.maxPartitionBytes</td><td>128 MB</td><td>Read task size</td></tr><tr><td>spark.sql.shuffle.partitions</td><td>200 (Databricks can use auto)</td><td>Tasks after a shuffle</td></tr><tr><td>Total cores</td><td>Cluster size</td><td>Tasks at once</td></tr></table>`},

    {type: 'mcq', title: 'Joins and skew', hint: 'Choose the join and the skew fix on purpose.',
     items: [
      {q: 'Two large tables joined on an equality key. Default strategy?', o: ['Broadcast hash join', 'Sort-merge join', 'Cartesian', 'Nested loop'], a: 1, why: 'Shuffles and sorts both sides.'},
      {q: 'Default broadcast threshold (spark.sql.autoBroadcastJoinThreshold)?', o: ['1 MB', '10 MB', '1 GB', 'None'], a: 1, why: 'A few hundred MB is the practical upper limit for a hint before out-of-memory risk.'},
      {q: '<code>ON a.ts &gt; b.start</code> with no equality condition gives…', o: ['A broadcast hash join', 'A broadcast nested loop or Cartesian join: can be extremely slow', 'A sort-merge join', 'An error'], a: 1, why: 'Add an equality key if at all possible.'},
      {q: '30% of orders have customer_id NULL (guest checkouts) and they do not need customer data. Cheapest fix?', o: ['Salting', 'Filter the NULL keys out of the join, then union them back', 'Bigger cluster', 'repartition(1)'], a: 1, why: 'Fix order: filter junk keys, broadcast, AQE, split the hot key, salt.'},
      {q: 'Why must the small side be copied once per salt value?', o: ['For speed', 'Each salted key on the big side needs a matching row for every salt value', 'To avoid spill', 'It must not be'], a: 1, why: 'Skewed aggregation instead: aggregate by (key, salt), then by key.'}],
     explain: `<pre><code>from pyspark.sql import functions as F
from pyspark.sql.functions import broadcast
big.join(broadcast(small), "store_id")              # force a broadcast
# SQL: SELECT /*+ BROADCAST(s) */ * FROM sales f JOIN stores s ON f.store_id = s.store_id

SALT = 16
orders_s = orders.withColumn("salt", (F.rand() * SALT).cast("int"))
customers_s = customers.crossJoin(spark.range(SALT).withColumnRenamed("id", "salt"))
joined = orders_s.join(customers_s, ["customer_id", "salt"]).drop("salt")</code></pre>`},

    {type: 'mcq', title: 'Memory, layout, Photon', hint: 'Out-of-memory errors and files.',
     items: [
      {q: 'Driver out of memory. Two classic causes?', o: ['collect()/toPandas() on big data, or broadcasting too much', 'Too many shuffle partitions', 'OPTIMIZE', 'Photon'], a: 0, why: 'Executor OOM: very large partitions, skew, big UDF objects.'},
      {q: 'GC time is 25% of task time. Suspect…', o: ['Too many JVM objects, often from caching too much', 'Small files', 'A watermark', 'Missing grants'], a: 0, why: 'Cache less; fewer, bigger executors.'},
      {q: 'Healthy file sizes for a large Delta table?', o: ['A few KB', 'About 128 MB to 1 GB', '10 GB+', 'Exactly 1 MB'], a: 1, why: 'Thousands of small files slow every read.'},
      {q: 'Delta collects min/max statistics on how many leading columns by default?', o: ['All', '32', '8', 'None'], a: 1, why: 'Put filter columns early, or change delta.dataSkippingNumIndexedCols.'},
      {q: 'Photon does NOT speed up…', o: ['Scans', 'Joins and aggregations', 'Python UDFs and RDD code', 'Writes'], a: 2, why: 'It is the native vectorised engine for SQL and DataFrames.'}],
     explain: `<p>Liquid clustering: pick the 1 to 4 columns used most in filters and joins. Avoid functions on filter columns (<code>WHERE year(d) = 2025</code>) because they can stop min/max statistics from being used.</p>`},

    {type: 'mcq', title: 'Unlearn the anti-patterns', hint: 'What should you do instead?',
     items: [
      {q: 'A for loop over 365 dates, running one query per date.', o: ['Fine', 'One query with a filter on the date range', 'Add cache()', 'Run in 365 notebooks'], a: 1, why: 'Many small jobs, no parallelism.'},
      {q: '<code>df.count()</code> after every step "to check".', o: ['Good practice', 'Each count is a full job: count once at the end, or not at all', 'Required by Delta', 'Free'], a: 1, why: 'Actions trigger work.'},
      {q: '<code>.repartition(1)</code> to produce one output file for a big table.', o: ['Best practice', 'One task does all the work: only for tiny outputs', 'Speeds up writes', 'Needed for Delta'], a: 1, why: 'Let Spark write in parallel, and keep files healthy with OPTIMIZE.'},
      {q: 'Partition a table by customer_id (10 million values).', o: ['Great', 'Millions of tiny files: use liquid clustering', 'Required for joins', 'Faster OPTIMIZE'], a: 1, why: 'Partition only by low-cardinality keys, if at all.'},
      {q: 'The walkthrough cut a 2-hour job to 15 minutes. Mostly by…', o: ['Adding hardware', 'Splitting out NULL keys and broadcasting a 180 MB column subset of customers', 'Turning off AQE', 'More retries'], a: 1, why: 'Reading and moving less data.'}],
     explain: `<p>Also: cache only reused, expensive results; select only needed columns before joins; prefer built-ins and higher-order functions over row-by-row Python.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Free Edition is serverless: use EXPLAIN and the query profile instead of the Spark UI.',
     tasks: [
      {title: 'See the join the optimiser picks', how: '<pre><code>%sql\nEXPLAIN FORMATTED\nSELECT t.pickup_zip, COUNT(*)\nFROM samples.nyctaxi.trips t\nJOIN (SELECT DISTINCT pickup_zip FROM samples.nyctaxi.trips WHERE fare_amount &gt; 50) z\n  ON t.pickup_zip = z.pickup_zip\nGROUP BY t.pickup_zip</code></pre>Find BroadcastHashJoin (or SortMergeJoin) in the plan.'},
      {title: 'Force a broadcast with a hint', how: 'Add <code>/*+ BROADCAST(z) */</code> after SELECT and compare the plans.'},
      {title: 'Make skew and find it', how: '<pre><code>from pyspark.sql import functions as F\ndf = spark.range(2_000_000).withColumn("k", F.when(F.col("id") % 10 &lt; 7, F.lit(0)).otherwise(F.col("id") % 1000))\ndf.groupBy("k").count().orderBy(F.desc("count")).show(5)</code></pre>Key 0 holds 70% of the rows: that is how you find a hot key.'},
      {title: 'Read a query profile', how: 'Run the join query without EXPLAIN, open it in the query history and find the slowest operator, rows in/out of the join and any spill.'},
      {title: 'Compare file skipping', how: 'In the query profile, compare files pruned for <code>WHERE year(tpep_pickup_datetime) = 2016</code> and a plain date range.'}],
     explain: `<p>You read plans, forced a join strategy, found a hot key and read a profile: the measure and diagnose steps.</p>`}
  ],
  summary: `
    <h3>Mindset</h3>
    <p>Measure, diagnose, fix one thing, measure again. Biggest wins: read and move less data.</p>
    <h3>Fingerprints</h3>
    <p>Skew (max task ≫ median), spill (spill columns), large shuffle (GBs written), small files (tiny tasks), bad join (sort-merge with a small side), Python UDF (ArrowEvalPython/BatchEvalPython).</p>
    <h3>Partitions and AQE</h3>
    <p>maxPartitionBytes 128 MB; shuffle partitions 200 by default, aim 100–200 MB each, multiples of cores. AQE at runtime: coalesce partitions, switch to broadcast, split skewed join partitions; not skewed groupBy, UDFs or over-reading.</p>
    <h3>Joins and skew</h3>
    <p>Broadcast (10 MB threshold, hints up to a few hundred MB), shuffle hash, sort-merge (default for large), nested loop/Cartesian (no equality: avoid). Skew fixes: filter junk keys, broadcast, AQE, split the hot key, salt (copy small side per salt; two-step aggregation).</p>
    <h3>Memory and layout</h3>
    <p>Driver OOM: collect/toPandas, big broadcasts. Executor OOM: big partitions, skew. Spill: more partitions or memory. GC: cache less. Files 128 MB–1 GB; liquid clustering on 1–4 filter columns; stats on first 32 columns; Photon helps SQL/DataFrames, not Python UDFs or RDDs.</p>`
});
