# Chapter 24: Professional-style practice exam

> **Level:** Exams  
> **Time:** 1.5 h per attempt  
> **Before this:** Level 4
>
> **You will be able to:**
> - Score at least 24 of 30 before booking the Professional exam

Thirty scenario questions covering Chapters 16 to 23. Time yourself: about **60 minutes**. The real Professional exam is longer (check the current exam guide for the exact count and duration), but the style is similar: realistic situations, several plausible answers, one best answer.

## Part A: Spark performance and Delta internals

**Q P1.** A join stage has a median task time of 4 seconds and a maximum of 22 minutes. Shuffle read is 60 MB for most tasks and 41 GB for one. AQE is on. What is the best first step? \[Ch 16\]

- A) Double the number of workers
- B) Find the hot key; filter it out if it is junk, otherwise handle it separately or salt it
- C) Set `spark.sql.shuffle.partitions` to 10
- D) Disable AQE

**Answer: B.** Adding workers does not help a single giant task. Identify the key first.

**Q P2.** A job shuffles 600 GB with `spark.sql.shuffle.partitions = 200`, and the stage spills heavily. What is the most direct fix? \[Ch 16\]

- A) Lower shuffle partitions to 50
- B) Raise shuffle partitions so each is about 100 to 200 MB (roughly 3,000 to 6,000), or let AQE coalesce from a high value
- C) Cache the input
- D) Switch to a single-node cluster

**Answer: B.** 600 GB / 200 is 3 GB per partition, far too large for memory.

**Q P3.** A 25 MB dimension table is joined to a 2 TB fact table using a sort-merge join. Which change most likely helps? \[Ch 16\]

- A) Broadcast the dimension table
- B) Repartition the fact table to 1 partition
- C) Convert both to CSV
- D) Add `ORDER BY` before the join

**Answer: A.** It is above the 10 MB default threshold, but small enough to broadcast with a hint or a higher threshold.

**Q P4.** A pipeline uses a Python UDF to uppercase and trim a column on 5 billion rows. The plan shows `BatchEvalPython`. What is the best improvement? \[Ch 16\]

- A) Use a pandas UDF
- B) Replace it with built-in `upper(trim(col))`
- C) Increase driver memory
- D) Enable Photon only

**Answer: B.** Built-in functions avoid moving data to Python and run in Photon.

**Q P5.** You update a single row in a Delta table without deletion vectors. What happens in storage? \[Ch 17\]

- A) Only the row is changed in place
- B) The file containing the row is rewritten; the log records a `remove` and an `add`
- C) A new partition is created
- D) The table is fully rewritten

**Answer: B.**

**Q P6.** Two jobs run MERGE into the same table at once, each for a different country, with condition `t.id = s.id`. One fails with `ConcurrentAppendException`. The table is clustered by `country`. What is the best fix? \[Ch 17\]

- A) Switch isolation to `Serializable`
- B) Add `t.country = '<value>'` to each MERGE condition so the jobs touch disjoint data
- C) Run `VACUUM` between runs
- D) Disable the transaction log

**Answer: B.** `Serializable` is stricter and causes **more** conflicts, not fewer.

**Q P7.** After you enable a new table feature, an external Spark 3.2 cluster using an old Delta reader can no longer read the table. Why? \[Ch 17\]

- A) The table was vacuumed
- B) The table's protocol was upgraded to require a feature the old reader does not support
- C) Unity Catalog revoked access
- D) The checkpoint was deleted

**Answer: B.**

**Q P8.** Deletion vectors are on. A user's rows were deleted for a privacy request. What is needed so the data no longer physically exists? \[Ch 17\]

- A) Nothing; `DELETE` removes it physically
- B) `REORG TABLE ... APPLY (PURGE)` (or a rewrite via OPTIMIZE), then `VACUUM` after the retention period, plus cleaning other copies
- C) `RESTORE` to the previous version
- D) `DESCRIBE HISTORY`

**Answer: B.**

**Q P9.** You need to test a risky schema change on production-shaped data without paying to copy 40 TB. What should you use? \[Ch 17\]

- A) Deep clone
- B) Shallow clone
- C) `CREATE TABLE AS SELECT`
- D) Export to CSV

**Answer: B.** Shallow clones reference the source files. Do not vacuum the source while the clone is in use.

