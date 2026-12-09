# Chapter 18: Advanced Structured Streaming

> **Level:** Level 3: Practitioner  
> **Time:** 8 h  
> **Before this:** ch17
>
> **You will be able to:**
> - Use watermarks, stateful operations and stream-stream joins
> - Write idempotent foreachBatch sinks
> - Operate Kafka streams and state stores

## 18.1 State and the state store

Stateless operations (`select`, `filter`, `withColumn`) forget each row after processing it. **Stateful** operations remember things between micro-batches:

| Operation | What is kept in state |
| --- | --- |
| Windowed aggregation | One running aggregate per window and key |
| `dropDuplicates` | Every key seen so far |
| Stream-stream join | Buffered rows from both sides waiting for a match |
| `applyInPandasWithState` / `transformWithState` | Whatever your custom logic stores |

State lives in a **state store** saved with the checkpoint. The **RocksDB** state store keeps state on local disk instead of the JVM heap, which handles much larger state with less garbage collection. Enable it for large stateful streams.

**The key rule:** without a watermark, state grows forever until the stream crashes. Every stateful stream needs a watermark that tells Spark when old state can be dropped.

## 18.2 Deduplication

```
# Remember keys only for about 2 hours of event time
deduped = (events
    .withWatermark('event_time', '2 hours')
    .dropDuplicatesWithinWatermark(['event_id']))
```

| Method | State kept | Exactly removes duplicates? |
| --- | --- | --- |
| `dropDuplicates(['event_id'])` without watermark | Forever (state grows) | Yes, but unsafe at scale |
| `dropDuplicates(['event_id', 'event_time'])` with watermark | Until the watermark passes | Only if duplicates have the same event time |
| `dropDuplicatesWithinWatermark(['event_id'])` | Until the watermark passes | Yes, for duplicates arriving within the watermark delay |
| MERGE in `foreachBatch` against the target | In the target table | Yes, against all history (more expensive) |

## 18.3 Joins with streams

| Join | State | Requirements |
| --- | --- | --- |
| Stream-static (a stream joined to a Delta table) | None | The static side is re-read each micro-batch, so it picks up updates |
| Stream-stream inner | Both sides buffered | Watermarks on both sides plus a time-range condition to clean state |
| Stream-stream outer | Both sides buffered | Watermarks and time range are **required**; outer rows are emitted only after the watermark passes |

**Worked example: matching ad impressions with clicks.**

```
from pyspark.sql import functions as F

imp = (spark.readStream.table('ads.bronze.impressions')
       .withWatermark('imp_time', '2 hours'))
clk = (spark.readStream.table('ads.bronze.clicks')
       .withWatermark('click_time', '3 hours'))

matched = imp.join(
    clk,
    F.expr("""
        imp.ad_id = clk.ad_id AND
        click_time >= imp_time AND
        click_time <= imp_time + INTERVAL 1 HOUR
    """),
    'leftOuter')     # impressions without a click appear after the watermark passes
```

Note: give the DataFrames aliases (`imp.alias('imp')`, `clk.alias('clk')`) for the expression to resolve.

## 18.4 Kafka as a source and sink

```
raw = (spark.readStream.format('kafka')
    .option('kafka.bootstrap.servers', 'broker1:9092')
    .option('subscribe', 'pos-transactions')
    .option('startingOffsets', 'earliest')        # only used on the very first run
    .option('maxOffsetsPerTrigger', 100000)       # cap batch size
    .load())

parsed = (raw.select(F.from_json(F.col('value').cast('string'), schema).alias('d'),
                     'topic', 'partition', 'offset', 'timestamp')
             .select('d.*', 'partition', 'offset', 'timestamp'))
```

- Kafka delivers `key` and `value` as **binary**. Cast and parse them.
- After the first run, the stream resumes from offsets in the **checkpoint**, not from `startingOffsets`.
- Keep `partition` and `offset` columns in Bronze. They make replays and debugging possible.

## 18.5 Controlling batch size and starting points

| Source | Option | Effect |
| --- | --- | --- |
| Files, Auto Loader | `maxFilesPerTrigger` (Auto Loader: `cloudFiles.maxFilesPerTrigger`) | Max files per micro-batch |
| Files, Auto Loader, Delta | `maxBytesPerTrigger` (soft limit) | Max data per micro-batch |
| Kafka | `maxOffsetsPerTrigger` | Max records per micro-batch |
| Delta | `startingVersion` or `startingTimestamp` | Where to begin on the first run |
| Delta | `skipChangeCommits` | Ignore commits that update or delete rows in the source |

Rate limits matter most during **backfills**: without them, the first batch may try to read months of data at once.

## 18.6 Exactly-once writes from foreachBatch

`foreachBatch` gives you a normal DataFrame per micro-batch. If the stream fails after your function wrote data but before the checkpoint recorded the batch, the same batch runs again. Two ways to stay correct:

**Option 1: idempotent logic** (MERGE on a key). Writing the same rows twice changes nothing.

