# Chapter 6: Delta Lake deep dive

> **Level:** Level 2: Associate  
> **Time:** 6 h  
> **Before this:** Level 1
>
> **You will be able to:**
> - Use MERGE, time travel, RESTORE, OPTIMIZE and VACUUM
> - Explain the transaction log
> - Pick a layout: partitioning, Z-order or liquid clustering

Delta Lake is the most tested topic. Learn it thoroughly.

## 6.1 What is inside a Delta table

A Delta table is a folder in cloud storage with two parts: **data files** (Parquet) and a **transaction log** (`_delta_log`). Every change creates a new numbered JSON commit file. Every 10 commits, Delta writes a Parquet *checkpoint* that summarizes the log so readers start fast.

```
  my_table/
   +-- part-0001.snappy.parquet        <- data files
   +-- part-0002.snappy.parquet
   +-- _delta_log/
        +-- 00000000000000000000.json  <- commit 0: CREATE TABLE
        +-- 00000000000000000001.json  <- commit 1: INSERT
        +-- 00000000000000000002.json  <- commit 2: UPDATE
        +-- 00000000000000000010.checkpoint.parquet
```

The log is the single source of truth. A file that is not listed in the log does not exist as far as readers are concerned. That is how atomic commits and time travel work.

## 6.2 How ACID works (optimistic concurrency)

Writers do not lock the table. Each writer works on a snapshot, writes new files, then tries to add the next commit file. If two writers conflict (for example, both change the same rows), one fails and retries. Readers always see a consistent snapshot, even while writes happen.

## 6.3 Time travel

Every version stays queryable as long as its files exist.

```
DESCRIBE HISTORY sales.reporting.orders;                          -- list versions
SELECT * FROM sales.reporting.orders VERSION AS OF 3;             -- by version number
SELECT * FROM sales.reporting.orders TIMESTAMP AS OF '2026-11-20'; -- by date
RESTORE TABLE sales.reporting.orders TO VERSION AS OF 3;          -- roll back
```

Python equivalent: `spark.read.option('versionAsOf', 3).table('sales.reporting.orders')`.

**Two retention settings control how far back you can go:**

| Property | Default | Meaning |
| --- | --- | --- |
| `delta.logRetentionDuration` | 30 days | How long history (log entries) is kept |
| `delta.deletedFileRetentionDuration` | 7 days | How long removed data files survive before `VACUUM` may delete them |

**Mentor note:** you need *both* the log entry and the data files to time travel. After `VACUUM` deletes old files, older versions can no longer be read even if the log still lists them.

## 6.4 Schema enforcement and schema evolution

- **Enforcement (default):** Delta **rejects** writes whose columns or types do not match the table. This protects data quality.
- **Evolution:** you *choose* to let the schema change.

| Goal | How |
| --- | --- |
| Add new columns from incoming data during an append | `.option('mergeSchema', 'true')` on the write |
| Replace the schema entirely during an overwrite | `.option('overwriteSchema', 'true')` with `mode('overwrite')` |
| Add a column by hand | `ALTER TABLE t ADD COLUMNS (col STRING)` |
| Let MERGE add columns | `MERGE WITH SCHEMA EVOLUTION INTO ...` |
| Rename or drop a column | Enable column mapping first, then `ALTER TABLE ... RENAME COLUMN` or `DROP COLUMN` |

```
(new_df.write.format('delta')
    .mode('append')
    .option('mergeSchema', 'true')      # allow new columns
    .saveAsTable('sales.reporting.orders'))
```

## 6.5 Constraints and special columns

| Feature | What it does | Example |
| --- | --- | --- |
| `NOT NULL` | Rejects nulls in that column | `id INT NOT NULL` |
| `CHECK` constraint | Rejects rows that fail a condition | `ALTER TABLE t ADD CONSTRAINT positive CHECK (amount > 0)` |
| Generated column | Value computed automatically from other columns | `order_year INT GENERATED ALWAYS AS (YEAR(order_date))` |
| Identity column | Auto-incrementing surrogate key | `id BIGINT GENERATED ALWAYS AS IDENTITY` |
| Primary and foreign key | Documentation and optimizer hints only, **not enforced** | `PRIMARY KEY (id)` |

If a write violates `NOT NULL` or `CHECK`, the **whole write fails** and nothing is committed.

## 6.6 DML: UPDATE, DELETE, MERGE

