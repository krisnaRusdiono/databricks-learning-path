# The 8-week study plan

> **Level:** Start here  
> **Time:** Reference for 8 weeks  
> **Before this:** Module 00-01
>
> **You will be able to:**
> - Map each week to the chapter modules
> - Plan labs for each week

## Week 1: Platform and Spark basics

**Goal:** understand what Databricks is and how Spark thinks.

**Learn:**

- Lakehouse vs data lake vs data warehouse.
- Tour of the workspace. Notebooks and magic commands: `%sql`, `%python`, `%md`.
- Compute types: serverless, all-purpose clusters, job clusters, SQL warehouses.
- Spark idea: one **driver** (the boss) and many **workers** (the staff) splitting the work.
- **Lazy evaluation.** Analogy: writing a shopping list vs actually shopping. *Transformations* (filter, select, join) only add to the list. *Actions* (count, show, display, write) go shopping, and only then does Spark really work.

**Lab:**

```
df = spark.range(1, 1000001)          # 1 million numbers
evens = df.filter('id % 2 = 0')       # transformation: nothing runs yet
print(evens.count())                  # action: Spark does the work now
```

**Check yourself:** Why did the second line run instantly? (Because it is lazy: it only recorded the plan.)

## Week 2: SQL and Python on Databricks

**Goal:** read and write data with both languages.

**Learn:**

- Spark SQL basics, `CREATE TABLE AS SELECT` (CTAS), temp views vs views vs tables.
- Reading files: `spark.read` and the SQL `read_files()` function.
- DataFrame API as the Python twin of SQL.

**Lab:** the same question in both languages. Databricks workspaces usually include a `samples` catalog with practice data.

```
%sql
SELECT pickup_zip, COUNT(*) AS trips, ROUND(AVG(fare_amount), 2) AS avg_fare
FROM samples.nyctaxi.trips
GROUP BY pickup_zip
ORDER BY trips DESC
LIMIT 10
```

```
from pyspark.sql import functions as F

result = (spark.table('samples.nyctaxi.trips')
    .groupBy('pickup_zip')
    .agg(F.count('*').alias('trips'),
         F.round(F.avg('fare_amount'), 2).alias('avg_fare'))
    .orderBy(F.desc('trips'))
    .limit(10))
display(result)
```

**Check yourself:** Can you translate any simple SQL query into PySpark and back? The exam shows both styles.

## Week 3: Delta Lake (the heart of Databricks)

**Goal:** understand why Delta tables are special.

**Concept:** a Delta table is just Parquet files plus a **transaction log** (a folder called `_delta_log`). Analogy: a bank ledger. Every change is written as a new line, so you can see history and undo mistakes.

**ACID in plain words:**

- **Atomic**: a change fully happens or not at all.
- **Consistent**: data never ends in a broken state.
- **Isolated**: two people working at once do not corrupt each other.
- **Durable**: once saved, it stays saved.

**Learn:** time travel, schema enforcement (rejects data that does not fit) and schema evolution (allows new columns on purpose), `UPDATE`, `DELETE`, `MERGE`, `OPTIMIZE`, `VACUUM`, `DESCRIBE HISTORY`, `DESCRIBE DETAIL`, `CLONE` (shallow vs deep), managed vs external tables.

**Lab** (replace `workspace.default` with your own catalog.schema if different):

```
CREATE TABLE IF NOT EXISTS workspace.default.customers (id INT, name STRING, city STRING);
INSERT INTO workspace.default.customers VALUES (1, 'Ana', 'Jakarta'), (2, 'Budi', 'Bandung');
UPDATE workspace.default.customers SET city = 'Surabaya' WHERE id = 2;

DESCRIBE HISTORY workspace.default.customers;                       -- see versions 0, 1, 2
SELECT * FROM workspace.default.customers VERSION AS OF 1;          -- Budi is back in Bandung
RESTORE TABLE workspace.default.customers TO VERSION AS OF 1;       -- undo the update
```

**MERGE (upsert)**: update existing rows and insert new ones in one command:

```
MERGE INTO customers AS t
USING customer_updates AS s
  ON t.id = s.id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;
```

**Maintenance:**

```
OPTIMIZE customers;      -- compacts many small files into fewer big ones (faster reads)
VACUUM customers;        -- permanently deletes old unused files (default keeps 7 days)
```

**Exam favorite:** after `VACUUM` removes old files, you can no longer time travel to versions that depended on them.

## Week 4: Transforming data (ELT)

**Goal:** clean and reshape messy real-world data.

**Learn:**

- Joins, aggregations, window functions.
- Cleaning: removing duplicates, handling nulls, casting types.
- Nested JSON: dot notation to reach inside, and `explode` to turn an array into rows.
- Higher-order functions on arrays (`FILTER`, `TRANSFORM`), `PIVOT`.
- Built-in functions vs UDFs (user-defined functions). Built-ins are faster, so prefer them.

**Example:** an order has an array of items. `explode` gives one row per item.

```
SELECT order_id, explode(items) AS item
FROM orders_raw;
```

**Lab:** download any small messy CSV (for example a public sales dataset), load it, and write a query that removes duplicates, fixes types, and handles nulls. Save the result as a Silver table.

