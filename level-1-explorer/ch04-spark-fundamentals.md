# Chapter 4: Apache Spark fundamentals

> **Level:** Level 1: Explorer  
> **Time:** 6 h  
> **Before this:** ch02
>
> **You will be able to:**
> - Explain driver, executors, jobs, stages and tasks
> - Tell transformations from actions
> - Write DataFrame and Spark SQL code side by side

Spark is the engine under Databricks. You do not need to be a Spark expert for the Associate exam, but you must understand how it thinks.

## 4.1 How a Spark job runs

When you trigger an action, Spark turns it into a **job**. The job is split into **stages** at points where data must be shuffled between machines. Each stage is split into **tasks**, one per data partition, and tasks run in parallel on workers.

```
  ACTION (count, write...)
     |
     v
   JOB  --->  STAGE 1 (read + filter)  --shuffle-->  STAGE 2 (group + aggregate)
                 |  |  |  |                              |  |  |
               tasks (one per partition)                tasks
```

**Analogy:** a pizza order (job) needs dough prep (stage 1) and then toppings and baking (stage 2). Within each stage, many cooks (tasks) work on different pizzas at once. The shuffle is when everyone hands their half-made pizzas to different cooks.

## 4.2 The three APIs

| API | Level | Optimized by Spark | Languages | Recommendation |
| --- | --- | --- | --- | --- |
| RDD | Low-level collection of objects | No | Python, Scala, Java, R | Avoid unless you truly need low-level control |
| DataFrame | Table with named columns | Yes, by the Catalyst optimizer | All | Use this by default |
| Dataset | Typed DataFrame | Yes | Scala and Java only | Only if you need compile-time types in Scala |

SQL and the DataFrame API compile to the same plan, so they run equally fast.

## 4.3 Transformations: narrow vs wide

A *transformation* defines a new DataFrame from an old one and does **not** run immediately.

| Kind | Meaning | Shuffle? | Examples |
| --- | --- | --- | --- |
| Narrow | Each output partition depends on one input partition | No, fast | `select`, `filter`, `withColumn`, `drop`, `union` |
| Wide | Output partitions need data from many input partitions | Yes, slower | `groupBy`, `join`, `distinct`, `orderBy`, `repartition` |

**Takeaway:** shuffles are the expensive part of Spark. Fewer wide transformations means faster jobs.

## 4.4 Actions

An *action* forces Spark to compute a result. There are three families:

- **Return data to the driver:** `collect()`, `take(n)`, `first()`, `head()`, `count()`.
- **Show data:** `show()`, `display()`.
- **Write data out:** `write.saveAsTable()`, `write.format('delta').save()`.

**Danger:** `collect()` pulls *all* rows into the driver's memory. On big data it crashes the driver. Prefer `take(10)` or `limit(10)`.

## 4.5 Lazy evaluation and the Catalyst optimizer

Because transformations are lazy, Spark sees your whole plan before running it and can rewrite it. The **Catalyst optimizer** does this in four phases:

1. **Analysis:** check that tables and columns exist.
2. **Logical optimization:** rewrite the plan (for example, push filters early).
3. **Physical planning:** choose strategies (which join algorithm).
4. **Code generation:** produce efficient JVM code.

See the plan with `df.explain()`.

```
result = (spark.table('samples.nyctaxi.trips')
    .filter('fare_amount > 20')
    .select('pickup_zip', 'fare_amount'))
result.explain()      # shows the plan, runs nothing
```

## 4.6 Partitions, repartition, coalesce, and AQE

A **partition** is a slice of the data processed by one task. Too few partitions = idle workers. Too many tiny partitions = overhead.

|  | `repartition(n)` | `coalesce(n)` |
| --- | --- | --- |
| Direction | Increase or decrease | Decrease only |
| Shuffle | Yes (full) | No (merges neighbors) |
| Result | Evenly sized partitions | Possibly uneven |
| Use when | You need balanced partitions or more of them | Reducing partitions before writing fewer files |

The setting `spark.sql.shuffle.partitions` controls how many partitions a shuffle creates (default 200).