```
UPDATE orders SET status = 'shipped' WHERE order_id = 42;
DELETE FROM orders WHERE status = 'cancelled';
```

**MERGE (upsert) in all its variations:**

```
MERGE INTO target AS t
USING source AS s
  ON t.id = s.id
WHEN MATCHED AND s.is_deleted = true THEN DELETE            -- remove
WHEN MATCHED THEN UPDATE SET *                               -- update existing
WHEN NOT MATCHED THEN INSERT *                               -- add new
WHEN NOT MATCHED BY SOURCE THEN DELETE;                      -- remove rows missing from source
```

| Clause | Meaning |
| --- | --- |
| `WHEN MATCHED` | Row exists in both target and source |
| `WHEN NOT MATCHED` (same as BY TARGET) | Row only in source: usually INSERT |
| `WHEN NOT MATCHED BY SOURCE` | Row only in target: usually DELETE or flag |

**Insert-only deduplication:** a MERGE with only `WHEN NOT MATCHED THEN INSERT *` skips rows that already exist, so rerunning it creates no duplicates.

## 6.7 Data layout: partitioning, Z-order, liquid clustering

When a table is big, data layout decides how many files a query must read.

| Technique | How it works | Best for | Drawbacks |
| --- | --- | --- | --- |
| Partitioning (`PARTITIONED BY`) | Splits data into one folder per value | Very large tables (multi-terabyte) with a **low-cardinality** column like `country` | Over-partitioning creates tiny files. Cannot change easily |
| Z-ordering (`OPTIMIZE t ZORDER BY (col)`) | Co-locates related values in the same files | Filtering on high-cardinality columns | Rewrites data on each run. Older approach |
| Liquid clustering (`CLUSTER BY (col)`) | Flexible, incremental clustering. You can change keys later | **New tables.** The modern recommendation | Cannot combine with partitioning or Z-order |

```
CREATE TABLE sales.reporting.orders (order_id BIGINT, customer_id BIGINT, order_date DATE)
CLUSTER BY (customer_id, order_date);

ALTER TABLE sales.reporting.orders CLUSTER BY (order_date);   -- change keys later
OPTIMIZE sales.reporting.orders;                               -- applies clustering
```

**Related features:**

- **Data skipping:** Delta stores min and max values per file (for the first 32 columns by default) and skips files that cannot match your filter.
- **Deletion vectors:** mark rows as deleted without rewriting whole files, which makes `DELETE` and `UPDATE` faster.
- **Predictive optimization:** for Unity Catalog managed tables, Databricks can run `OPTIMIZE` and `VACUUM` for you automatically.

## 6.8 OPTIMIZE and VACUUM in detail

| Command | What it does | Key facts |
| --- | --- | --- |
| `OPTIMIZE t` | Compacts many small files into larger ones (target around 1 GB) | Does not delete old files, they remain for time travel |
| `VACUUM t` | Permanently deletes data files no longer referenced and older than the retention threshold | Default threshold is 7 days (168 hours) |
| `VACUUM t DRY RUN` | Lists what *would* be deleted | Use before real vacuum |
| `VACUUM t RETAIN 168 HOURS` | Sets the threshold explicitly | Going below the default is risky and blocked by a safety check |

**Order of operations:** `OPTIMIZE` first (creates new compact files), then `VACUUM` later (removes the old small ones).

## 6.9 CLONE: shallow vs deep

|  | Shallow clone | Deep clone |
| --- | --- | --- |
| Copies data files | No, only metadata and pointers | Yes, a full copy |
| Speed and cost | Instant, almost free | Slower, uses storage |
| Independent of source | Partly: depends on source files | Fully independent |
| Use for | Testing and experiments | Backups and migration |

```
CREATE TABLE dev.test.orders_copy SHALLOW CLONE prod.sales.orders;
CREATE TABLE backup.sales.orders DEEP CLONE prod.sales.orders;
```

Changes to a clone do not affect the source.

## 6.10 Change Data Feed (CDF)

CDF records row-level changes so downstream consumers read only what changed.

```
ALTER TABLE orders SET TBLPROPERTIES (delta.enableChangeDataFeed = true);

SELECT * FROM table_changes('orders', 5, 8);      -- changes from version 5 to 8
```

Extra columns appear: `_change_type` (`insert`, `update_preimage`, `update_postimage`, `delete`), `_commit_version`, and `_commit_timestamp`.

## 6.11 Converting existing data

