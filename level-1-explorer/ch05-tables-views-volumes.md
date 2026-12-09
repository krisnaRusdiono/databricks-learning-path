# Chapter 5: Data objects: tables, views, and volumes

> **Level:** Level 1: Explorer  
> **Time:** 4 h  
> **Before this:** ch04
>
> **You will be able to:**
> - Compare managed vs external tables
> - Choose between view, temp view, MV and table
> - Store files in Unity Catalog volumes

## 5.1 The three-level namespace

Every data object is addressed as `catalog.schema.object`. Think of a building (catalog), a floor (schema), and a room (table).

```
  SELECT * FROM  sales . reporting . daily_revenue
                 ^catalog ^schema    ^table

  USE CATALOG sales;          -- set the default catalog for this session
  USE SCHEMA reporting;       -- set the default schema
  SELECT * FROM daily_revenue;   -- now the short name works
```

The older **Hive metastore** appears in Unity Catalog as a catalog named `hive_metastore`. It is legacy: it has no fine-grained governance. Use Unity Catalog for all new work.

## 5.2 Table types

| Type | Who owns the data files | What `DROP TABLE` does | Typical use |
| --- | --- | --- | --- |
| Managed table | Unity Catalog, in its managed storage location | Deletes metadata **and** data (recoverable for about 7 days with `UNDROP`) | Default choice. Simple and fully governed |
| External table | You, in an external location you registered | Deletes metadata only. Files stay | Data shared with other tools, or data that must outlive the table |
| Foreign table | An outside system (PostgreSQL, Snowflake, SQL Server...) through Lakehouse Federation | Removes only the Databricks link | Query other databases without copying |
| Streaming table | Created and refreshed by a pipeline | Managed through the pipeline | Incremental ingestion (see Chapter 9) |
| Materialized view | Created by a pipeline or SQL warehouse | Managed through its definition | Precomputed aggregates |

**How to tell managed from external:** run `DESCRIBE EXTENDED table_name` and read the *Type* row.

```
-- Managed: no LOCATION clause
CREATE TABLE sales.reporting.orders_managed (id INT, amount DOUBLE);

-- External: you supply LOCATION
CREATE TABLE sales.reporting.orders_external (id INT, amount DOUBLE)
LOCATION 's3://my-bucket/orders/';
```

## 5.3 View types

A view stores a **query**, not data. Each time you read it, the query runs.

| View type | Lifetime and visibility | Stored in catalog? | Example |
| --- | --- | --- | --- |
| Standard (persistent) view | Permanent, visible to anyone with permission | Yes | `CREATE VIEW v AS SELECT ...` |
| Temporary view | Only for the current session or notebook | No | `CREATE TEMP VIEW v AS ...` |
| Global temporary view | Visible to all notebooks on the same cluster until it restarts, in schema `global_temp` | No | `CREATE GLOBAL TEMP VIEW v AS ...` then `SELECT * FROM global_temp.v` |
| Materialized view | Permanent, **stores the result** and refreshes it | Yes | `CREATE MATERIALIZED VIEW mv AS ...` |
| Dynamic view | Permanent view that hides rows or columns by user or group | Yes | Uses functions such as `is_account_group_member()` |

**Dynamic view example:** only the `hr` group sees salaries.

```
CREATE VIEW hr.public.employees_safe AS
SELECT
  name,
  CASE WHEN is_account_group_member('hr') THEN salary ELSE NULL END AS salary
FROM hr.private.employees;
```

Modern Unity Catalog also offers **row filters** and **column masks** directly on tables, which are often simpler than dynamic views (see Chapter 11).

## 5.4 Creating and loading tables: the statements

| Statement | What it does | Notes |
| --- | --- | --- |
| `CREATE TABLE t (cols)` | Creates an empty table | You define the schema |
| `CREATE TABLE t AS SELECT ...` (CTAS) | Creates a table from a query result | Schema comes from the query |
| `CREATE OR REPLACE TABLE t AS SELECT ...` | Replaces the table fully, **can change the schema** | Keeps history in Delta, so you can still time travel |
| `INSERT INTO t SELECT ...` | Adds rows | Running twice adds duplicates (not idempotent) |
| `INSERT OVERWRITE t SELECT ...` | Replaces all data, **schema must match** | Safer for strict schemas |
| `INSERT INTO t REPLACE WHERE cond SELECT ...` | Replaces only rows matching a condition | Selective overwrite |
| `MERGE INTO t USING s ON ...` | Upsert: update, insert, delete in one statement | See Chapter 6 |
| `COPY INTO t FROM path` | Loads new files only, **idempotent** | See Chapter 8 |

**Exam favorite: `CREATE OR REPLACE TABLE` vs `INSERT OVERWRITE`.** Both replace data. The first can change the table's schema. The second cannot, and fails if the new data does not fit.

## 5.5 Volumes

A **volume** is a governed location for *files* (any format: CSV, JSON, images, PDFs, models). Its path looks like `/Volumes/catalog/schema/volume_name/file`.

