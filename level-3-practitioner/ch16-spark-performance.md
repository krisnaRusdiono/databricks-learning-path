# Chapter 16: Spark performance engineering

> **Level:** Level 3: Practitioner  
> **Time:** 8 h  
> **Before this:** Level 2
>
> **You will be able to:**
> - Read the Spark UI and query plans
> - Fix skew, spill and shuffle problems
> - Use AQE, broadcast joins and Photon on purpose

## 16.1 The tuning mindset

Never tune by guessing. Use this loop:

```
  1. MEASURE   -> find the slowest stage in the Spark UI or Query Profile
  2. DIAGNOSE  -> name the cause: skew, spill, shuffle size, small files, bad join, UDF
  3. FIX ONE THING
  4. MEASURE AGAIN -> keep the change only if it helped
```

Most slow jobs have one of six causes, and each leaves a clear fingerprint:

| Cause | Fingerprint in the Spark UI | First fix to try |
| --- | --- | --- |
| **Data skew** | In one stage, max task time is 10x or more the median | AQE skew join, salting, broadcast the other side |
| **Spill** | "Spill (memory)" and "Spill (disk)" columns are non-zero | More memory per core, more shuffle partitions, filter earlier |
| **Large shuffle** | "Shuffle write" in GBs or TBs | Filter and select columns before joins, broadcast small tables |
| **Small files** | Thousands of tiny tasks, each reading a few KB | `OPTIMIZE`, auto compaction, optimized writes |
| **Bad join strategy** | Sort-merge join where one side is small | Broadcast hint, refresh table statistics |
| **Python UDFs** | `BatchEvalPython` or `ArrowEvalPython` in the plan, slow stage | Built-in functions, or a pandas UDF if you must |

## 16.2 Reading the Spark UI

| Tab | What to look at |
| --- | --- |
| **Jobs** | Which job (one per action) took the time |
| **Stages** | Duration, input size, shuffle read and write, spill. Open the slowest stage |
| **Stage detail** | The **summary metrics** table: compare Min, Median, and Max task duration. A Max far above the Median is skew |
| **SQL / DataFrame** | The query plan as a graph with row counts per operator. Look for row explosions and which join was chosen |
| **Executors** | Memory use, GC time (more than 10% of task time is a warning), failed tasks |
| **Storage** | What is cached and how much memory it uses |

**Worked example: spotting skew.** The summary metrics of a join stage show:

| Metric | Min | 25th pct | Median | 75th pct | Max |
| --- | --- | --- | --- | --- | --- |
| Duration | 2 s | 3 s | 3 s | 4 s | **14 min** |
| Shuffle read | 40 MB | 45 MB | 48 MB | 52 MB | **38 GB** |

One task reads 38 GB while the others read about 50 MB. One key (often `NULL`, `'unknown'`, or one huge customer) holds most of the data. The whole stage waits for that one task.

## 16.3 Partition math

Three numbers control parallelism:

| Setting | Default | Controls |
| --- | --- | --- |
| `spark.sql.files.maxPartitionBytes` | 128 MB | How big each read task is |
| `spark.sql.shuffle.partitions` | 200 in open-source Spark (Databricks can set it to `auto`) | How many tasks after a shuffle |
| Total cores in the cluster | Your cluster size | How many tasks run at the same time |

**Target:** shuffle partitions of roughly 100 to 200 MB each, and a task count that is a multiple of the core count.

**Worked example.** A join shuffles 400 GB. With 200 shuffle partitions, each partition holds 2 GB, which spills heavily. 400 GB / 200 MB is about 2,000 partitions. On a cluster with 160 cores, 1,920 or 2,080 (multiples of 160) are good choices. With AQE on, you can set a high number and let AQE **coalesce** small partitions for you.

## 16.4 Adaptive Query Execution (AQE)

AQE re-plans a query **at runtime** using real statistics from finished stages. It is on by default.

| AQE feature | What it does | Setting |
| --- | --- | --- |
| Coalesce partitions | Merges many tiny shuffle partitions into fewer, right-sized ones | `spark.sql.adaptive.coalescePartitions.enabled` |
| Switch join strategy | Turns a sort-merge join into a broadcast join if one side turns out small | Automatic |
| Skew join | Splits oversized partitions into several tasks | `spark.sql.adaptive.skewJoin.enabled` |

AQE fixes many problems but not all. It cannot fix a skewed `groupBy`, a bad UDF, or reading far more data than needed.

## 16.5 Join strategies

| Strategy | When Spark picks it | Cost |
| --- | --- | --- |
| **Broadcast hash join** | One side below `spark.sql.autoBroadcastJoinThreshold` (10 MB by default), or a hint | No shuffle of the big side. Fastest |
| **Shuffle hash join** | Medium-sized side that fits in memory per partition | Shuffles both sides |
| **Sort-merge join** | Default for two large tables | Shuffles and sorts both sides |
| **Broadcast nested loop / Cartesian** | No equality condition (`ON a.x > b.y`) | Can be extremely slow. Avoid |

```
from pyspark.sql.functions import broadcast
big.join(broadcast(small), 'store_id')            # force a broadcast

-- SQL hint
SELECT /*+ BROADCAST(s) */ * FROM sales f JOIN stores s ON f.store_id = s.store_id;
```

Broadcasting something too big crashes the driver or executors with out-of-memory errors. A few hundred MB is usually the practical limit.

## 16.6 Fixing skew with salting

If AQE skew handling is not enough (for example a skewed aggregation), spread the hot key over several partitions with a random "salt".

