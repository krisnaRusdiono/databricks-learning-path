# Chapter 17: Delta Lake internals

> **Level:** Level 3: Practitioner  
> **Time:** 6 h  
> **Before this:** ch16
>
> **You will be able to:**
> - Read the Delta log and checkpoints
> - Explain concurrency conflicts and how to avoid them
> - Use deletion vectors, CDF, clones and UniForm

## 17.1 What is inside `_delta_log`

Every commit writes a JSON file named by version (`00000000000000000012.json`). Each line is one **action**:

| Action | Meaning |
| --- | --- |
| `metaData` | Schema, partition columns, table properties |
| `protocol` | Minimum reader and writer versions, and the table features in use |
| `add` | A data file now belongs to the table (with its path, size, and statistics) |
| `remove` | A data file no longer belongs to the table (it stays on storage until `VACUUM`) |
| `commitInfo` | Who, when, which operation, and metrics |
| `txn` | The last batch committed by a streaming or idempotent writer (app id and version) |

**Worked example: what an UPDATE writes.** You update one row in a file `part-001.parquet` holding 1 million rows (without deletion vectors):

```
{"commitInfo": {"operation": "UPDATE", "operationMetrics": {"numUpdatedRows": "1", ...}}}
{"remove": {"path": "part-001.parquet", "dataChange": true, ...}}
{"add":    {"path": "part-009.parquet", "dataChange": true, "stats": "{\"numRecords\":1000000,...}"}}
```

The whole file was rewritten for one row. That is why deletion vectors (17.4) exist.

**Checkpoints.** Every so often (about every 100 commits by default, depending on the runtime), Delta writes a **checkpoint** Parquet file that summarizes the full table state. Readers start from the latest checkpoint and replay only the JSON files after it, so reading a table with 50,000 commits stays fast.

**How reading works:**

```
1. Find the latest checkpoint (via _last_checkpoint)
2. Read it, then apply every JSON commit after it, in order
3. The result is the list of active files, with their statistics
4. Use statistics to skip files that cannot match the query
5. Read only the remaining Parquet files
```

## 17.2 Optimistic concurrency

Delta assumes conflicts are rare. Each writer:

1. Reads the latest version (say version 10).
2. Writes its new data files.
3. Tries to commit version 11.
4. If someone else already committed version 11, it checks whether the other commit **conflicts** with what it read and wrote. If not, it retries as version 12 automatically. If yes, it fails with a concurrency exception.

**Isolation levels:**

| Level | Guarantee | Default? |
| --- | --- | --- |
| `WriteSerializable` | Writes are serializable. Readers may see a state that never existed in a serial order | Yes |
| `Serializable` | Reads and writes are fully serializable | No, stricter, more conflicts |

**Which operations conflict** (simplified, with WriteSerializable and no row-level concurrency):

|  | INSERT (blind append) | UPDATE, DELETE, MERGE | OPTIMIZE |
| --- | --- | --- | --- |
| **INSERT** | Never conflicts | Never conflicts | Never conflicts |
| **UPDATE, DELETE, MERGE** | Usually no conflict | **Can conflict** if they touch the same files | **Can conflict** |
| **OPTIMIZE** | Never conflicts | **Can conflict** | **Can conflict** |

**Common exceptions:**

| Exception | Meaning | Typical fix |
| --- | --- | --- |
| `ConcurrentAppendException` | Another writer added files in the area you read | Make conditions more selective (for example include the partition or cluster key in the MERGE condition) |
| `ConcurrentDeleteReadException` | Another writer removed a file you read | Same, or serialize the jobs |
| `ConcurrentDeleteDeleteException` | Two writers removed the same file | Serialize, or split the work by key range |
| `MetadataChangedException` | Someone changed the schema or properties | Retry |
| `ProtocolChangedException` | The table protocol was upgraded mid-operation | Retry |

**Row-level concurrency** (available with deletion vectors and liquid clustering on recent runtimes) detects conflicts per **row** instead of per file, so many conflicts disappear.

## 17.3 Protocol versions and table features

Old Delta used a single version number (reader 1, writer 2, and so on). Newer Delta uses **table features**: named capabilities such as `deletionVectors`, `columnMapping`, `timestampNtz`, `liquid clustering`, and `rowTracking`.

**Why it matters:** enabling a feature upgrades the protocol. Older clients (an old runtime, an old open-source reader) that do not support the feature **can no longer read or write** the table. Some features can be dropped later (`ALTER TABLE ... DROP FEATURE`), some cannot easily. Check before enabling features on tables read by external tools.

## 17.4 Deletion vectors

Without deletion vectors, deleting or updating one row rewrites its whole file. With them, Delta writes a small file that **marks rows as deleted**, and readers skip those rows.

| | Without deletion vectors | With deletion vectors |
| --- | --- | --- |
| `DELETE` one row | Rewrites the whole file | Writes a tiny bitmap |
| Write speed for small changes | Slow | Fast |
| Read cost | None extra | Small: readers apply the bitmap |
| Physical removal | At write time | Later, during `OPTIMIZE`, or with `REORG TABLE t APPLY (PURGE)` |

**Important for privacy deletes:** a deleted row may still exist physically in the old file until it is rewritten and old files are vacuumed. See 17.7.

## 17.5 Clustering choices, compared

