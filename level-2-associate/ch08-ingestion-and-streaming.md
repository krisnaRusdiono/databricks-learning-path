# Chapter 8: Data ingestion and Structured Streaming

> **Level:** Level 2: Associate  
> **Time:** 6 h  
> **Before this:** ch06
>
> **You will be able to:**
> - Compare Auto Loader, COPY INTO and batch reads
> - Run streams with checkpoints and triggers
> - Handle schema evolution and rescued data

## 8.1 All the ways to get data in

| Method | What it is | Best for |
| --- | --- | --- |
| File upload in the UI | Drag a small file into a table | Quick tests, small CSV files |
| `spark.read` or `read_files()` | One-time batch read of files | Ad hoc loads, exploration |
| `COPY INTO` | SQL command that loads only new files, idempotent | Simple, smaller scheduled loads (up to thousands of files) |
| Auto Loader | Incremental file ingestion built on Structured Streaming | Large or growing file landing zones (millions of files) |
| Lakeflow Connect | Databricks' ingestion connectors, in two families (see below) | Ingest from files, streams and business systems with little code |
| Partner tools (Partner Connect) | Fivetran, dbt, and others integrated with Databricks | Teams already using those tools |
| JDBC or ODBC read | Query an external database from Spark | Pulling a table from an existing database |
| Streaming sources (Kafka, Kinesis, Event Hubs) | Continuous event streams | Real-time data |
| Lakehouse Federation and Delta Sharing | Query data in place, without copying | Data owned by others |

**Lakeflow Connect has two families (exam wording):**

| Family | Sources | How you use it |
| --- | --- | --- |
| **Standard connectors** | Cloud object storage, local file upload, SFTP, message buses like Kafka | Auto Loader, `read_files`, `COPY INTO` and streaming reads, in notebooks, jobs or pipelines: you write a little code and own the pipeline |
| **Managed connectors** | SaaS apps (Salesforce, Workday, ServiceNow…) and databases (SQL Server, PostgreSQL, MySQL…) | Configured in the UI or API; Databricks runs and maintains the ingestion pipeline, including incremental change capture, into Unity Catalog tables |

**Choosing a method** (an exam objective): huge or growing file folders → Auto Loader; simple, small, SQL-only loads → `COPY INTO`; a supported SaaS app or database → a managed connector; an unsupported source → JDBC or a REST client in a notebook, scheduled by a job; a tool your team already runs → a partner connector.

## 8.2 Batch vs streaming vs incremental

| Style | What happens | Example |
| --- | --- | --- |
| Batch | Process a fixed set of data, then stop. Reprocesses everything unless you filter | Daily full reload |
| Incremental batch | Process only **new** data each run, then stop | Auto Loader with `availableNow` once per hour |
| Continuous streaming | Process new data as soon as it arrives, never stop | Fraud detection |

**Mentor note:** most real pipelines use *incremental batch*. You get streaming's "only new data" benefit without paying for a cluster that runs 24 hours.

## 8.3 COPY INTO

`COPY INTO` loads files from a folder into a Delta table and **remembers which files it already loaded**. Running it again loads only new files, so it is idempotent.

```
COPY INTO workspace.default.bronze_orders
FROM '/Volumes/workspace/default/demo/landing'
FILEFORMAT = JSON
FORMAT_OPTIONS ('inferSchema' = 'true')
COPY_OPTIONS ('mergeSchema' = 'true');
```

| Clause | Purpose |
| --- | --- |
| `FILEFORMAT` | CSV, JSON, PARQUET, AVRO, TEXT, BINARYFILE, ORC |
| `FORMAT_OPTIONS` | Reader options such as `header` or `delimiter` |
| `COPY_OPTIONS` | Behavior such as `mergeSchema`, or `force = true` to reload files already loaded |
| `PATTERN` or `FILES` | Choose specific files by glob pattern or list |

## 8.4 Auto Loader

Auto Loader uses the format name `cloudFiles`. It detects new files in a folder and processes them exactly once.

```
bronze = (spark.readStream
    .format('cloudFiles')
    .option('cloudFiles.format', 'json')
    .option('cloudFiles.schemaLocation', '/Volumes/workspace/default/demo/_schema')
    .option('cloudFiles.schemaEvolutionMode', 'addNewColumns')
    .load('/Volumes/workspace/default/demo/landing'))

(bronze.writeStream
    .option('checkpointLocation', '/Volumes/workspace/default/demo/_checkpoint')
    .trigger(availableNow=True)
    .toTable('workspace.default.bronze_orders'))
```

**Two file discovery modes:**

| Mode | How it finds new files | Notes |
| --- | --- | --- |
| Directory listing (default) | Lists the folder (incrementally) | Simple, no cloud setup |
| File notification | Subscribes to cloud events (queue services) | Scales better for huge folders, needs cloud permissions |

**Four schema evolution modes** (`cloudFiles.schemaEvolutionMode`) decide what happens when new columns appear:

