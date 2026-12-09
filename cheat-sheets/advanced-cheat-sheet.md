# Chapter 26: Advanced cheat sheet

> **Level:** Cheat sheets  
> **Time:** Review  
> **Before this:** Level 4

## 26.1 Symptom to fix

| Symptom | Think |
| --- | --- |
| Max task time far above median | Skew → filter junk keys, broadcast, AQE skew join, salt |
| Spill in GBs | Shuffle partitions too large → more partitions, more memory per core |
| Thousands of tiny tasks | Small files → `OPTIMIZE`, auto compaction, liquid clustering |
| Sort-merge join with a small table | Broadcast it |
| `BatchEvalPython` in plan | Replace the Python UDF with built-in functions |
| Driver OOM | `collect()`, `toPandas()`, oversized broadcast |
| `ConcurrentAppendException` | Make the MERGE condition more selective; row-level concurrency |
| Old reader cannot open the table | Protocol upgraded by a table feature |
| Stateful stream slowing down over time | Missing watermark, use RocksDB |
| Duplicates after a `foreachBatch` restart | `txnAppId` and `txnVersion`, or MERGE |
| Stream fails after code change | Stateful change → new checkpoint |
| Streaming table fails after source updates | Append-only source expected → CDF, `skipChangeCommits`, or a materialized view |
| Late rows missing in batch | High-water mark → checkpoint, CDF, or lookback window |
| Queries queue on a warehouse | More clusters, not a bigger size |
| Cost jump | `system.billing.usage` by product, job, tag |

## 26.2 Numbers to remember (approximate defaults)

| Item | Value |
| --- | --- |
| `spark.sql.files.maxPartitionBytes` | 128 MB |
| `spark.sql.shuffle.partitions` | 200 (open-source default) |
| `spark.sql.autoBroadcastJoinThreshold` | 10 MB |
| Target shuffle partition size | About 100 to 200 MB |
| Target file size for large Delta tables | About 128 MB to 1 GB |
| Delta statistics collected on | First 32 columns |
| Delta checkpoint interval | About every 100 commits (varies by runtime) |
| `VACUUM` default retention | 7 days |
| Log retention for time travel | 30 days by default |

## 26.3 Commands at a glance

```
-- Delta internals
DESCRIBE DETAIL t;                                     -- files, size, features, clustering
DESCRIBE HISTORY t;                                    -- commits and operation metrics
ALTER TABLE t CLUSTER BY AUTO;                         -- automatic liquid clustering
REORG TABLE t APPLY (PURGE);                           -- physically remove deleted rows
ALTER TABLE t SET TBLPROPERTIES (delta.enableChangeDataFeed = true);
SELECT * FROM table_changes('t', 10, 20);
CREATE TABLE t_test SHALLOW CLONE t;

-- Streaming
.withWatermark('ts', '1 hour').dropDuplicatesWithinWatermark(['id'])
.option('txnAppId', APP_ID).option('txnVersion', batch_id)
.option('maxFilesPerTrigger', 1000) / .option('maxBytesPerTrigger', '10g')
.option('readChangeFeed', 'true').option('startingVersion', 15)
spark.conf.set('spark.sql.streaming.stateStore.providerClass',
               'org.apache.spark.sql.execution.streaming.state.RocksDBStateStoreProvider')

-- Patterns
.write.mode('overwrite').option('replaceWhere', "order_date >= '2025-03-01'")
GENERATED ALWAYS AS IDENTITY
CONSTRAINT pk PRIMARY KEY (id) RELY

-- Governance
GRANT MANAGE ON SCHEMA s TO `team-leads`;
GRANT BROWSE ON CATALOG c TO `account users`;
ALTER TABLE t ALTER COLUMN email SET TAGS ('pii' = 'email');

-- Deployment
databricks bundle validate -t dev && databricks bundle deploy -t dev
databricks bundle run <job_key> -t dev
```

## 26.4 System tables to know

| Table | Answers |
| --- | --- |
| `system.billing.usage` | How much compute was used, by what |
| `system.billing.list_prices` | List price per SKU over time |
| `system.access.audit` | Who did what, when |
| `system.access.table_lineage` / `column_lineage` | What feeds what |
| `system.lakeflow.jobs`, `job_run_timeline`, `job_task_run_timeline` | Job definitions and run history |
| `system.compute.clusters`, `node_timeline` | Cluster configs and utilization |
| `system.query.history` | SQL warehouse queries and their performance |

System table names and columns evolve. Run `SHOW TABLES IN system.<schema>` and `DESCRIBE` before building on them.

## 26.5 Where to go after this guide

1. **Take the Professional exam** once you score 24 or more of 30 in Chapter 24 and finish Capstone 2.
2. **Pick a specialty:** streaming at scale, platform administration (account, networking, security), ML engineering, or analytics engineering.
3. **Read source material:** the Delta Lake protocol document (`PROTOCOL.md` in the Delta repository) and the Spark tuning guide.
4. **Teach:** write a blog post or internal talk on one Level-up example. Teaching shows you what you do not yet understand.

---

← Previous: [Chapter 15: Master cheat sheet](associate-cheat-sheet.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Glossary](../reference/glossary.md) →