```
from pyspark.sql import functions as F

SALT = 16

# Big, skewed side: add a random salt 0..15
orders_s = orders.withColumn('salt', (F.rand() * SALT).cast('int'))

# Small side: copy every row 16 times, once per salt value
customers_s = customers.crossJoin(spark.range(SALT).withColumnRenamed('id', 'salt'))

joined = orders_s.join(customers_s, ['customer_id', 'salt']).drop('salt')
```

For a skewed aggregation, aggregate twice: first by `(key, salt)`, then by `key`.

**Other skew fixes, cheapest first:**

1. Filter out junk keys (`NULL`, `'unknown'`) if they do not belong in the result.
2. Broadcast the other side.
3. Rely on AQE skew join.
4. Process the hot key separately and `union` the results.
5. Salt.

## 16.7 Memory, spill, and out-of-memory errors

| Error or symptom | Usual cause | Fix |
| --- | --- | --- |
| Driver OOM | `collect()`, `toPandas()`, broadcasting too much, huge plans | Do not pull data to the driver, use a bigger driver, smaller broadcasts |
| Executor OOM | Very large partitions, skew, big UDF objects | More partitions, fix skew, more memory per core |
| Heavy spill | Shuffle partitions too large for memory | More shuffle partitions, memory-optimized nodes |
| Long GC time | Too many objects in the JVM, caching too much | Cache less, use fewer, bigger executors |

## 16.8 File layout and Photon

- **Target file sizes:** about 128 MB to 1 GB for large tables. Thousands of small files slow every read.
- **Liquid clustering** keeps files sorted by your filter columns so queries skip most files. Pick the 1 to 4 columns used most in filters and joins.
- **Statistics:** Delta collects min and max values for the first 32 columns by default. Put filter columns early in the schema, or change `delta.dataSkippingNumIndexedCols`.
- **Photon** is the native vectorized engine. It speeds up scans, joins, aggregations, and writes in SQL and DataFrames. It does not speed up Python UDFs or RDD code.

## 16.9 Anti-patterns to unlearn

| Anti-pattern | Why it hurts | Instead |
| --- | --- | --- |
| Row-by-row Python UDF | Moves every row between JVM and Python | Built-in functions, `F.when`, higher-order functions |
| `for` loop over dates running a query each time | Many small jobs, no parallelism | One query with a filter on the date range |
| `df.count()` everywhere "to check" | Each count is a full job | Count once, at the end, or not at all |
| `.repartition(1)` to make one file | One task does all the work | Only for tiny outputs |
| `cache()` on everything | Wastes memory, evicts useful data | Cache only reused, expensive results |
| `SELECT *` before a join | Shuffles columns you never use | Select only needed columns |
| Partitioning by a high-cardinality column | Millions of tiny files | Liquid clustering |

## 16.10 Level up: a full tuning walkthrough

**Situation:** a nightly job joining `orders` (800 GB) with `customers` (3 GB) and aggregating by country takes 2 hours.

1. **Spark UI:** stage 4 (the join) takes 95 minutes. Its Max task duration is 70 minutes; the Median is 40 seconds. → **Skew.**
2. **Find the key:** `orders.groupBy('customer_id').count().orderBy(F.desc('count')).show(5)` shows `customer_id = NULL` with 30% of rows.
3. **Fix 1:** the business confirms that null-customer orders are guest checkouts and only the country is needed. Split them out: join only non-null rows, then `union` the guest rows after the join. The join stage drops to 12 minutes.
4. **Next bottleneck:** the join is sort-merge. `customers` is 3 GB, too large to broadcast safely. Select only the 3 columns needed: it shrinks to 180 MB. Broadcast it. The join stage drops to 4 minutes.
5. **Result:** 2 hours to about 15 minutes, with no extra hardware.

**Lesson:** the biggest wins usually come from **reading and moving less data**, not from config settings.

## Takeaway notes: Chapter 16

- Measure, diagnose, fix one thing, measure again.
- Skew means Max task time far above the Median. Spill means not enough memory per partition.
- Aim for shuffle partitions of about 100 to 200 MB. Let AQE coalesce them.
- Broadcast small tables (10 MB default threshold, a few hundred MB practical limit).
- Fix skew in this order: filter junk keys, broadcast, AQE, split the hot key, salt.
- Keep files between about 128 MB and 1 GB, and cluster by filter columns.
- Photon accelerates SQL and DataFrames, not Python UDFs.
- The biggest wins come from reading and moving less data.

## Self-test: Chapter 16

1. In stage summary metrics, Median task time is 5 s and Max is 25 min. What is the problem? *(Skew.)*
2. A join shuffles 1 TB. Roughly how many shuffle partitions should you aim for? *(About 5,000 to 10,000, so each is 100 to 200 MB.)*
3. Which three things does AQE do? *(Coalesce partitions, switch to broadcast joins, split skewed partitions.)*
4. Why does salting require copying the small side? *(Each salted key on the big side needs a matching row on the small side for every salt value.)*
5. Name two causes of driver out-of-memory errors. *(`collect()` or `toPandas()` on large data, broadcasting too much.)*
6. Why can a query on `WHERE year(order_date) = 2025` skip fewer files than one on a date range? *(The function on the column can stop min and max statistics from being used.)*

---

← Previous: [Chapter 13: Machine learning and generative AI on Databricks (overview)](../level-2-associate/ch13-ml-and-genai-overview.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 17: Delta Lake internals](ch17-delta-internals.md) →