## Part B: Advanced Structured Streaming

**Q P10.** A streaming aggregation `groupBy(window('ts', '5 minutes'), 'device')` has no watermark. After weeks, the stream slows down and runs out of memory. Why? \[Ch 18\]

- A) Too many shuffle partitions
- B) State is never cleaned up, so it grows without limit
- C) Delta log too long
- D) The trigger is too frequent

**Answer: B.** Add `withWatermark('ts', '...')`, and consider the RocksDB state store.

**Q P11.** You must remove duplicate events by `event_id`. Duplicates arrive up to 1 hour apart, possibly with different `event_time` values. State must stay bounded. Which is best? \[Ch 18\]

- A) `dropDuplicates(['event_id'])` with no watermark
- B) `withWatermark('event_time', '1 hour').dropDuplicatesWithinWatermark(['event_id'])`
- C) `distinct()`
- D) `dropDuplicates(['event_id', 'event_time'])` with no watermark

**Answer: B.**

**Q P12.** A `foreachBatch` function appends each micro-batch to two Delta tables. After a failure and restart, the last batch appears twice in one table. What prevents this? \[Ch 18\]

- A) Set `outputMode('complete')`
- B) Write with `txnAppId` (a stable ID) and `txnVersion` (the batch ID)
- C) Use a new checkpoint after every failure
- D) Use `trigger(once=True)`

**Answer: B.**

**Q P13.** You changed a streaming query from `groupBy('store')` to `groupBy('store', 'channel')` and restarted with the same checkpoint. What should you expect? \[Ch 18\]

- A) It works and backfills the new column
- B) The restart fails or behaves incorrectly because the state schema changed; use a new checkpoint
- C) Spark automatically migrates state
- D) Only the trigger needs to change

**Answer: B.**

**Q P14.** A stream reads from Kafka with `startingOffsets = 'earliest'`. You restart it after a week and it does not re-read old data. Why? \[Ch 18\]

- A) Kafka deleted old messages
- B) After the first run, offsets come from the checkpoint; `startingOffsets` applies only to a new query
- C) `earliest` means "latest"
- D) The watermark dropped the data

**Answer: B.**

**Q P15.** In a left outer stream-stream join, impressions without a click never appear in the output. Watermarks are set on both sides. What is most likely missing? \[Ch 18\]

- A) A time-range condition in the join so Spark knows when no match can arrive
- B) `outputMode('complete')`
- C) A broadcast hint
- D) `maxFilesPerTrigger`

**Answer: A.** Without a time bound, Spark can never decide that an impression is unmatched.

## Part C: Data modeling and pipeline patterns

**Q P16.** A hand-written SCD Type 2 MERGE must close the current row and insert a new version for each changed customer in one statement. What is the standard technique? \[Ch 19\]

- A) Two separate MERGE statements without a transaction
- B) Union the staged changes with themselves, using a NULL merge key for the copy that should be inserted
- C) `INSERT OVERWRITE` the whole dimension
- D) `UPDATE` then `INSERT` in a Python loop

**Answer: B.**

**Q P17.** Unity Catalog `PRIMARY KEY` constraints on a table are declared with `RELY`. Which is true? \[Ch 19\]

- A) Duplicate keys are rejected at write time
- B) They are not enforced, but the optimizer may use them; your pipeline must guarantee uniqueness
- C) They create an index
- D) They only work on external tables

**Answer: B.**

**Q P18.** A daily batch uses `WHERE updated_at > (SELECT max(updated_at) FROM target)`. Some source rows arrive a day late with yesterday's timestamp and are never loaded. What is the best fix? \[Ch 19\]

- A) Use a streaming checkpoint or change data feed, or reprocess a lookback window with MERGE
- B) Run the job twice
- C) Switch to `TRUNCATE` and reload weekly
- D) Use `current_timestamp()` as `updated_at`

**Answer: A.**

**Q P19.** You must recompute March 2025 in a large Gold table without touching other months, atomically. What should you use? \[Ch 19\]

- A) `DELETE` then `INSERT` in two jobs
- B) `mode('overwrite')` with `option('replaceWhere', "month = '2025-03'")`
- C) `CREATE OR REPLACE TABLE`
- D) `TRUNCATE TABLE`