| Mode | Behavior |
| --- | --- |
| `addNewColumns` (default when no schema is given) | The stream stops, updates the stored schema with the new columns, and works after restart |
| `rescue` | Never changes the schema. New or mismatched data goes into the `_rescued_data` column |
| `failOnNewColumns` | The stream fails until you update the schema yourself |
| `none` | Ignores new columns, no rescue |

**Key details:**

- `cloudFiles.schemaLocation` stores the inferred schema and its history. It is required when inferring.
- By default, JSON and CSV columns are inferred as **strings**. Set `cloudFiles.inferColumnTypes` to `true` for real types, or give `cloudFiles.schemaHints`.
- `_rescued_data` is a column holding data that did not fit the schema, so nothing is silently lost.

**Auto Loader vs COPY INTO:**

|  | Auto Loader | COPY INTO |
| --- | --- | --- |
| Scale | Millions of files | Thousands of files |
| Style | Streaming API (Python or SQL) | SQL command |
| Schema evolution | Rich, built in | Basic (`mergeSchema`) |
| Tracks processed files in | The checkpoint | The target table's metadata |
| Choose when | Large, growing, or complex folders | Simple, small scheduled loads |

## 8.5 Structured Streaming concepts

Structured Streaming treats a stream as a **table that never stops growing**. You write a normal query, and Spark runs it again on each new batch of rows.

```
   SOURCE (files, Kafka, Delta)  -->  QUERY (your transformations)  -->  SINK (Delta table, Kafka)
                                          ^
                                     CHECKPOINT remembers what was already processed
```

**Output modes** control what is written each time:

| Mode | Writes | Works with |
| --- | --- | --- |
| `append` (default) | Only new rows | Queries where finished rows never change |
| `complete` | The entire result table every time | Aggregations only |
| `update` | Only rows that changed since last time | Aggregations |

**Triggers** control *when* batches run:

| Trigger | Meaning |
| --- | --- |
| Default (no trigger) | Start the next micro-batch as soon as the last one finishes |
| `processingTime='10 seconds'` | Run a micro-batch every 10 seconds |
| `availableNow=True` | Process everything available (in several batches if large), then **stop** |
| `once=True` | One batch then stop (older, superseded by `availableNow`) |

**Free Edition and serverless note:** streaming on serverless compute supports only the `availableNow` trigger, so practise incremental batch there and study the other triggers by reading.

**Checkpoint rules (exam favorites):**

- A checkpoint stores progress (offsets) and state. Each streaming query needs **its own** checkpoint location.
- Never delete or share it. Deleting it makes the stream reprocess everything.
- Delta sinks plus checkpoints give **exactly-once** processing.

## 8.6 Windows and watermarks

Aggregating over time needs a window. Late data needs a **watermark**, which says how long to wait for stragglers before closing a window and freeing memory.

| Window type | Shape | Example |
| --- | --- | --- |
| Tumbling | Fixed size, no overlap | Counts per 5-minute block |
| Sliding | Fixed size, overlapping, moves by a smaller step | 10-minute window every 5 minutes |
| Session | Ends after a gap of inactivity | A user's browsing session |

```
from pyspark.sql import functions as F

counts = (spark.readStream.table('bronze_events')
    .withWatermark('event_time', '10 minutes')                 # tolerate 10 minutes of lateness
    .groupBy(F.window('event_time', '5 minutes'), 'device')    # tumbling 5-minute windows
    .count())
```

## 8.7 Upserts from a stream: foreachBatch

Streams cannot run MERGE directly, so use `foreachBatch` to run any batch logic on every micro-batch.

```
def upsert(batch_df, batch_id):
    batch_df.createOrReplaceTempView('updates')
    batch_df.sparkSession.sql('''
        MERGE INTO workspace.default.silver_orders t
        USING updates s ON t.order_id = s.order_id
        WHEN MATCHED THEN UPDATE SET *
        WHEN NOT MATCHED THEN INSERT *''')

(spark.readStream.table('workspace.default.bronze_orders')
    .writeStream
    .foreachBatch(upsert)
    .option('checkpointLocation', '/Volumes/workspace/default/demo/_ckpt_silver')
    .trigger(availableNow=True)
    .start())
```

## 8.8 Using a Delta table as a stream source

`spark.readStream.table('bronze_orders')` reads new rows as they are appended. Streaming reads expect an **append-only** source. If the source gets updates or deletes, the stream fails unless you set `skipChangeCommits` to ignore them, or read the Change Data Feed.

## 8.9 Monitoring a stream

- `display(stream_df)` shows live results with a progress dashboard.
- `query.status` and `query.lastProgress` show health and throughput.
- `query.awaitTermination()` blocks until the stream stops. `query.stop()` stops it.

## 8.10 Level up: examples, comparisons, and traps

**Worked example: a production-shaped Auto Loader stream.**