| Volume type | Where files live | Dropping the volume |
| --- | --- | --- |
| Managed volume | Unity Catalog's managed storage | Deletes the files |
| External volume | An external location you control | Keeps the files |

```
CREATE VOLUME IF NOT EXISTS workspace.default.landing;
LIST '/Volumes/workspace/default/landing/';
```

**Tables hold structured, queryable rows. Volumes hold files.** Use a volume as the landing zone for raw files before Auto Loader ingests them into Bronze tables.

## 5.6 Other securable objects

- **Functions:** SQL or Python user-defined functions stored and governed in Unity Catalog.
- **Registered models:** ML models versioned in Unity Catalog.
- **Connections:** saved credentials for foreign systems (Lakehouse Federation).
- **Storage credentials and external locations:** how Unity Catalog safely reaches your cloud storage (Chapter 11).

## 5.7 Looking around: metadata commands

| Command | Shows |
| --- | --- |
| `SHOW CATALOGS`, `SHOW SCHEMAS`, `SHOW TABLES` | Lists of objects |
| `DESCRIBE TABLE t` | Columns and types |
| `DESCRIBE EXTENDED t` | Columns plus type (managed or external), location, owner, properties |
| `DESCRIBE DETAIL t` | Delta details: format, location, number of files, size |
| `DESCRIBE HISTORY t` | Delta change history (Chapter 6) |
| `SELECT * FROM system.information_schema.tables` | Catalog metadata through SQL |

## 5.8 Level up: examples, comparisons, and traps

**Worked example: the life of a managed vs an external table.**

```
CREATE TABLE workspace.default.t_managed AS SELECT 1 AS id;
DESCRIBE EXTENDED workspace.default.t_managed;     -- Type: MANAGED

DROP TABLE workspace.default.t_managed;            -- data is marked for deletion
SHOW TABLES DROPPED IN workspace.default;          -- the dropped table is listed
UNDROP TABLE workspace.default.t_managed;          -- back again (within the retention window)
```

For an external table, `DROP TABLE` only removes the catalog entry. Recreate it with the same `LOCATION` and the data reappears, because the files never moved.

**Decision guide: which object should I create?**

```
  Do you need to store files (CSV, images, PDFs)?  --yes-->  VOLUME
        | no
  Must the result be precomputed for speed?        --yes-->  Does it ingest a growing source row by row?
        | no                                                    yes --> STREAMING TABLE
        |                                                       no  --> MATERIALIZED VIEW
  Is it a reusable query over existing tables?     --yes-->  VIEW (dynamic view if access depends on the user)
        | no
  Needed only in this notebook session?            --yes-->  TEMP VIEW
        | no
  Default                                          ------->  MANAGED TABLE
```

**Comparison: views vs tables in cost and freshness.**

| Object | Storage cost | Read speed | Freshness |
| --- | --- | --- | --- |
| View | None | Recomputed every read | Always current |
| Materialized view | Stores results | Fast | As fresh as the last refresh |
| Table (CTAS) | Stores results | Fast | Stale until you rebuild it |
| Streaming table | Stores results | Fast | Updated on each pipeline run |

**Common traps:**

- A temp view does **not** copy data. If the underlying table changes, the temp view shows the change.
- `CREATE OR REPLACE VIEW` does not check data quality; a broken source query only fails when someone reads the view.
- Global temp views must be read with the `global_temp.` prefix.
- `hive_metastore` tables are not governed by Unity Catalog's fine-grained controls. Migrate them for new work.

**Drill questions:**

1. *You dropped a managed table 2 days ago by mistake. Which command may recover it?* `UNDROP TABLE`.
2. *A dashboard query over a huge join is slow and can be an hour stale. Which object?* Materialized view.
3. *You must store 10,000 PDF contracts. Table or volume?* Volume.
4. *Does a temp view store a snapshot of the data?* No, it stores the query.

## Takeaway notes: Chapter 5

- Names are `catalog.schema.object`. `USE CATALOG` and `USE SCHEMA` set defaults.
- Managed table: drop deletes data. External table: drop deletes only metadata.
- A view is a saved query. A materialized view stores results. Temp views vanish with the session.
- `CREATE OR REPLACE TABLE` can change schema, `INSERT OVERWRITE` cannot.
- `INSERT INTO` is not idempotent. `COPY INTO` and `MERGE` can be.
- Volumes are for files, tables are for rows.
- `DESCRIBE EXTENDED` tells you whether a table is managed or external.

## Self-test: Chapter 5

1. *You drop an external table. What happens to the files?* They remain.
2. *Which view type is visible to every notebook on one cluster?* Global temporary view.
3. *Which statement can change a table's schema while replacing data?* `CREATE OR REPLACE TABLE`.
4. *Where do raw CSV files belong?* A Unity Catalog volume.

---

← Previous: [Chapter 4: Apache Spark fundamentals](ch04-spark-fundamentals.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 6: Delta Lake deep dive](../level-2-associate/ch06-delta-lake.md) →