**Answer: B.**

## Part D: Production engineering and governance

**Q P20.** Your Silver logic lives in a 400-line notebook full of `display()` and `dbutils` calls. You want unit tests in CI. What is the best first refactor? \[Ch 20\]

- A) Add `%run` to a test notebook
- B) Move transformations into pure functions in a Python module, keep I/O in a thin entry point, and test with pytest
- C) Convert the notebook to SQL
- D) Run the notebook as a job in CI and check it does not fail

**Answer: B.**

**Q P21.** In CI/CD, how should GitHub Actions authenticate to deploy a bundle to production? \[Ch 20\]

- A) A personal access token of the lead engineer stored in the repo
- B) A service principal with OAuth credentials stored as secrets in the CI system
- C) The admin's username and password
- D) No authentication; bundles deploy anonymously

**Answer: B.**

**Q P22.** A developer runs `databricks bundle deploy -t dev`. The job's schedule is paused and its name starts with the developer's name. Why? \[Ch 20\]

- A) A bug in the CLI
- B) The `dev` target uses `mode: development`
- C) The job failed validation
- D) The workspace is in read-only mode

**Answer: B.**

**Q P23.** Which tool should create workspaces, networking, and the metastore, as opposed to jobs and pipelines? \[Ch 20\]

- A) Asset Bundles
- B) Terraform (Databricks provider)
- C) Notebook widgets
- D) The pipeline UI

**Answer: B.**

**Q P24.** A team lead must grant and revoke access on their team's schema, but must not become metastore admin or own the schema. Which privilege? \[Ch 21\]

- A) `ALL PRIVILEGES`
- B) `MANAGE` on the schema
- C) `MODIFY`
- D) `BROWSE`

**Answer: B.**

**Q P25.** The `prod_finance` catalog must be unusable from the dev workspace, even for users who have grants. What should you configure? \[Ch 21\]

- A) A row filter
- B) Workspace-catalog binding so `prod_finance` is bound only to the prod workspace
- C) A cluster policy
- D) A separate metastore per workspace in the same region

**Answer: B.**

**Q P26.** You must find which tables will be affected if you drop a column from `prod_sales.silver.orders`. Which source helps most? \[Ch 21\]

- A) `system.billing.usage`
- B) `system.access.table_lineage` (and column lineage), downstream of that table
- C) `DESCRIBE HISTORY`
- D) The Spark UI

**Answer: B.**

## Part E: Cost, operations, and architecture

**Q P27.** Monthly spend jumped 40%. Which approach finds the cause fastest? \[Ch 22\]

- A) Ask every team
- B) Query `system.billing.usage` joined with `list_prices`, grouped by product, then by job ID and tags, comparing this month with last
- C) Check the Spark UI of one job
- D) Disable all jobs

**Answer: B.**

**Q P28.** Engineers keep creating 40-node all-purpose clusters with no auto termination. What is the most effective guardrail? \[Ch 22\]

- A) A wiki page
- B) A cluster policy limiting size and enforcing auto termination, with users allowed only that policy
- C) A weekly email
- D) A bigger budget

**Answer: B.**

**Q P29.** A dashboard needs data no older than 1 hour. A continuous stream costs 5 times more than running the same stream with `availableNow` every 30 minutes. What should you recommend? \[Ch 23\]

- A) Continuous, because streaming is always better
- B) `availableNow` every 30 minutes, which meets the requirement at much lower cost
- C) A full rebuild every hour
- D) Daily batch

**Answer: B.**

**Q P30.** Customer records arrive from a database change feed, possibly out of order. You need full history and want the least custom code. What should you use? \[Ch 19, 23\]

- A) Hand-written MERGE with a high-water mark
- B) AUTO CDC in a declarative pipeline with `SEQUENCE BY` and SCD Type 2
- C) `INSERT INTO` every change
- D) A materialized view with `ORDER BY`

**Answer: B.**

**Scoring guide:** 24 or more is a strong Professional-level result. 18 to 23: re-read the chapters you missed and redo their Level-up examples. Below 18: complete Capstone 2 before retrying.

---

← Previous: [Chapter 14: Practice question bank (exam style)](associate-question-bank.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 15: Master cheat sheet](../cheat-sheets/associate-cheat-sheet.md) →
