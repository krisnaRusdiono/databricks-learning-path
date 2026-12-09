# Chapter 14: Practice question bank (exam style)

> **Level:** Exams  
> **Time:** 2 h per attempt  
> **Before this:** Level 2
>
> **You will be able to:**
> - Score at least 51 of 60 before moving to Level 3

Cover the answer, decide, then check. For every miss, go back to the chapter named in brackets and re-read that section. These are my own practice questions in the style of the exam, not real exam questions.

## Part A: Platform, compute, and notebooks

**Q1.** A team does not want to manage any virtual machines in its cloud account. Which option fits best? \[Ch 1, 2\]

- A) All-purpose cluster in the classic compute plane
- B) Serverless compute
- C) Single node cluster
- D) Instance pool

**Answer: B.** Serverless compute runs in Databricks' account and is fully managed.

**Q2.** Which compute choice is best for a scheduled production ETL job? \[Ch 2\]

- A) A shared all-purpose cluster
- B) A job cluster (or serverless jobs)
- C) A single node cluster kept running all day
- D) A Classic SQL warehouse

**Answer: B.** Job compute is created per run, cheaper, and isolated.

**Q3.** A Python cell creates a DataFrame. How can a later SQL cell read it? \[Ch 3\]

- A) Register it as a temporary view
- B) Use `%run`
- C) Use `dbutils.fs.cp`
- D) It is automatically visible to SQL

**Answer: A.** `createOrReplaceTempView` makes it queryable from SQL.

**Q4.** You need to run a child notebook with parameters and receive a result string. Which call? \[Ch 3\]

- A) `%run ./child`
- B) `dbutils.notebook.run('child', 60, {'day': '1'})`
- C) `%sh ./child`
- D) `dbutils.widgets.get('child')`

**Answer: B.** It starts a separate run, accepts parameters, and returns a string. `%run` shares variables but takes no parameters.

**Q5.** Which statement about Spark transformations is true? \[Ch 4\]

- A) `count()` is a transformation
- B) `filter()` triggers a job immediately
- C) `filter()` is lazy and narrow
- D) `groupBy()` never causes a shuffle

**Answer: C.** `filter` is a lazy, narrow transformation. `count` is an action, and `groupBy` shuffles.

**Q6.** You must reduce 200 partitions to 10 before writing, avoiding a full shuffle. Which? \[Ch 4\]

- A) `repartition(10)`
- B) `coalesce(10)`
- C) `distinct()`
- D) `cache()`

**Answer: B.** `coalesce` merges partitions without a full shuffle.

**Q7.** One table is tiny, the other huge. Which join strategy avoids shuffling the huge table? \[Ch 4\]

- A) Sort-merge join
- B) Cartesian join
- C) Broadcast hash join
- D) Shuffle hash join

**Answer: C.** The small table is copied to every worker.

## Part B: Tables, views, and Delta Lake

**Q8.** You drop an external table. What happens? \[Ch 5\]

- A) Metadata and data files are deleted
- B) Only the data files are deleted
- C) Only the metadata is deleted, the files remain
- D) The drop fails

**Answer: C.** External tables keep their files. Managed tables delete both.

**Q9.** Which view is visible to all notebooks attached to the same cluster until it restarts? \[Ch 5\]

- A) Temporary view
- B) Standard view
- C) Global temporary view
- D) Materialized view

**Answer: C.** Global temp views live in the `global_temp` schema.

**Q10.** Which statement replaces a table's data and can also change its schema? \[Ch 5\]

- A) `INSERT INTO`
- B) `INSERT OVERWRITE`
- C) `CREATE OR REPLACE TABLE ... AS SELECT`
- D) `TRUNCATE TABLE`

**Answer: C.** `INSERT OVERWRITE` requires a matching schema.

**Q11.** What does `VACUUM` do by default? \[Ch 6\]

- A) Compacts small files
- B) Deletes unreferenced files older than 7 days
- C) Deletes the transaction log
- D) Restores an earlier version

**Answer: B.** Compaction is `OPTIMIZE`. Vacuum removes old unreferenced data files.

**Q12.** Which clause removes target rows that do not exist in the source during a MERGE? \[Ch 6\]

- A) `WHEN MATCHED THEN DELETE`
- B) `WHEN NOT MATCHED THEN INSERT`
- C) `WHEN NOT MATCHED BY SOURCE THEN DELETE`
- D) `WHEN MATCHED THEN UPDATE`

