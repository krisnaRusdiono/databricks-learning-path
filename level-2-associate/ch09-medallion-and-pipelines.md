# Chapter 9: Medallion architecture and declarative pipelines

> **Level:** Level 2: Associate  
> **Time:** 6 h  
> **Before this:** ch08
>
> **You will be able to:**
> - Design Bronze, Silver and Gold layers
> - Build a declarative pipeline with expectations
> - Apply CDC with AUTO CDC (SCD1 / SCD2)

## 9.1 The medallion layers in detail

|  | Bronze | Silver | Gold |
| --- | --- | --- | --- |
| Purpose | Raw history, exactly as received | Clean, validated, conformed data | Business-ready, aggregated |
| Typical operations | Ingest, add metadata (load time, file name) | Deduplicate, fix types, filter bad rows, join | Aggregate, build metrics and features |
| Schema | Loose, often strings or raw JSON | Enforced, typed | Designed for reporting |
| Typical users | Data engineers | Engineers, analysts, data scientists | Analysts, dashboards, ML |
| Why keep it | You can always rebuild Silver and Gold from Bronze | Single trusted source | Fast, simple queries |

```
  files/streams --> BRONZE (raw) --> SILVER (clean) --> GOLD (aggregated) --> dashboards, ML
                       ^ never lose raw data: reprocess from here when logic changes
```

## 9.2 Imperative vs declarative

- **Imperative** (plain notebooks): you write *how*: read, transform, write, in the right order, with your own checkpointing and retries.
- **Declarative** (pipelines): you write *what* each table should contain. The system works out dependencies, order, incremental processing, retries, and monitoring.

**Analogy:** imperative is giving a driver turn-by-turn directions. Declarative is giving the destination and letting the GPS plan the route.

## 9.3 Dataset types

The product is called **Lakeflow Spark Declarative Pipelines** (earlier names: Delta Live Tables, DLT). It builds three kinds of datasets.

| Dataset | How it processes data | Use for |
| --- | --- | --- |
| Streaming table | Reads a growing source and handles each new row **once** (append-oriented) | Ingestion (Bronze), append-only transformations |
| Materialized view | Computes the full result of a query and keeps it refreshed. May update incrementally | Aggregations and joins (Gold) |
| Temporary view | Exists only inside the pipeline and is not published to the catalog | Intermediate steps |

**Syntax, new and old side by side** (older exam material uses the right column):

| Idea | Newer | Older |
| --- | --- | --- |
| Streaming table in SQL | `CREATE OR REFRESH STREAMING TABLE t AS SELECT ...` | `CREATE STREAMING LIVE TABLE t AS SELECT ...` |
| Materialized view in SQL | `CREATE OR REFRESH MATERIALIZED VIEW m AS ...` | `CREATE LIVE TABLE m AS ...` |
| Read another dataset | Use the dataset name directly, `STREAM(name)` for streaming | `LIVE.name`, `STREAM(LIVE.name)` |
| Python import | `from pyspark import pipelines as dp` | `import dlt` |
| Python decorators | `@dp.table`, `@dp.materialized_view`, `@dp.temporary_view` | `@dlt.table`, `@dlt.view` |

```
import dlt
from pyspark.sql import functions as F

@dlt.table(comment='Raw orders from files')
def bronze_orders():
    return (spark.readStream.format('cloudFiles')
            .option('cloudFiles.format', 'json')
            .load('/Volumes/workspace/default/demo/landing'))

@dlt.table(comment='Cleaned orders')
@dlt.expect_or_drop('valid_id', 'order_id IS NOT NULL')
def silver_orders():
    return dlt.read_stream('bronze_orders').withColumn('amount', F.col('amount').cast('double'))

@dlt.table(comment='Revenue per day')
def gold_daily_revenue():
    return dlt.read('silver_orders').groupBy('order_date').agg(F.sum('amount').alias('revenue'))
```

## 9.4 Expectations (built-in data quality)

An expectation is a rule applied to each row. You choose what happens when a row breaks it.

| Action | SQL | Python | Effect |
| --- | --- | --- | --- |
| Warn (default) | `EXPECT (cond)` | `@dlt.expect` | Keep the row, record the violation in metrics |
| Drop | `EXPECT (cond) ON VIOLATION DROP ROW` | `@dlt.expect_or_drop` | Remove the bad row, record the count |
| Fail | `EXPECT (cond) ON VIOLATION FAIL UPDATE` | `@dlt.expect_or_fail` | Stop the whole update |

