# Chapter 15: Master cheat sheet

> **Level:** Cheat sheets  
> **Time:** Review  
> **Before this:** Level 2

Print this chapter or copy it into your own notes. Review it daily in the last week before the exam.

## 15.1 Keyword radar: if you see X, think Y

| If the question says... | Think... |
| --- | --- |
| Incrementally ingest new files, millions of files | Auto Loader (`cloudFiles`) |
| Simple, idempotent load of new files | `COPY INTO` |
| Process all new data then stop | `trigger(availableNow=True)` |
| Update or insert in one step | `MERGE INTO` |
| Undo a mistake, query an old version | Time travel, `RESTORE`, `DESCRIBE HISTORY` |
| Many small files, slow reads | `OPTIMIZE` |
| Free storage from old files | `VACUUM` (default 7 days) |
| New table, filter on certain columns | Liquid clustering (`CLUSTER BY`) |
| Fast test copy of a table | Shallow clone |
| Row-level changes downstream | Change Data Feed |
| Who can access what | Unity Catalog, `GRANT` |
| Hide columns or rows from some users | Column mask, row filter, dynamic view |
| Query another database without copying | Lakehouse Federation |
| Share data with another organization | Delta Sharing |
| Data quality rules in a pipeline | Expectations |
| Keep history of changes | SCD Type 2, AUTO CDC / APPLY CHANGES |
| Rerun only failed tasks | Repair run |
| Start when files land | File arrival trigger |
| Deploy the same project to dev and prod | Asset Bundles |
| Store passwords | Secret scope, `dbutils.secrets` |
| Reuse functions from another notebook | `%run` |
| Child notebook with parameters and a return value | `dbutils.notebook.run` |
| Skewed data, one slow task | AQE, broadcast, salting |
| Raw files that are not tables | Unity Catalog volume |

## 15.2 Numbers and defaults to remember

| Fact | Value |
| --- | --- |
| Delta checkpoint frequency | Every 10 commits |
| `VACUUM` default retention | 7 days (168 hours) |
| Log retention default | 30 days |
| Columns with min/max statistics by default | First 32 |
| Default shuffle partitions | 200 |
| Free Edition table limit (per the migration guide) | 500 tables |
| Associate exam format (verify on the exam page) | About 45 multiple-choice questions, 90 minutes |
| Time per question on exam day | About 2 minutes |

## 15.3 One-line definitions

- **Lakehouse:** lake storage with warehouse reliability and governance.
- **Delta Lake:** Parquet files plus a transaction log, giving ACID and history.
- **Unity Catalog:** the single governance layer: permissions, lineage, audit, sharing.
- **Medallion:** Bronze raw, Silver clean, Gold business-ready.
- **Auto Loader:** incremental file ingestion with schema handling, built on streaming.
- **Checkpoint:** saved streaming progress. Never delete it.
- **Expectation:** a data quality rule inside a pipeline (warn, drop, or fail).
- **Idempotent:** safe to run twice with the same result.
- **Photon:** vectorized engine that speeds up SQL and DataFrame work.
- **DBU:** the unit Databricks uses to price compute usage.

## 15.4 Commands at a glance

| Task | Command |
| --- | --- |
| List versions | `DESCRIBE HISTORY t` |
| Read an old version | `SELECT * FROM t VERSION AS OF 3` |
| Roll back | `RESTORE TABLE t TO VERSION AS OF 3` |
| Compact files | `OPTIMIZE t` |
| Remove old files | `VACUUM t` (preview with `DRY RUN`) |
| Table details | `DESCRIBE DETAIL t`, `DESCRIBE EXTENDED t` |
| Upsert | `MERGE INTO t USING s ON ... WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *` |
| Load new files | `COPY INTO t FROM 'path' FILEFORMAT = JSON` |
| Grant read access | `GRANT SELECT ON TABLE c.s.t TO group_name` |
| See permissions | `SHOW GRANTS ON TABLE c.s.t` |
| Change tracking | `ALTER TABLE t SET TBLPROPERTIES (delta.enableChangeDataFeed = true)` |
| Read changes | `SELECT * FROM table_changes('t', 5, 8)` |
| Clone | `CREATE TABLE x SHALLOW CLONE t` |

## 15.5 Name changes (older material vs current)

| Older name | Current name |
| --- | --- |
| Delta Live Tables (DLT) | Lakeflow Spark Declarative Pipelines |
| Workflows and Jobs | Lakeflow Jobs |
| `APPLY CHANGES INTO` | AUTO CDC |
| `CREATE LIVE TABLE` | `CREATE MATERIALIZED VIEW` |
| `CREATE STREAMING LIVE TABLE` | `CREATE STREAMING TABLE` |
| `import dlt` | `from pyspark import pipelines as dp` |
| Repos | Git folders |
| Shared access mode | Standard access mode |
| Single user access mode | Dedicated access mode |
| Delta cache | Disk cache |
| Community Edition | Free Edition |
| Model registry stages (Staging, Production) | Model aliases in Unity Catalog |
| DBFS mounts | Unity Catalog volumes and external locations |

## 15.6 Final week checklist

- [ ] Re-read the official Exam Guide and tick every bullet you can explain aloud.
- [ ] Retake Chapter 14 with a clean sheet. Target 51 of 60 or better.
- [ ] Rebuild the Coffee Shop capstone from memory.
- [ ] Re-read the takeaway notes of Chapters 6, 8, 9, and 11 (the heaviest topics).
- [ ] Review Section 15.1 and 15.5 each morning.
- [ ] Run the exam system check, confirm your ID and booking time.
- [ ] Sleep well the night before. Skim the cheat sheet only.

## 15.7 How to keep using this guide

Treat it as a living document. Add your own notes under each chapter, comment on anything unclear, and tell me where you got stuck. Updating it as the product changes is part of mastering it.

---

← Previous: [Chapter 24: Professional-style practice exam](../exams/professional-practice-exam.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 26: Advanced cheat sheet](advanced-cheat-sheet.md) →