```
CONVERT TO DELTA parquet.`/Volumes/main/default/raw/events`;   -- in-place Parquet to Delta
CREATE TABLE events_delta AS SELECT * FROM parquet.`/Volumes/main/default/raw/events`;  -- copy
```

## 6.12 Level up: examples, comparisons, and traps

**Worked example: a safe, real-world MERGE.** Source data often has *several* rows for the same key. MERGE then fails with an error like "multiple source rows matched and attempted to modify the same target row". Always deduplicate the source first.

```
MERGE INTO sales.silver.customers AS t
USING (
  SELECT * FROM sales.bronze.customer_updates
  QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) = 1   -- one row per key
) AS s
ON t.customer_id = s.customer_id
WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *     -- only apply newer changes
WHEN NOT MATCHED THEN INSERT *;
```

Two habits shown here: **dedupe the source** and **only apply newer changes** (so replaying old data cannot overwrite new data).

**Comparison: ways to remove data.**

| Command | What it removes | Time travel afterwards? | Schema kept? |
| --- | --- | --- | --- |
| `DELETE FROM t WHERE ...` | Matching rows | Yes | Yes |
| `TRUNCATE TABLE t` | All rows | Yes (new version) | Yes |
| `CREATE OR REPLACE TABLE t AS ...` | Everything, replaced by the query result | Yes | Can change |
| `DROP TABLE t` | The table itself | No (use `UNDROP` for managed tables) | No |
| `VACUUM t` | Unreferenced old files only | Removes the ability to read old versions | Yes |

**Comparison: four ways to keep files healthy.**

| Feature | When it runs | What it does |
| --- | --- | --- |
| Optimized writes | During the write | Shuffles data before writing so fewer, larger files are produced |
| Auto compaction | Right after a write | Compacts small files in the area just written |
| `OPTIMIZE` | When you run it (or schedule it) | Full compaction and clustering |
| Predictive optimization | Automatically, decided by Databricks | Runs `OPTIMIZE`, `VACUUM`, and statistics collection for UC managed tables |

**Common traps:**

- `OPTIMIZE` does not delete old files. Storage grows until `VACUUM` runs.
- `RESTORE` creates a **new version**. It does not erase history.
- `mergeSchema` adds columns. It does not change existing column types.
- `CONVERT TO DELTA` on Parquet with partitions needs the partition columns listed (`PARTITIONED BY (...)`).
- Liquid clustering and `PARTITIONED BY` cannot be used on the same table.

**Drill questions:**

1. *MERGE fails saying multiple source rows matched one target row. Fix?* Deduplicate the source on the merge key first.
2. *You ran `RESTORE TO VERSION AS OF 3` on a table at version 7. What is the new version number?* 8.
3. *Which feature compacts files right after each write without you scheduling anything?* Auto compaction.
4. *A replay of last week's data overwrote newer values. What MERGE condition prevents this?* `WHEN MATCHED AND s.updated_at > t.updated_at`.

## Takeaway notes: Chapter 6

- Delta = Parquet files + `_delta_log`. Checkpoint every 10 commits.
- Time travel needs both log history (30 days default) and files (7 days default before VACUUM).
- Schema enforcement is the default. Use `mergeSchema` to add columns, `overwriteSchema` to replace.
- NOT NULL and CHECK are enforced. Primary and foreign keys are informational.
- MERGE has three branch types: MATCHED, NOT MATCHED, NOT MATCHED BY SOURCE.
- Use liquid clustering for new tables. Partition only very large tables on low-cardinality columns.
- OPTIMIZE compacts. VACUUM deletes. They are different things.
- Shallow clone copies metadata only. Deep clone copies everything.
- Change Data Feed exposes inserts, updates (pre and post image), and deletes.

## Self-test: Chapter 6

1. *You ran VACUUM with the defaults. Can you read a version from 10 days ago?* Only if its files were not removed. Files older than 7 days that are no longer referenced are deleted, so probably not.
2. *Which clause removes rows that exist in the target but not in the source?* `WHEN NOT MATCHED BY SOURCE THEN DELETE`.
3. *Many small files slow reads. Which command fixes it?* `OPTIMIZE`.
4. *Which clone is a fast, cheap test copy?* Shallow clone.
5. *A write violates a CHECK constraint. What happens?* The whole write fails.

---

← Previous: [Chapter 5: Data objects: tables, views, and volumes](../level-1-explorer/ch05-tables-views-volumes.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 7: SQL and data transformation toolkit](ch07-sql-transformations.md) →