```
from pyspark.sql import functions as F

landing = '/Volumes/workspace/default/demo/landing/orders'
chk     = '/Volumes/workspace/default/demo/_checkpoints/bronze_orders'

bronze = (spark.readStream.format('cloudFiles')
    .option('cloudFiles.format', 'json')
    .option('cloudFiles.schemaLocation', chk + '/schema')          # where the inferred schema is tracked
    .option('cloudFiles.inferColumnTypes', 'true')                 # infer numbers and dates, not only strings
    .option('cloudFiles.schemaHints', 'amount DECIMAL(10,2), order_ts TIMESTAMP')  # pin the columns you care about
    .option('cloudFiles.schemaEvolutionMode', 'addNewColumns')     # new columns: stop once, then continue with them
    .load(landing)
    .withColumn('_source_file', F.col('_metadata.file_path'))      # which file each row came from
    .withColumn('_ingested_at', F.current_timestamp()))

(bronze.writeStream
    .option('checkpointLocation', chk)
    .trigger(availableNow=True)                                    # process what is there, then stop
    .toTable('workspace.default.bronze_orders'))
```

What each piece buys you:

- **`schemaHints`**: the columns that matter get the right type even when inference would guess wrong.
- **`_rescued_data`**: values that do not fit the schema (wrong type, unexpected column) land in this column instead of being lost. Query `WHERE _rescued_data IS NOT NULL` to find them.
- **`_metadata.file_path`**: lineage back to the exact source file, which helps a lot when debugging.
- **`availableNow`**: streaming semantics (exactly-once, checkpoints) with batch-style cost.

**Comparison: three ways to read files.**

| | `spark.read` (batch) | `read_files()` (SQL) | Auto Loader (`cloudFiles`) |
| --- | --- | --- | --- |
| Remembers processed files | No | No (unless used inside a streaming table) | Yes, via the checkpoint |
| Language | Python and Scala | SQL | Python, or SQL inside a streaming table |
| Schema evolution | Manual | Inference per query | Built in, tracked over time |
| Best for | One-off exploration | Quick SQL exploration, streaming tables in pipelines | Continuous or repeated ingestion |

**Comparison: choosing a trigger.**

| Need | Trigger | Cost profile |
| --- | --- | --- |
| Dashboard refreshed every few hours | `availableNow=True` from a scheduled job | Compute only while running |
| Data within about a minute | `processingTime='1 minute'` | Compute always on |
| Lowest possible latency | Default micro-batches (or real-time mode where available) | Compute always on |
| Legacy code | `once=True` | Replaced by `availableNow` |

**Common traps:**

- Two streams sharing one checkpoint will corrupt each other. **One checkpoint per stream, always.**
- Deleting a checkpoint makes the stream start from scratch and re-read all files, which can create duplicates.
- A watermark only drops late data in **stateful** operations (windows, dedup, joins). A plain filter-and-write stream ignores it.
- `outputMode('complete')` rewrites the whole result each batch. Do not use it on large aggregations.
- In `foreachBatch`, the function can run again for the same batch after a failure. Make it idempotent (MERGE, or `txnAppId`/`txnVersion` options; see Chapter 18).

**Drill questions:**

1. *A column arrives as `"12,50"` instead of a number. Where does Auto Loader put it?* In `_rescued_data`.
2. *You want streaming guarantees but only pay for compute twice a day. Which trigger?* `availableNow=True` from a scheduled job.
3. *A colleague reused your checkpoint path for a second stream. What happens?* Both streams' progress tracking breaks; they may skip or duplicate data.
4. *How do you record which file each row came from?* Add a column from `_metadata.file_path`.

## Takeaway notes: Chapter 8

- Auto Loader (`cloudFiles`) for big growing folders. `COPY INTO` for simple idempotent loads.
- Auto Loader schema modes: `addNewColumns`, `rescue`, `failOnNewColumns`, `none`. Bad data lands in `_rescued_data`.
- JSON and CSV are inferred as strings unless you ask for types.
- Output modes: append, complete (aggregations only), update.
- `availableNow=True` processes all new data then stops, the best fit for scheduled incremental jobs.
- One checkpoint per query. Never delete it.
- Windows come in three kinds: tumbling, sliding, session. Watermarks bound lateness.
- Use `foreachBatch` to MERGE from a stream.

## Self-test: Chapter 8

1. *A folder receives millions of new files. Which tool?* Auto Loader.
2. *Which trigger processes everything and then stops?* `availableNow=True`.
3. *You deleted the checkpoint. What happens?* The stream reprocesses data from the start.
4. *Where does non-conforming data go in rescue mode?* The `_rescued_data` column.
5. *Which output mode works only with aggregations?* `complete`.

---

← Previous: [Chapter 7: SQL and data transformation toolkit](ch07-sql-transformations.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 9: Medallion architecture and declarative pipelines](ch09-medallion-and-pipelines.md) →