**Adaptive Query Execution (AQE)** adjusts the plan *while the query runs*. It can coalesce small shuffle partitions, switch a join to a broadcast join, and split skewed partitions. It is on by default in modern Spark and Databricks.

## 4.7 Join strategies

| Strategy | How it works | When Spark picks it |
| --- | --- | --- |
| Broadcast hash join | Copies the small table to every worker, no shuffle of the big table | One side is small enough |
| Sort-merge join | Shuffles and sorts both sides, then merges | Both sides large (the default for big joins) |
| Shuffle hash join | Shuffles both sides and builds a hash table per partition | One side smaller, but too big to broadcast |
| Broadcast nested loop or cartesian | Compares every pair of rows | No join key or non-equality joins. Slow |

```
from pyspark.sql.functions import broadcast
fast = big_df.join(broadcast(small_df), 'country_id')   # hint: broadcast the small side
```

Spark broadcasts automatically when one side is smaller than `spark.sql.autoBroadcastJoinThreshold` (10 MB by default; `-1` turns automatic broadcasting off). Other basic tuning settings on the exam: `spark.sql.shuffle.partitions` (partitions after a shuffle), `spark.default.parallelism` (default partitions for RDD operations), and `spark.executor.memory` / `spark.driver.memory`. Change one setting at a time and **re-measure**.

## 4.8 Caching

|  | Spark cache (`df.cache()` or `persist()`) | Databricks disk cache |
| --- | --- | --- |
| Stores | DataFrame data in memory (and optionally disk) | Copies of remote data files on workers' local SSDs |
| Controlled by | You, explicitly | Automatic for supported compute |
| Cleared with | `df.unpersist()` | Automatic, if files change |
| Use when | You reuse a computed DataFrame many times | You read the same remote files repeatedly |

Caching is *not* free. Only cache a DataFrame you reuse several times.

## 4.9 File formats

| Format | Type | Pros | Cons |
| --- | --- | --- | --- |
| CSV | Text, row-based | Human readable, universal | No types, slow, large |
| JSON | Text, nested | Handles nested data | Large, slow, schema drift |
| Parquet | Binary, columnar | Compressed, fast for analytics, keeps schema | Not human readable, no ACID |
| ORC | Binary, columnar | Similar to Parquet | Less common on Databricks |
| Avro | Binary, row-based | Good for streaming and schema evolution | Slower for analytics |
| Delta | Parquet plus transaction log | ACID, time travel, updates | Needs a Delta-aware engine |
| Text and binaryFile | Raw lines or raw bytes | Unstructured data (logs, images, PDFs) | You parse them yourself |

## 4.10 Reading and writing options

**Read options for CSV:** `header` (first row is column names), `inferSchema` (guess types, requires an extra pass), `sep` (delimiter), and `schema` (explicit types, best practice).

**Corrupt-row handling (`mode`):**

- `PERMISSIVE` (default): keep bad rows with nulls.
- `DROPMALFORMED`: silently drop bad rows.
- `FAILFAST`: stop on the first bad row.

**Write modes:**

| Mode | Behavior |
| --- | --- |
| `append` | Add new rows to existing data |
| `overwrite` | Replace existing data |
| `errorifexists` (default) | Fail if the target exists |
| `ignore` | Do nothing if the target exists |

```
from pyspark.sql.types import StructType, StructField, StringType, IntegerType

schema = StructType([
    StructField('id', IntegerType(), False),
    StructField('name', StringType(), True)
])

df = (spark.read.format('csv')
        .option('header', True)
        .schema(schema)                 # explicit schema: faster and safer than inferSchema
        .load('/Volumes/workspace/default/demo/people.csv'))

df.write.mode('overwrite').saveAsTable('workspace.default.people')
```

## 4.11 Level up: examples, comparisons, and traps

**Worked example: reading a physical plan.** Run this and look at the output of `explain`:

```
trips = spark.table('samples.nyctaxi.trips')
zips  = spark.createDataFrame([(10001, 'Manhattan'), (11201, 'Brooklyn')], 'zip INT, borough STRING')

q = (trips.filter('fare_amount > 20')
          .join(zips, trips.pickup_zip == zips.zip)
          .groupBy('borough').count())
q.explain()
```