**Answer: C.**

**Q13.** An append includes a new column. The write fails. How do you let the table gain that column? \[Ch 6\]

- A) `option('mergeSchema', 'true')`
- B) `option('overwriteSchema', 'true')`
- C) Delete the table
- D) `VACUUM` the table

**Answer: A.** `overwriteSchema` is for replacing the schema during an overwrite.

**Q14.** You want a fast, cheap test copy of a production table that does not copy data files. Which? \[Ch 6\]

- A) Deep clone
- B) `CTAS`
- C) Shallow clone
- D) `INSERT INTO`

**Answer: C.** Shallow clone copies only metadata.

**Q15.** You need row-level inserts, updates, and deletes to feed a downstream table. Which Delta feature exposes them? \[Ch 6\]

- A) Time travel
- B) Change Data Feed
- C) `OPTIMIZE`
- D) Generated columns

**Answer: B.** CDF adds `_change_type` and version columns.

**Q16.** A write violates a `CHECK` constraint on a Delta table. What happens? \[Ch 6\]

- A) Bad rows are skipped
- B) The whole write fails and nothing is committed
- C) The bad rows are written with nulls
- D) The constraint is dropped

**Answer: B.**

## Part C: SQL and transformations

**Q17.** Which join returns customers that have no matching orders? \[Ch 7\]

- A) `LEFT SEMI JOIN`
- B) `INNER JOIN`
- C) `FULL OUTER JOIN`
- D) `LEFT ANTI JOIN`

**Answer: D.**

**Q18.** For scores 100, 90, 90, 80, what does `RANK()` return, in order? \[Ch 7\]

- A) 1, 2, 3, 4
- B) 1, 2, 2, 3
- C) 1, 2, 2, 4
- D) 1, 1, 2, 3

**Answer: C.** `RANK` leaves a gap after ties. `DENSE_RANK` would give 1, 2, 2, 3.

**Q19.** Which expression reads the `name` field from a JSON string column called `raw`? \[Ch 7\]

- A) `raw.name`
- B) `raw:name`
- C) `raw->name`
- D) `raw['name']` only works on maps

**Answer: B.** The colon operator navigates JSON stored as a string.

**Q20.** An array column is empty for some rows. You want to keep those rows when flattening. Which? \[Ch 7\]

- A) `explode`
- B) `explode_outer`
- C) `size`
- D) `array_contains`

**Answer: B.** Plain `explode` drops rows with empty or null arrays.

## Part D: Ingestion, streaming, and pipelines

**Q21.** A folder receives millions of new JSON files over time. Which tool is designed for this? \[Ch 8\]

- A) `COPY INTO`
- B) Auto Loader
- C) File upload in the UI
- D) `spark.read` in a loop

**Answer: B.**

**Q22.** Which trigger processes all available data and then stops? \[Ch 8\]

- A) `processingTime='1 minute'`
- B) `availableNow=True`
- C) Continuous
- D) No trigger

**Answer: B.**

**Q23.** Auto Loader should never change the schema and must put non-conforming data aside. Which mode? \[Ch 8\]

- A) `addNewColumns`
- B) `failOnNewColumns`
- C) `rescue`
- D) `none`

**Answer: C.** The extra data goes to `_rescued_data`.

**Q24.** Someone deletes the checkpoint of a running stream. What is the likely result? \[Ch 8\]

- A) Nothing, checkpoints are optional
- B) The stream reprocesses data from the start
- C) The stream switches to batch mode
- D) The source table is deleted

**Answer: B.**

**Q25.** Which dataset type suits an aggregate table that must stay refreshed? \[Ch 9\]

- A) Streaming table
- B) Temporary view
- C) Materialized view
- D) Volume

**Answer: C.**

**Q26.** You want invalid rows removed but the pipeline to keep running. Which expectation behavior? \[Ch 9\]

- A) Default expectation (warn)
- B) `ON VIOLATION DROP ROW`
- C) `ON VIOLATION FAIL UPDATE`
- D) No expectation

**Answer: B.** Warn keeps the rows, fail stops the update.

**Q27.** You must keep every historical version of a customer's address. Which approach? \[Ch 9\]

- A) SCD Type 1
- B) SCD Type 2
- C) `INSERT OVERWRITE`
- D) `VACUUM`

**Answer: B.**

**Q28.** In the medallion architecture, where do you typically deduplicate and fix data types? \[Ch 9\]

