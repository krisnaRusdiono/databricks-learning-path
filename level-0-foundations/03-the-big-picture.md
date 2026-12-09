# The big picture

> **Level:** Level 0: Foundations  
> **Time:** 1 h  
> **Before this:** Module 0-02
>
> **You will be able to:**
> - Explain the lakehouse in one paragraph
> - Name the main building blocks of Databricks

**Analogy: Databricks is a professional restaurant kitchen.**

- **Cloud storage** is the pantry. Raw ingredients (files) sit here.
- **Delta Lake** is organized shelves with an inventory book. Files become reliable tables with history.
- **Spark and compute** are the kitchen staff. They do the heavy work, and you can hire more staff when busy.
- **Unity Catalog** is the manager with the keys. They decide who can enter which room and keep a record of everything.
- **Notebooks, Jobs, Pipelines** are the recipes and the schedule.
- **SQL Warehouse and dashboards** are the serving counter where analysts get finished dishes.

**The picture:**

```
 DATA SOURCES               THE LAKEHOUSE                       CONSUMERS
 (files, databases,   -->   Ingest -> Bronze -> Silver -> Gold  -->  Dashboards
  streams, APIs)            [Spark compute]  [Delta tables]          ML models
                            [Unity Catalog governs everything]       Apps, SQL
                            [Cloud object storage underneath]
```

**The Medallion architecture** (you will see it everywhere):

- **Bronze**: raw data, exactly as it arrived. Never throw anything away.
- **Silver**: cleaned and validated data (duplicates removed, types fixed).
- **Gold**: business-ready summaries (daily revenue, customers per city).

**Why Lakehouse?** Old way: a data lake (cheap, messy, any file) plus a separate data warehouse (clean, fast SQL, expensive), with copying between them. Lakehouse: one place that is cheap like a lake and reliable like a warehouse.

**Vocabulary you must own:**

- **Workspace**: your Databricks website environment.
- **Notebook**: a document mixing code, text, and results, made of cells.
- **Compute**: the machines that run your code (serverless, clusters, SQL warehouses).
- **Three-level name**: `catalog.schema.table`, like Building.Floor.Room.

---

← Previous: [Setup your workspace](02-setup.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 1: The Databricks platform and architecture](../level-1-explorer/ch01-platform-architecture.md) →