**Option 2: idempotent Delta writes** with `txnAppId` and `txnVersion`. Delta remembers the last version per app id (the `txn` action) and skips repeats.

```
APP_ID = 'orders_fanout_v1'   # stable per stream, never reused by another stream

def write_both(batch_df, batch_id):
    batch_df.persist()
    (batch_df.filter("channel = 'online'").write.format('delta')
        .option('txnAppId', APP_ID).option('txnVersion', batch_id)
        .mode('append').saveAsTable('sales.silver.online_orders'))
    (batch_df.filter("channel = 'store'").write.format('delta')
        .option('txnAppId', APP_ID).option('txnVersion', batch_id)
        .mode('append').saveAsTable('sales.silver.store_orders'))
    batch_df.unpersist()

(orders.writeStream.foreachBatch(write_both)
       .option('checkpointLocation', '/Volumes/main/ops/chk/orders_fanout_v1')
       .start())
```

This is also the pattern for **fan-out**: one stream writing to several tables.

## 18.7 What you may change in a running stream

You restart a stream with the same checkpoint after a code change. Some changes are safe, others are not.

| Change | Allowed with the same checkpoint? |
| --- | --- |
| Add or change a `filter` or `select` (stateless) | Generally yes |
| Change the output sink path or table | Use a new checkpoint |
| Change the trigger interval | Yes |
| Change rate limits (`maxFilesPerTrigger`) | Yes |
| Add, remove, or change a stateful operation (aggregation keys, windows, dedup keys, join) | **No.** State schema changes; start a new checkpoint |
| Change the number of shuffle partitions | **No** for stateful queries (it is fixed in the checkpoint) |
| Change the source (different table, topic) | **No**, use a new checkpoint |

When in doubt: new checkpoint, plus a plan to avoid reprocessing (for example `startingVersion` or a MERGE that ignores duplicates).

## 18.8 Monitoring streams

```
q = df.writeStream...start()
q.lastProgress          # dict: numInputRows, inputRowsPerSecond, processedRowsPerSecond, durationMs, stateOperators
q.recentProgress        # list of recent progress reports
q.status                # is it waiting for data or processing?
```

**Health check:** if `inputRowsPerSecond` stays above `processedRowsPerSecond`, the stream is falling behind. Fix with more compute, bigger batches, or less work per row. For production, attach a **StreamingQueryListener** to send progress to your monitoring system, and alert on growing backlog (for example Kafka consumer lag, or the Auto Loader backlog metrics).

## 18.9 Level up: comparisons

**Latency options:**

| Option | Typical latency | Cost | Use |
| --- | --- | --- | --- |
| Scheduled `availableNow` | Minutes to hours | Lowest | Most "near real time" business needs |
| Micro-batch, continuous running | Seconds | Compute always on | Operational dashboards, alerts |
| Real-time mode (where available) | Milliseconds to sub-second | Highest | Fraud, personalization |

**Watermark delay trade-off:**

| Delay | Late data accepted | State size | Results emitted |
| --- | --- | --- | --- |
| Short (5 minutes) | Little | Small | Fast |
| Long (24 hours) | A lot | Large | Slow (for append mode) |

Pick the delay from real data: measure how late events actually arrive (for example the 99th percentile of `ingest_time - event_time`).

## Takeaway notes: Chapter 18

- Stateful operations need watermarks, or state grows until the stream fails.
- Use the RocksDB state store for large state.
- `dropDuplicatesWithinWatermark` deduplicates by key with bounded state.
- Stream-stream joins need watermarks and a time-range condition; outer joins emit unmatched rows only after the watermark passes.
- Kafka values are binary; offsets live in the checkpoint after the first run.
- Rate-limit backfills with `maxFilesPerTrigger`, `maxBytesPerTrigger`, or `maxOffsetsPerTrigger`.
- Make `foreachBatch` idempotent with MERGE or `txnAppId` and `txnVersion`.
- Changing stateful logic, shuffle partitions, or the source requires a new checkpoint.
- A stream whose input rate exceeds its processing rate is falling behind.

## Self-test: Chapter 18

1. What happens to a `groupBy(window(...))` stream without a watermark over months? *(State grows without limit and eventually fails.)*
2. Which two Delta writer options make a `foreachBatch` write idempotent? *(`txnAppId` and `txnVersion`.)*
3. You changed the grouping key of a streaming aggregation. Same checkpoint? *(No, start a new one.)*
4. In a stream-static join, does the stream see updates to the static Delta table? *(Yes, it is re-read each micro-batch.)*
5. Why does `startingOffsets` seem to be ignored after the first run? *(The checkpoint's stored offsets take over.)*
6. How do you choose a watermark delay? *(Measure real lateness, for example the 99th percentile, and balance against state size and latency.)*

---

← Previous: [Chapter 17: Delta Lake internals](ch17-delta-internals.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 19: Data modeling and pipeline design patterns](ch19-data-modeling-patterns.md) →