- A) Bronze
- B) Silver
- C) Gold
- D) Landing zone only

**Answer: B.** Bronze stays raw, Gold is aggregated.

## Part E: Jobs, governance, and sharing

**Q29.** A 6-task job failed at task 5. How do you avoid rerunning tasks 1 to 4? \[Ch 10\]

- A) Run now
- B) Repair run
- C) Clone the job
- D) Increase retries to 10

**Answer: B.**

**Q30.** Which trigger starts a job when new files land in a volume? \[Ch 10\]

- A) Scheduled
- B) Continuous
- C) File arrival
- D) Manual

**Answer: C.**

**Q31.** A user has `SELECT` on a table but still gets an access error. What is the most likely missing privilege? \[Ch 11\]

- A) `MODIFY`
- B) `USE SCHEMA` or `USE CATALOG`
- C) `ALL PRIVILEGES`
- D) `CREATE TABLE`

**Answer: B.** Reading needs all three: `USE CATALOG`, `USE SCHEMA`, and `SELECT`.

**Q32.** How can most users see a customer table while only the `admins` group sees real email addresses? \[Ch 11\]

- A) Delete the email column
- B) A column mask function
- C) Make the table external
- D) Use `VACUUM`

**Answer: B.**

**Q33.** Which two objects let Unity Catalog reach files in your own cloud bucket? \[Ch 11\]

- A) A catalog and a schema
- B) A storage credential and an external location
- C) A volume and a view
- D) A job and a pipeline

**Answer: B.**

**Q34.** You want to query a PostgreSQL database from Databricks without copying data. Which feature? \[Ch 11\]

- A) Delta Sharing
- B) Auto Loader
- C) Lakehouse Federation
- D) `COPY INTO`

**Answer: C.** Federation queries external databases in place. Delta Sharing shares *your* data outward.

**Q35.** Where should a database password live? \[Ch 3\]

- A) In a notebook cell
- B) In a widget default value
- C) In a secret scope, read with `dbutils.secrets.get`
- D) In a Git commit message

**Answer: C.**

## Part F: Scenario questions (from the Level-up blocks)

These are harder than Parts A to E. Each one describes a situation, as the real exam often does.

**Q36.** A nightly job reads 2 TB of Parquet with the default 128 MB partition size on a cluster with 64 cores. Roughly how many tasks does the scan stage have, and how many waves? \[Ch 2, 4\]

- A) About 1,000 tasks, 16 waves
- B) About 16,000 tasks, 250 waves
- C) About 64 tasks, 1 wave
- D) About 2,000 tasks, 2,000 waves

**Answer: B.** 2 TB / 128 MB is about 16,000 tasks. 16,000 / 64 cores is 250 waves.

**Q37.** You added `%pip install great-expectations` in cell 12 of a notebook. Afterwards, variables from cells 1 to 11 are undefined. Why? \[Ch 3\]

- A) The cluster was terminated
- B) `%pip` restarts the Python process for the notebook
- C) Libraries can only be installed by admins
- D) The notebook detached from Git

**Answer: B.** Put `%pip` commands at the top of the notebook.

**Q38.** A MERGE fails with "multiple source rows matched and attempted to modify the same target row". What is the best fix? \[Ch 6\]

- A) Run `OPTIMIZE` on the target
- B) Deduplicate the source to one row per merge key before merging
- C) Switch to `INSERT OVERWRITE`
- D) Disable deletion vectors

**Answer: B.** For example, `QUALIFY ROW_NUMBER() OVER (PARTITION BY key ORDER BY updated_at DESC) = 1`.

**Q39.** A table is at version 12. You run `RESTORE TABLE t TO VERSION AS OF 9`. Which is true? \[Ch 6\]

- A) Versions 10 to 12 are deleted
- B) The table is now at version 9
- C) A new version 13 is created with the contents of version 9
- D) The command fails unless `VACUUM` runs first

**Answer: C.** Restore is itself a new commit. History is kept.

**Q40.** `LAST_VALUE(price) OVER (PARTITION BY product ORDER BY day)` returns each row's own price instead of the latest price. Why? \[Ch 7\]

- A) `LAST_VALUE` ignores `ORDER BY`
- B) The default window frame ends at the current row
- C) Prices must be cast to DECIMAL
- D) `PARTITION BY` is not allowed with `LAST_VALUE`

**Answer: B.** Add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

**Q41.** Auto Loader reads a JSON file where `amount` is `"12,50"` but the schema says DECIMAL. With default settings, what happens to that value? \[Ch 8\]