| | Hive-style partitioning | Z-ORDER | Liquid clustering | Automatic liquid clustering |
| --- | --- | --- | --- | --- |
| How | One folder per value | `OPTIMIZE ... ZORDER BY (cols)` | `CLUSTER BY (cols)` | `CLUSTER BY AUTO` |
| Change keys later | Requires rewriting the table | Each OPTIMIZE picks columns | `ALTER TABLE ... CLUSTER BY (new)` | Databricks picks based on query patterns |
| Incremental | Yes | No, re-sorts a lot | Yes | Yes |
| High-cardinality columns | Terrible (tiny files) | OK | Good | Good |
| Use today for | Legacy tables, very large tables with a clear low-cardinality key | Legacy | Most new tables | UC managed tables with predictive optimization |

## 17.6 Change data feed patterns

Enable with `ALTER TABLE t SET TBLPROPERTIES (delta.enableChangeDataFeed = true)`. Each change then records `_change_type` (`insert`, `delete`, `update_preimage`, `update_postimage`), `_commit_version`, and `_commit_timestamp`.

```
-- Batch: changes between two versions
SELECT * FROM table_changes('sales.silver.customers', 15, 20);

-- Stream: propagate Silver changes to Gold incrementally
(spark.readStream.option('readChangeFeed', 'true')
      .option('startingVersion', 15)
      .table('sales.silver.customers'))
```

**Pattern: incremental Gold from changing Silver.** A streaming table cannot read a source with updates (Chapter 9). Reading the change feed and MERGE-ing only `insert` and `update_postimage` rows (and applying `delete` rows) into Gold processes only what changed.

## 17.7 A GDPR "right to be forgotten" flow

A customer asks to be deleted. You must remove their data, including from history.

```
-- 1. Delete the rows (in every table holding the customer)
DELETE FROM sales.silver.customers WHERE customer_id = 'C-123';
DELETE FROM sales.silver.orders    WHERE customer_id = 'C-123';

-- 2. If deletion vectors are on, physically rewrite the affected files
REORG TABLE sales.silver.customers APPLY (PURGE);

-- 3. Remove old files that still contain the rows (after the retention period)
VACUUM sales.silver.customers;          -- default retention 7 days

-- 4. Remember the other copies: Bronze raw files, change data feed, clones, exports, backups
```

The hard part is not the SQL; it is knowing **every place** the data was copied. A good design keeps personal data in as few tables as possible, keyed by an ID you can delete.

## 17.8 UniForm and clones

- **UniForm** writes Iceberg (and Hudi) metadata alongside Delta metadata, so engines that read Iceberg can read the same table without copying data. Data files are shared; only metadata is duplicated.
- **Clones:**

| | Shallow clone | Deep clone |
| --- | --- | --- |
| Copies data files | No, points to the source files | Yes |
| Speed and cost | Instant, almost free | Slower, full storage cost |
| Breaks if source is vacuumed | Yes | No |
| Use for | Testing a change on production-shaped data | Backups, migrations, archiving |

## 17.9 Level up: diagnosing a conflict

**Situation:** two jobs run a MERGE into `sales.silver.orders` at the same time, one for Indonesia, one for Singapore. One fails with `ConcurrentAppendException`.

**Why:** each MERGE condition is just `t.order_id = s.order_id`. Delta cannot prove that the Singapore job will not touch Indonesian files, so it reports a conflict.

**Fixes, best first:**

1. Add the separating column to the condition: `ON t.order_id = s.order_id AND t.country = 'SG'`. If the table is partitioned or clustered by `country`, the jobs now touch different files.
2. Enable deletion vectors and use liquid clustering so row-level concurrency applies.
3. Run the two MERGEs one after the other, in one job.
4. Add a retry with backoff around the MERGE for rare conflicts.

## Takeaway notes: Chapter 17

- The Delta log is a list of actions: `add`, `remove`, `metaData`, `protocol`, `commitInfo`, `txn`.
- Checkpoints summarize the log so reads stay fast.
- Delta uses optimistic concurrency. Blind appends never conflict; MERGE, UPDATE, DELETE, and OPTIMIZE can conflict when they touch the same files.
- Make MERGE conditions selective to avoid conflicts. Row-level concurrency removes many of them.
- Table features upgrade the protocol and can lock out old readers.
- Deletion vectors make small changes cheap; physical removal happens later (`REORG ... APPLY (PURGE)`, then `VACUUM`).
- Use liquid clustering for new tables; `CLUSTER BY AUTO` lets Databricks choose.
- Privacy deletes must cover history, copies, and raw files.

## Self-test: Chapter 17

1. Which action records a file leaving the table? *(`remove`.)*
2. Why does a table with 50,000 commits still open quickly? *(Checkpoints.)*
3. Two jobs append with `INSERT INTO` at the same time. Do they conflict? *(No, blind appends do not conflict.)*
4. What does `REORG TABLE t APPLY (PURGE)` do? *(Rewrites files to physically remove rows marked by deletion vectors.)*
5. Why might enabling a table feature break an external reader? *(It upgrades the protocol beyond what the reader supports.)*
6. A shallow clone suddenly fails to read. What probably happened to the source? *(`VACUUM` removed files the clone pointed to.)*

---

← Previous: [Chapter 16: Spark performance engineering](ch16-spark-performance.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 18: Advanced Structured Streaming](ch18-advanced-streaming.md) →