What to look for, reading from the bottom up:

| You see | Meaning |
| --- | --- |
| `Scan ... PushedFilters: [GreaterThan(fare_amount,20.0)]` | The filter was pushed into the file scan, so less data is read |
| `BroadcastHashJoin` with `BroadcastExchange` | The tiny `zips` table is broadcast. The big table is not shuffled |
| `HashAggregate` twice with an `Exchange hashpartitioning(borough)` between | Partial aggregation on each worker, then a shuffle, then the final aggregation |
| `AdaptiveSparkPlan isFinalPlan=false` | AQE may still change the plan at runtime |

**Exercise: count the stages.** `spark.table('t').filter(...).groupBy('a').count().orderBy('count')` has two wide operations (groupBy, orderBy), so expect about **three stages**. Check your guess in the Spark UI.

**Comparison: pandas vs PySpark vs pandas API on Spark.**

| | pandas | PySpark DataFrame | pandas API on Spark |
| --- | --- | --- | --- |
| Runs on | One machine, in memory | A cluster | A cluster |
| Data size | Fits in RAM | Very large | Very large |
| Evaluation | Eager (runs immediately) | Lazy | Mostly lazy |
| Syntax | pandas | Spark | pandas-like |
| Use when | Small data, final local analysis | Default for big data | Porting existing pandas code |

Convert carefully: `spark_df.toPandas()` pulls everything to the driver, which has the same danger as `collect()`.

**Comparison: cache storage levels.**

| Level | Where data is kept | Trade-off |
| --- | --- | --- |
| `MEMORY_ONLY` | RAM only, recomputed if evicted | Fastest, may recompute |
| `MEMORY_AND_DISK` (DataFrame default) | RAM, spills to disk | Safe default |
| `DISK_ONLY` | Local disk | Saves memory, slower |

**Free Edition and serverless notes:** serverless compute manages most Spark settings for you, does not support the RDD API or `df.cache()`, and shows a **query profile** instead of the full Spark UI. Practise `explain()` and reading plans there; study the Spark UI and caching by reading until you have classic compute.

**Common traps:**

- `df.cache()` is lazy too. Nothing is cached until an action runs.
- `count()` after `cache()` caches the full DataFrame. `take(1)` may cache only part of it.
- `orderBy` on a huge table is a full shuffle. Sort only when you must (for example the final output).
- `repartition(1)` to "make one file" forces all data through one task. It is slow on big data.

**Drill questions:**

1. *In a plan, what does `PushedFilters` tell you?* The filter is applied during the file scan, reducing data read.
2. *Which is eager: pandas or PySpark?* pandas.
3. *You call `df.cache()` and nothing seems to happen. Why?* Caching is lazy until an action.
4. *Which operator in a plan marks a shuffle?* `Exchange`.

## Takeaway notes: Chapter 4

- Job > stages > tasks. Stages split at shuffles. One task per partition.
- Use DataFrames and SQL, not RDDs. They are optimized by Catalyst.
- Narrow transformations are cheap. Wide ones shuffle.
- Transformations are lazy. Actions trigger work. Avoid `collect()` on big data.
- `coalesce` only decreases partitions without a shuffle. `repartition` reshuffles.
- Broadcast joins avoid shuffling the large table.
- Parquet is the columnar file format, Delta is Parquet plus a log.
- Define schemas explicitly for production reads.

## Self-test: Chapter 4

1. *Is `filter` narrow or wide?* Narrow.
2. *Which is cheaper for reducing 200 partitions to 10?* `coalesce(10)`, no shuffle.
3. *Which join is best when one table is tiny?* Broadcast hash join.
4. *What does the default write mode do if the table exists?* Fails (`errorifexists`).

---

← Previous: [Chapter 3: Notebooks and workspace tools](ch03-notebooks-and-workspace-tools.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 5: Data objects: tables, views, and volumes](ch05-tables-views-volumes.md) →