- A) The stream fails
- B) The whole file is skipped
- C) The value is captured in the `_rescued_data` column
- D) It is silently converted to 12.5

**Answer: C.**

**Q42.** A team wants exactly-once streaming ingestion but only wants to pay for compute for a few minutes, twice a day. What should they use? \[Ch 8, 10\]

- A) A continuous stream with `processingTime='12 hours'`
- B) A scheduled job running the stream with `trigger(availableNow=True)`
- C) `spark.read` every 12 hours
- D) `COPY INTO` with `FORCE = true`

**Answer: B.** The checkpoint gives exactly-once semantics; the trigger stops the stream when the backlog is processed.

**Q43.** An upstream process starts running `UPDATE` statements on a Delta table that a pipeline's streaming table reads. What is the likely result? \[Ch 9\]

- A) The updates flow through automatically
- B) The streaming table update fails, because streaming sources are expected to be append-only
- C) The pipeline converts to a materialized view
- D) Nothing; streaming ignores the source table

**Answer: B.** Read the change data feed, use a materialized view, or skip change commits instead.

**Q44.** In the newer Python pipelines API, which call applies a CDC feed to a target as SCD Type 2? \[Ch 9\]

- A) `dp.merge_into(..., scd=2)`
- B) `dp.create_auto_cdc_flow(..., stored_as_scd_type=2)`
- C) `dlt.read_stream(..., history=True)`
- D) `spark.sql('APPLY SCD 2')`

**Answer: B.** Older code uses `dlt.apply_changes`.

**Q45.** A job task does `INSERT INTO silver.orders SELECT * FROM bronze_batch` and has 3 automatic retries. A network error happens after the insert committed. What is the risk? \[Ch 10\]

- A) None, retries are always safe
- B) The retry inserts the same rows again, creating duplicates
- C) The table is rolled back
- D) The job cannot retry after a commit

**Answer: B.** Retried tasks must be idempotent (use MERGE or a replace pattern).

**Q46.** In a Declarative Automation Bundle (formerly Databricks Asset Bundle), how should the `prod` target make the job run under a robot identity? \[Ch 10\]

- A) Set `mode: development`
- B) Set `run_as` to a service principal
- C) Share the job with the admins group
- D) Put a personal access token in `databricks.yml`

**Answer: B.** Never put tokens in the bundle file.

**Q47.** The `analysts` group has `SELECT` on `sales.gold.orders` but still gets a permission error. What is the most likely missing grant? \[Ch 11\]

- A) `MODIFY` on the table
- B) `USE CATALOG` on `sales` and `USE SCHEMA` on `sales.gold`
- C) `CREATE TABLE` on the schema
- D) Workspace admin rights

**Answer: B.**

**Q48.** You want every column tagged as personal data to be masked for everyone except the privacy team, across hundreds of tables, including tables created later. Which approach scales best? \[Ch 11\]

- A) One dynamic view per table
- B) Copy tables without the columns
- C) A tag-based (ABAC) policy that applies a mask to tagged columns
- D) Ask users not to query those columns

**Answer: C.** Row filters and column masks per table also work, but tag-based policies avoid repeating the setup table by table.

**Q49.** Fifty analysts start querying at 9 a.m. Each query is fast once it starts, but queries wait in a queue for minutes. What should you change on the SQL warehouse? \[Ch 12\]

- A) Increase the cluster size from Small to Large
- B) Increase the maximum number of clusters
- C) Turn off Photon
- D) Lower auto stop to 1 minute

**Answer: B.** Size helps heavy single queries; more clusters help concurrency.

**Q50.** A support chatbot must answer from product manuals that change weekly, and must show which manual each answer came from. Which approach fits best? \[Ch 13\]

- A) Fine-tune an LLM on the manuals every quarter
- B) Prompt engineering only
- C) RAG with Vector Search over the chunked manuals
- D) A classification model in AutoML

**Answer: C.** RAG uses fresh documents and can cite sources.

## Part G: 2026 exam objectives (CI/CD, troubleshooting, governance updates)

The 2026 exam guide added or renamed these topics. CI/CD and troubleshooting are 20% of the exam together.

**Q51.** You must ingest Salesforce objects into Unity Catalog incrementally, with Databricks running and maintaining the pipeline and no custom code. Which option? \[Ch 8\]