## Week 5: Incremental ingestion and streaming

**Goal:** load only new data, never reprocess old data.

**Analogy:** a mailbox. A clerk opens only new letters and keeps a list of letters already opened (the **checkpoint**), so nothing is processed twice.

**Learn:**

- Batch vs streaming. **Structured Streaming** treats a stream as a table that keeps growing.
- **Auto Loader** (`cloudFiles`): detects new files in a folder automatically. Scales to huge numbers of files.
- **COPY INTO**: simpler SQL command that also skips files already loaded. Good for smaller, simpler cases.
- Triggers: continuous vs `availableNow` (process everything new, then stop).

**Lab (Auto Loader):**

```
(spark.readStream
   .format('cloudFiles')
   .option('cloudFiles.format', 'json')
   .option('cloudFiles.schemaLocation', '/Volumes/workspace/default/demo/_schema')
   .load('/Volumes/workspace/default/demo/landing')
 .writeStream
   .option('checkpointLocation', '/Volumes/workspace/default/demo/_checkpoint')
   .trigger(availableNow=True)
   .toTable('workspace.default.bronze_orders'))
```

Drop a JSON file into the landing folder, run it, then drop a second file and run it again. Only the new file is processed.

**Exam hint:** the phrase *incrementally ingest new files* usually points to Auto Loader.

## Week 6: Declarative pipelines and Jobs

**Goal:** automate and productionize.

**Declarative pipelines** (formerly called **Delta Live Tables**, now part of **Lakeflow Spark Declarative Pipelines**): you *declare what* each table should be, and Databricks figures out *how* and in what order. Key ideas:

- **Streaming table**: processes new data incrementally.
- **Materialized view**: precomputed result that Databricks keeps up to date.
- **Expectations**: built-in data quality rules.

```
CREATE OR REFRESH STREAMING TABLE bronze_orders
AS SELECT * FROM STREAM read_files('/Volumes/workspace/default/demo/landing', format => 'json');

CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT valid_id EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW
)
AS SELECT * FROM STREAM bronze_orders;

CREATE OR REFRESH MATERIALIZED VIEW gold_daily_sales
AS SELECT order_date, SUM(amount) AS revenue FROM silver_orders GROUP BY order_date;
```

**Heads-up:** older material and some exam questions use the older syntax (`CREATE LIVE TABLE`, `STREAMING LIVE TABLE`, `LIVE.table_name`). Learn both, because they mean the same thing.

**Jobs** (formerly **Workflows**, now **Lakeflow Jobs**): schedule and orchestrate. Learn tasks (notebook, SQL query, dashboard, pipeline), dependencies (task B runs after task A), retries, parameters, control flow (if/else conditions, for-each loops), and triggers: scheduled, file arrival, and table update.

**CI/CD (10% of the exam):** Git folders (formerly Repos: branch, commit, push, pull request from the workspace) and **Declarative Automation Bundles** (formerly Databricks Asset Bundles): one `databricks.yml` that deploys the same jobs and pipelines to dev, test and prod targets, with variables and overrides, using `databricks bundle validate` and `databricks bundle deploy`.

```
   Task 1: Ingest  -->  Task 2: Clean  -->  Task 3: Build Gold  -->  Task 4: Refresh dashboard
   (runs daily at 6 AM, retries twice on failure)
```

## Week 7: Governance and security (Unity Catalog)

**Goal:** control who sees what.

**Hierarchy** (memorize this picture):

```
 Metastore
  +-- Catalog            (like a building)
       +-- Schema        (like a floor)
            +-- Table / View / Volume / Function / Model   (like rooms)
```

**Learn:**

- Privileges with `GRANT` and `REVOKE`, and why you grant to **groups**, not individuals.
- To read a table you need `USE CATALOG` on the catalog, `USE SCHEMA` on the schema, **and** `SELECT` on the table. Missing any one of the three means no access. This is a classic exam trap.
- **Managed vs external** tables. Dropping a managed table deletes the data. Dropping an external table keeps the files.
- **Volumes**: governed storage for non-table files (CSV, images, PDFs).
- Lineage and audit logs. **Delta Sharing** for sharing data outside your organization.

```
GRANT USE CATALOG ON CATALOG sales TO `analysts`;
GRANT USE SCHEMA ON SCHEMA sales.reporting TO `analysts`;
GRANT SELECT ON TABLE sales.reporting.gold_daily_sales TO `analysts`;
```

## Week 8: Review and mock exams

- **Troubleshooting, monitoring, and optimization (10% of the exam):** compare run times in the Jobs run history, read task graphs to spot upstream failures, find skew, shuffle and disk spill in the Spark UI, and know Liquid Clustering and predictive optimization. Diagnose cluster startup failures, library conflicts and out-of-memory errors.
- Re-read the official Exam Guide topic by topic. Mark each as green (confident), yellow (shaky), or red (lost).
- Do the official sample questions and reputable practice exams, then **study every wrong answer until you can explain why the right one is right.**
- Rebuild your capstone project (next section) from memory.
- Book the exam only when you reliably score well above the passing mark on practice tests.

---

← Previous: [Choose your certification](02-choose-your-certification.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Study habits, mistakes, and exam strategy](04-study-habits-and-exam-strategy.md) →
