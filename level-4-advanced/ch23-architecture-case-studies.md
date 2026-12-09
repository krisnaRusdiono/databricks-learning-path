# Chapter 23: Architecture case studies and big comparisons

> **Level:** Level 4: Advanced / Professional  
> **Time:** 5 h  
> **Before this:** ch16 to ch22
>
> **You will be able to:**
> - Design end-to-end architectures for real scenarios
> - Justify trade-offs with comparisons

## 23.1 How to approach a design question

```
1. Sources:      what, how much, how often, batch or change feed?
2. Latency:      how fresh must results be? (hours, minutes, seconds)
3. Consumers:    dashboards, ML, APIs, partners?
4. Constraints:  privacy, regions, budget, team skills
5. Design:       ingestion -> Bronze -> Silver -> Gold -> serving, plus governance and operations
6. Trade-offs:   say what you chose and what you gave up
```

## 23.2 Case study A: retail POS analytics

**Requirements:** 2,000 stores send transaction files every 15 minutes. Regional managers want dashboards fresh within 1 hour. Finance wants exact daily totals. Card numbers must never reach analysts.

| Layer | Design |
| --- | --- |
| Ingestion | Files land in a volume; Auto Loader into Bronze, `availableNow` every 30 minutes |
| Bronze | Raw rows plus `_metadata.file_path` and ingest time; card number **hashed or dropped here** |
| Silver | Typed, deduplicated on transaction ID with `dropDuplicatesWithinWatermark` or MERGE |
| Gold | Hourly store revenue (materialized view), daily finance totals recomputed with a 3-day lookback |
| Serving | AI/BI dashboards on a serverless SQL warehouse; row filter by region |
| Operations | Freshness alert if Silver is more than 2 hours stale; cost tag `team=retail` |

**Trade-off:** `availableNow` every 30 minutes instead of continuous streaming meets the 1-hour need at a fraction of the cost.

## 23.3 Case study B: IoT sensor monitoring

**Requirements:** 50,000 machines send readings to Kafka every second. Alerts within 1 minute when temperature rises fast. Engineers want 2 years of history.

| Layer | Design |
| --- | --- |
| Ingestion | Structured Streaming from Kafka, continuous micro-batches, `maxOffsetsPerTrigger` |
| Bronze | Raw payload, partition and offset kept for replay |
| Silver | Parsed readings, watermark of 10 minutes, 1-minute windows per machine |
| Alerting | A stream comparing the current window with the previous one; writes alerts to a table, notifies a webhook |
| History | Gold daily aggregates per machine; Silver kept 90 days at full detail, older data aggregated |
| State | RocksDB state store |

**Trade-off:** always-on compute is justified by the 1-minute requirement. Full-detail retention is limited to control storage.

## 23.4 Case study C: CDC from an operational database

**Requirements:** replicate a PostgreSQL customers and orders database into the lakehouse, keep full customer history, under 15 minutes delay.

| Layer | Design |
| --- | --- |
| Ingestion | Lakeflow Connect (or a CDC tool writing to Kafka or files) |
| Silver | Declarative pipeline with AUTO CDC: customers as SCD Type 2, orders as SCD Type 1, `SEQUENCE BY` the source log position |
| Gold | Customer 360 view joining current customer rows with order metrics |
| Governance | Email and phone masked by tag-based policy |

**Trade-off:** AUTO CDC removes the hand-written SCD2 MERGE (Chapter 19), at the cost of tying the logic to declarative pipelines.

## 23.5 Case study D: a RAG assistant on internal documents

| Step | Design |
| --- | --- |
| Ingest | PDFs and HTML in a volume; parse to text in a job (AI functions or a parsing library) |
| Chunk | Split into chunks of a few hundred tokens with overlap; store in a Delta table with source and page |
| Index | Vector Search index synced from the chunk table (change data feed on) |
| Serve | An agent or chain that retrieves top chunks and calls a foundation model; deployed to a serving endpoint |
| Govern | Index built only from documents the audience may see, or filter by permissions at query time |
| Evaluate | A test set of questions with expected answers; MLflow evaluation and tracing |

## 23.6 Comparisons to know cold

**Lambda vs Kappa vs medallion with incremental processing:**

| | Lambda | Kappa | Lakehouse incremental |
| --- | --- | --- | --- |
| Paths | Separate batch and speed layers | Streaming only | One codebase, run as stream or `availableNow` |
| Complexity | High (two implementations) | Medium | Lower |
| Reprocessing | Batch layer | Replay the log | Full refresh or replay from Bronze |

**Delta Lake vs Apache Iceberg vs Apache Hudi (simplified):**

| | Delta Lake | Iceberg | Hudi |
| --- | --- | --- | --- |
| Origin | Databricks, Linux Foundation project | Netflix, Apache project | Uber, Apache project |
| Strength | Deep Databricks integration, performance features | Broad engine support, hidden partitioning | Upsert-heavy, record-level indexing |
| Interop on Databricks | Native | UniForm, Unity Catalog managed Iceberg tables | UniForm (read) |

**Copy data vs query in place:**

| | Ingest (copy) | Lakehouse Federation | Delta Sharing |
| --- | --- | --- | --- |
| Data moves | Yes | No, query runs against the source | No copy needed by the recipient |
| Performance | Best | Depends on source | Good |
| Use when | Regular, heavy use | Occasional queries, migration period | Data owned by another organization |

## Takeaway notes: Chapter 23

- Start every design with sources, latency, consumers, and constraints.
- Choose the cheapest freshness that meets the requirement (`availableNow` is often enough).
- Remove or hash sensitive data as early as possible.
- AUTO CDC is the shortest path for database replication with history.
- RAG quality depends on parsing, chunking, and retrieval, and on governance of the source documents.
- Always state the trade-off you made.

## Self-test: Chapter 23

1. Dashboards must be fresh within 1 hour. Continuous streaming or `availableNow` every 30 minutes? *(`availableNow`, unless another requirement needs lower latency.)*
2. Where should card numbers be removed? *(As early as possible, at Bronze.)*
3. Which feature keeps a Vector Search index in sync with a Delta table? *(A Delta Sync index using the change data feed.)*
4. Lambda vs lakehouse incremental: main difference? *(Lambda has two code paths; incremental uses one.)*
5. When is Lakehouse Federation better than ingestion? *(Occasional queries or during a migration, when copying is not worth it.)*

---

← Previous: [Chapter 22: Cost management and platform operations](ch22-cost-and-operations.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Capstone 1: Coffee Shop Pipeline](../projects/capstone-1-coffee-shop-pipeline.md) →