- A) Auto Loader on an export folder
- B) A Lakeflow Connect managed connector
- C) `COPY INTO` from a JDBC URL
- D) Delta Sharing

**Answer: B.** Managed connectors cover SaaS apps and databases. Standard connectors (Auto Loader, `COPY INTO`, Kafka) cover files and streams.

**Q52.** A CI system deploys a Declarative Automation Bundle that needs a database password. How should the password reach the bundle? \[Ch 10\]

- A) Write it as the default of a variable in `databricks.yml`
- B) Declare a variable and set it from an environment variable named `BUNDLE_VAR_<name>`, filled from the CI secret store
- C) Commit it in a `.env` file next to the bundle
- D) Pass it as a job parameter in plain text

**Answer: B.** Or read it at run time with `dbutils.secrets.get`. Nothing secret belongs in Git.

**Q53.** Which command should a pull request check run to catch configuration errors in a bundle without deploying anything? \[Ch 10\]

- A) `databricks bundle deploy -t prod`
- B) `databricks bundle run`
- C) `databricks bundle validate`
- D) `databricks bundle destroy`

**Answer: C.** Merging to main then runs `bundle deploy` to production.

**Q54.** An engineer wants to work on a feature branch, commit, and open a pull request from inside the workspace. Which feature (formerly called Repos)? \[Ch 1, 10\]

- A) Git folders
- B) Workspace files only
- C) Volumes
- D) Notebook revision history

**Answer: A.** Revision history is per-notebook undo, not version control.

**Q55.** An admin runs `DENY SELECT ON TABLE main.hr.salaries TO interns` on a Unity Catalog table. What happens? \[Ch 11\]

- A) Interns lose access even if a parent grant gives it
- B) The statement is not supported: SQL `DENY` works only on the legacy `hive_metastore`; in Unity Catalog you `REVOKE` or do not grant
- C) It works only for groups
- D) It masks the table

**Answer: B.** ABAC DENY policies (Beta) are the only deny mechanism in Unity Catalog.

**Q56.** Audit logs are delivered to your own storage bucket. Which statement is true? \[Ch 11\]

- A) They arrive as Parquet files once a week
- B) They arrive as JSON files, typically within about 15 minutes, and files can be overwritten by later deliveries
- C) They are immutable CSV files written in real time
- D) They are only available as a dashboard

**Answer: B.** Ingest them with Auto Loader and a checkpoint, or query `system.access.audit`.

**Q57.** A nightly job normally takes 20 minutes, but last night it took 45 and nothing failed. Where do you start? \[Ch 10, 12\]

- A) Delete and recreate the job
- B) The job's run history: compare durations, then open the slow run's task timeline to find which task grew
- C) Increase retries
- D) Run `VACUUM` on every table

**Answer: B.** Then look at that task's input size, skew, or query profile.

**Q58.** A cluster stopped starting right after someone added an init script. Where do you look first? \[Ch 2\]

- A) The SQL warehouse query history
- B) The cluster event log and init script logs
- C) Catalog Explorer lineage
- D) `DESCRIBE HISTORY` on a table

**Answer: B.** Fix or remove the script. Other causes: cloud capacity or quota, a blocking cluster policy, network permissions.

**Q59.** A notebook crashes with a driver out-of-memory error on `pdf = big_df.toPandas()`. Best fix? \[Ch 2, 4\]

- A) Add more workers
- B) Avoid pulling big data to the driver: aggregate or filter first, or write the result to a table
- C) Raise `spark.sql.shuffle.partitions`
- D) Use `cache()` before `toPandas()`

**Answer: B.** Workers do not help; `toPandas()` and `collect()` load everything into the driver.

**Q60.** Code that worked yesterday now fails with a version error from a library installed with `%pip install pandas` (no version). Most likely cause and fix? \[Ch 2\]

- A) The table was vacuumed; restore it
- B) An unpinned library version changed and conflicts; pin the version (`%pip install pandas==2.2.2`)
- C) Photon is off; turn it on
- D) The schema changed; use `mergeSchema`

**Answer: B.** Prefer notebook-scoped `%pip` with pinned versions, and an LTS runtime.

**Scoring guide (60 questions):** 51 or more correct is exam-ready for these topics. 42 to 50: review the chapters you missed and their Level-up blocks. Below 42: redo the labs for those weeks, then retake.

---

← Previous: [Chapter 25: Capstone projects 2 and 3](../projects/capstones-2-and-3.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 24: Professional-style practice exam](professional-practice-exam.md) →
