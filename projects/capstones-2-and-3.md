# Chapter 25: Capstone projects 2 and 3

> **Level:** Projects  
> **Time:** 15-25 h  
> **Before this:** Level 4
>
> **You will be able to:**
> - Build a production-grade streaming and CDC project
> - Apply tests, CI/CD, governance and cost control

Capstone 1 (the Coffee Shop Pipeline in Part 1) proves the Associate level. These two prove Levels 3 and 4. Use Free Edition where possible; some features (multiple workspaces, service principals, system tables) may need a trial or company workspace. If a feature is missing, write down how you *would* do it. That still counts.

## 25.1 Capstone 2: Coffee Chain at Scale (Level 3)

**Story:** the coffee shop is now a chain of 200 stores. Data is bigger, arrives late, and two teams write to the same tables.

**Build:**

1. **Generate data.** A notebook that writes JSON files for 200 stores and about 5 million orders, with:
   - 5% duplicate orders, 1% invalid amounts, and some events up to 2 days late.
   - One "mega store" with 30% of all orders (skew).
   - A customer change feed with address changes and deletes, out of order.
2. **Bronze:** Auto Loader with `schemaHints`, `_rescued_data`, `_metadata.file_path`, `availableNow`.
3. **Silver:**
   - Orders deduplicated with `dropDuplicatesWithinWatermark`; invalid rows to a quarantine table.
   - Customers as SCD Type 2 using **both** AUTO CDC in a pipeline **and** your own MERGE (Chapter 19). Compare results.
4. **Gold:** a star schema (`fact_sales`, `dim_store`, `dim_customer`, `dim_date`) with identity keys, and a daily revenue table rebuilt with a 3-day lookback using `replaceWhere`.
5. **Performance:** run a join of orders with customers on purpose without fixes. Record time and Spark UI evidence of skew. Fix it. Record the improvement.
6. **Concurrency:** run two MERGE jobs at once on the same table. Reproduce a conflict, then fix it with a more selective condition.
7. **Streaming fan-out:** one stream writing to two tables with `txnAppId` and `txnVersion`. Kill it mid-run and prove no duplicates appear.

**Acceptance criteria:**

- [ ] Re-running any step does not create duplicates.
- [ ] Late events within 2 days appear in Gold after the next run.
- [ ] Quarantine table row count matches the invalid rows you generated.
- [ ] Both SCD2 implementations produce the same current rows and the same number of history rows.
- [ ] Before and after Spark UI screenshots or numbers for the skew fix.
- [ ] A one-page write-up: what broke, why, how you fixed it.

## 25.2 Capstone 3: Production Platform (Level 4)

**Story:** the chain's data team now has three groups (engineering, analytics, finance) and a CFO who wants to know what the platform costs.

**Build:**

1. **Repository:** move Capstone 2 into a project with `src/`, `tests/`, `resources/`, and `databricks.yml` (Chapter 20 layout).
2. **Tests:** at least 10 pytest unit tests on transformations, plus one integration test job that runs the pipeline on a small sample and checks row counts.
3. **Bundle:** `dev` and `prod` targets, catalog chosen by variable, prod `run_as` a service principal, schedules, and failure notifications.
4. **CI/CD:** a GitHub Actions workflow: tests on pull request; deploy to dev (or staging) on merge; deploy to prod after manual approval.
5. **Governance:**
   - Catalogs per environment; analysts read only Gold.
   - Customer email masked, region row filter on Gold orders.
   - A tag on every PII column, and a short policy document explaining who sees what.
6. **Operations:**
   - A freshness check task that fails if Silver is more than 6 hours stale.
   - A cost dashboard on `system.billing.usage`: cost per day, per job, per tag.
   - A runbook (Chapter 22 format) for the five most likely failures.
7. **Design document:** a two-page architecture document using the Chapter 23 approach, including the trade-offs you made.

**Acceptance criteria:**

- [ ] A fresh clone of the repository plus `databricks bundle deploy -t dev` recreates everything.
- [ ] A failing test blocks the merge.
- [ ] Nobody needs to deploy to prod from a laptop.
- [ ] An analyst account sees masked emails and only its region.
- [ ] The cost dashboard shows spend per job for the last 30 days.
- [ ] You can explain every design decision in five minutes to someone else.

**Portfolio tip:** Capstones 2 and 3 make a strong public portfolio project. Use generated data only, and never commit secrets.

---

← Previous: [Capstone 1: Coffee Shop Pipeline](capstone-1-coffee-shop-pipeline.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 14: Practice question bank (exam style)](../exams/associate-question-bank.md) →