Several rules at once use the plural forms: `expect_all`, `expect_all_or_drop`, `expect_all_or_fail`.

```
CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT has_id    EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT positive  EXPECT (amount > 0),
  CONSTRAINT valid_day EXPECT (order_date >= '2020-01-01') ON VIOLATION FAIL UPDATE
)
AS SELECT * FROM STREAM(bronze_orders);
```

## 9.5 Pipeline run modes

| Setting | Option | Meaning |
| --- | --- | --- |
| Update type | **Triggered** | Runs once, processes available data, stops. Cheaper |
|  | **Continuous** | Runs until stopped, lowest latency, compute stays on |
| Environment | **Development** | Reuses the cluster, no automatic retries, fast for testing |
|  | **Production** | Fresh cluster per update, automatic retries and recovery |

Other settings: target catalog and schema, source notebooks or files, compute type (serverless or classic), key-value configuration, and release channel.

## 9.6 Change data capture and slowly changing dimensions

Business systems send *changes* (insert, update, delete). A pipeline can apply them to a Silver table automatically. The command is **AUTO CDC** (earlier name: `APPLY CHANGES INTO`).

**Two ways to store changes (SCD types):**

|  | SCD Type 1 | SCD Type 2 |
| --- | --- | --- |
| Behavior | Overwrite the old value | Keep every version as a new row |
| History | Lost | Preserved, with `__START_AT` and `__END_AT` columns |
| Use when | Only the latest value matters (fixing a typo) | You must report history (customer moved cities) |

```
CREATE OR REFRESH STREAMING TABLE customers_silver;

APPLY CHANGES INTO customers_silver
FROM STREAM(customers_bronze)
KEYS (customer_id)                              -- identifies a row
APPLY AS DELETE WHEN operation = 'DELETE'       -- treat these as deletes
SEQUENCE BY updated_at                          -- ordering, handles late or out-of-order data
COLUMNS * EXCEPT (operation, updated_at)
STORED AS SCD TYPE 2;                           -- or TYPE 1
```

**Why `SEQUENCE BY`?** Events can arrive out of order. The sequence column tells the engine which change is newest, so an old update never overwrites a newer one.

## 9.7 Monitoring a pipeline

- The pipeline UI shows a **dependency graph** (lineage) and the status of every dataset.
- Data quality metrics show how many rows passed, were dropped, or failed each expectation.
- Every pipeline writes an **event log** that you can query as a table (the `event_log()` function) for audits and alerts.

## 9.8 Pipelines vs plain notebooks

|  | Plain notebooks and jobs | Declarative pipelines |
| --- | --- | --- |
| Dependencies | You order tasks yourself | Detected automatically |
| Incremental logic | You build checkpoints | Built in |
| Data quality rules | You write checks | Expectations |
| Lineage and monitoring | Add-ons | Built in |
| Flexibility | Maximum | Structured, fewer knobs |

## 9.9 Level up: the newer Python API, comparisons, and traps

**Worked example: the same pipeline in the newer `dp` API.** Section 9.3 shows the older `import dlt` style. This is the same Bronze to Gold flow in the newer style, plus CDC. Expect to see both in real projects for a while.

```
from pyspark import pipelines as dp
from pyspark.sql import functions as F

@dp.table(comment='Raw orders from files')                 # streaming table (returns a streaming DataFrame)
def bronze_orders():
    return (spark.readStream.format('cloudFiles')
            .option('cloudFiles.format', 'json')
            .load('/Volumes/workspace/default/demo/landing'))

@dp.table(comment='Cleaned orders')
@dp.expect_or_drop('valid_id', 'order_id IS NOT NULL')
@dp.expect('positive_amount', 'amount > 0')                 # warn only
def silver_orders():
    return (spark.readStream.table('bronze_orders')         # plain table names, no LIVE. prefix
            .withColumn('amount', F.col('amount').cast('double')))

@dp.materialized_view(comment='Revenue per day')
def gold_daily_revenue():
    return (spark.read.table('silver_orders')
            .groupBy('order_date').agg(F.sum('amount').alias('revenue')))

# CDC: keep a customers table up to date from a change feed (SCD Type 2)
dp.create_streaming_table('customers_silver')
dp.create_auto_cdc_flow(
    target='customers_silver',
    source='customers_bronze',
    keys=['customer_id'],
    sequence_by=F.col('updated_at'),
    apply_as_deletes=F.expr("operation = 'DELETE'"),
    except_column_list=['operation', 'updated_at'],
    stored_as_scd_type=2,
)
```

The SQL equivalent of the CDC part uses `CREATE FLOW ... AS AUTO CDC INTO customers_silver FROM STREAM(customers_bronze) KEYS (...) SEQUENCE BY ...`. Older code uses `APPLY CHANGES INTO` and `dlt.apply_changes`.

**Comparison: AUTO CDC vs a hand-written MERGE.**

| | AUTO CDC (in a pipeline) | Hand-written `MERGE` (in a job) |
| --- | --- | --- |
| Out-of-order events | Handled by `SEQUENCE BY` | You write the "only newer wins" logic |
| SCD Type 2 | One setting | A tricky multi-step MERGE (see Chapter 19) |
| Deletes | `APPLY AS DELETE WHEN` | A `WHEN MATCHED ... THEN DELETE` clause |
| Flexibility | Less: follows the pipeline's rules | Full control |
| Where it runs | Only in declarative pipelines | Anywhere |

**Comparison: three ways to build transformation logic.**

| | Declarative pipelines | Jobs with notebooks or scripts | dbt on Databricks |
| --- | --- | --- | --- |
| Style | Declare datasets, the engine plans the order | You code every step | SQL models with `ref()` |
| Streaming | Native | Native (you manage checkpoints) | Limited (mostly batch) |
| Data quality | Expectations | You write checks | dbt tests |
| Best for | Ingestion and CDC-heavy medallion flows | Custom logic, mixed workloads | SQL-first analytics engineering teams |

**Common traps:**

- A streaming table reads its source **append-only**. If someone updates or deletes rows in the source, the stream fails. Use a materialized view, or read the source's change data feed, or set the option that skips change commits.
- **Full refresh** of a streaming table re-reads all source data. If the source files have already been deleted, that history is gone.
- Do not run `spark.sql('INSERT ...')` or other side effects inside a dataset function. The function may run more than once; it must only **return** a DataFrame.
- `expect_or_fail` stops the whole update. Use it for rules that mean "the data is unusable", not for minor quality issues.

**Drill questions:**

1. *Which decorator creates a materialized view in the newer API?* `@dp.materialized_view`.
2. *Change events arrive out of order. Which AUTO CDC clause keeps the newest change?* `SEQUENCE BY`.
3. *An upstream job started updating rows in the Bronze table that your streaming table reads. What happens?* The stream fails, because streaming tables expect append-only sources.
4. *Your team writes only SQL and already uses dbt elsewhere. Reasonable choice for Gold models?* dbt on Databricks (pipelines are also fine; the deciding factor is team skills).

## Takeaway notes: Chapter 9

- Bronze = raw, Silver = clean, Gold = business-ready. Keep Bronze so you can rebuild.
- Declarative = you describe the result, the engine handles order and incremental processing.
- Streaming table for incremental inputs, materialized view for aggregates, temporary view for private steps.
- Expectations: warn (default), drop, fail.
- Triggered runs once, continuous never stops. Development reuses clusters, Production retries.
- AUTO CDC / APPLY CHANGES with `KEYS` and `SEQUENCE BY`. Type 1 overwrites, Type 2 keeps history.
- Old syntax (`LIVE`, `import dlt`) and new syntax mean the same things.

## Self-test: Chapter 9

1. *Which dataset suits an aggregate that must be recomputed or incrementally refreshed?* Materialized view.
2. *You want bad rows removed but the pipeline to keep running.* `ON VIOLATION DROP ROW`.
3. *You need a full history of customer address changes.* SCD Type 2.
4. *Why is `SEQUENCE BY` required?* To order changes correctly when events arrive late or out of order.
5. *Which mode retries failures automatically?* Production mode.

---

← Previous: [Chapter 8: Data ingestion and Structured Streaming](ch08-ingestion-and-streaming.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 10: Jobs, orchestration, and deployment](ch10-jobs-and-deployment.md) →
