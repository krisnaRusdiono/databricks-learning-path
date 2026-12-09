# Chapter 19: Data modeling and pipeline design patterns

> **Level:** Level 3: Practitioner  
> **Time:** 6 h  
> **Before this:** ch17
>
> **You will be able to:**
> - Build a star schema with identity keys
> - Hand-write SCD2 with MERGE
> - Use replaceWhere and the quarantine pattern

## 19.1 Three modeling styles

| | Kimball (star schema) | Data Vault | One Big Table (OBT) |
| --- | --- | --- | --- |
| Shape | Fact tables plus dimension tables | Hubs (keys), links (relationships), satellites (attributes over time) | One wide, denormalized table |
| Strength | Easy for BI and humans, well understood | Auditable, absorbs many changing sources | Simplest queries, fast scans |
| Weakness | Needs careful design up front | Complex, needs a presentation layer on top | Duplication, hard to change, wide updates |
| Fits medallion layer | Gold | Silver (integration) | Gold (for one use case) |

Many lakehouses use: **Silver = cleaned, conformed entities** (sometimes Data Vault), **Gold = star schemas and a few wide tables** for specific dashboards.

## 19.2 Building a star schema

```
          dim_date
             |
dim_store -- fact_sales -- dim_product
             |
         dim_customer
```

```
CREATE TABLE sales.gold.dim_customer (
  customer_sk   BIGINT GENERATED ALWAYS AS IDENTITY,   -- surrogate key
  customer_id   STRING NOT NULL,                       -- business key from the source
  name          STRING,
  city          STRING,
  valid_from    TIMESTAMP,
  valid_to      TIMESTAMP,
  is_current    BOOLEAN,
  CONSTRAINT pk_customer PRIMARY KEY (customer_sk) RELY
);

CREATE TABLE sales.gold.fact_sales (
  date_key      INT,
  store_sk      BIGINT,
  product_sk    BIGINT,
  customer_sk   BIGINT,
  quantity      INT,
  amount        DECIMAL(12,2),
  CONSTRAINT fk_customer FOREIGN KEY (customer_sk) REFERENCES sales.gold.dim_customer
)
CLUSTER BY (date_key, store_sk);
```

- **Identity columns** generate surrogate keys. Values are unique but not guaranteed to be consecutive.
- Primary and foreign key constraints in Unity Catalog are **informational** (not enforced). With `RELY`, the optimizer may use them to simplify queries. Your pipeline must still guarantee uniqueness.
- Fact tables hold numbers and keys; dimensions hold descriptions.

## 19.3 Hand-written SCD Type 2 with MERGE

Outside declarative pipelines, you write SCD2 yourself. The classic trick: one MERGE must both **close the old row** and **insert the new version** for the same customer. A single MERGE cannot update and insert for the same source row, so you feed it each changed customer **twice**: once with its real key (to close the old row) and once with a `NULL` merge key (which never matches, so it gets inserted).

```
MERGE INTO sales.gold.dim_customer AS t
USING (
  -- Rows that will close the current version (matched by key)
  SELECT u.customer_id AS merge_key, u.* FROM staged_updates u
  UNION ALL
  -- Rows that will be inserted as the new version (NULL key never matches)
  SELECT NULL AS merge_key, u.*
  FROM staged_updates u
  JOIN sales.gold.dim_customer c
    ON u.customer_id = c.customer_id AND c.is_current = true
  WHERE u.name <> c.name OR u.city <> c.city            -- only real changes
) AS s
ON t.customer_id = s.merge_key AND t.is_current = true
WHEN MATCHED AND (t.name <> s.name OR t.city <> s.city) THEN
  UPDATE SET is_current = false, valid_to = s.updated_at
WHEN NOT MATCHED THEN
  INSERT (customer_id, name, city, valid_from, valid_to, is_current)
  VALUES (s.customer_id, s.name, s.city, s.updated_at, NULL, true);
```

Walk through it with one customer who moved from Jakarta to Bandung:

| Source row | merge_key | Matches? | Result |
| --- | --- | --- | --- |
| C-1, Bandung | C-1 | Yes, the current Jakarta row | Jakarta row closed (`is_current = false`) |
| C-1, Bandung | NULL | No | New Bandung row inserted as current |

Brand-new customers appear only in the first half with a key that does not match, so they are inserted once. Compare this with one line of `STORED AS SCD TYPE 2` in AUTO CDC (Chapter 9). Watch for nulls: `<>` returns null when either side is null; use `NOT (a <=> b)` for null-safe comparison.

## 19.4 Incremental processing patterns

| Pattern | How it knows what is new | Pros | Cons |
| --- | --- | --- | --- |
| Full rebuild | It does not; recomputes everything | Simple, always correct | Expensive as data grows |
| High-water mark | `WHERE updated_at > (SELECT max(updated_at) FROM target)` | Simple | Misses late rows with old timestamps |
| Streaming checkpoint | Checkpoint records processed files or versions | Exactly-once, handles late files | Stream semantics to learn |
| Change data feed | Reads only changed rows between versions | Handles updates and deletes | Source must have CDF on |
| Materialized view refresh | Engine decides (incremental where possible) | No code for incrementality | Less control |

## 19.5 Late-arriving data

| Situation | Pattern |
| --- | --- |
| Events arrive hours late for an aggregation | Watermark in streaming, or recompute the last N days in batch |
| A fact arrives before its dimension row exists | Insert an "unknown" or placeholder dimension row (an inferred member) and update it when the real row arrives |
| Corrections to old data | MERGE by key with "newer wins" logic, or reprocess affected partitions |

**Batch "lookback window":** each night, recompute the last 3 days instead of only yesterday. Late events within 3 days are corrected automatically.

```
-- Replace only the affected date range, atomically
(spark.table('sales.silver.orders')
   .filter("order_date >= current_date() - 3")
   .groupBy('order_date', 'store_id').agg(F.sum('amount').alias('revenue'))
   .write.mode('overwrite')
   .option('replaceWhere', "order_date >= current_date() - 3")
   .saveAsTable('sales.gold.daily_store_revenue'))
```

`replaceWhere` overwrites only rows matching the condition, so the rest of the table stays untouched. It is also the standard tool for **backfills**: reprocess one month without touching the others.

## 19.6 The quarantine pattern

Dropping bad rows hides problems. Quarantining keeps them for review.

```
from pyspark.sql import functions as F

rules = {
    'has_id':          'order_id IS NOT NULL',
    'positive_amount': 'amount > 0',
    'known_store':     'store_id IS NOT NULL',
}
all_ok = ' AND '.join(f'({r})' for r in rules.values())

checked = bronze.withColumn('is_valid', F.expr(all_ok))
checked.filter('is_valid').drop('is_valid').write.mode('append').saveAsTable('sales.silver.orders')
checked.filter('NOT is_valid OR is_valid IS NULL').write.mode('append').saveAsTable('sales.quarantine.orders')
```

In declarative pipelines, the same idea uses one expectation that flags rows, then two datasets reading from it. Review the quarantine table daily; a growing quarantine is an early warning.

## 19.7 Level up: design comparisons

**Where to put business logic:**

| Layer | Good logic | Bad logic |
| --- | --- | --- |
| Bronze | None (only add ingestion metadata) | Cleaning, filtering (you lose the raw record) |
| Silver | Types, dedup, standard names, joins to reference data, quality rules | Report-specific aggregations |
| Gold | Business metrics, aggregations, star schemas | Fixing raw data problems (belongs in Silver) |

**Views vs tables in Gold:**

| | Gold as views | Gold as tables or materialized views |
| --- | --- | --- |
| Freshness | Always current | As of last refresh |
| Speed for dashboards | Recomputed each time | Precomputed |
| Choose when | Light logic, small data | Heavy joins or aggregations, many readers |

## 19.8 Level up: semi-structured data and metric views

**VARIANT** stores JSON-like data efficiently without a fixed schema, and is faster to query than JSON strings.

```
CREATE TABLE sales.bronze.events AS
SELECT parse_json(raw_json) AS payload FROM sales.landing.raw_events;

SELECT payload:customer.id::STRING                    AS customer_id,   -- path syntax with a cast
       variant_get(payload, '$.amount', 'DECIMAL(10,2)') AS amount,       -- function form
       try_variant_get(payload, '$.coupon', 'STRING')  AS coupon         -- NULL instead of an error
FROM sales.bronze.events;
```

Use VARIANT in Bronze or Silver when the shape changes often; extract typed columns into Silver once fields are stable.

**Unity Catalog metric views** define business metrics once (dimensions and measures in YAML), so every dashboard and Genie space computes "revenue" the same way:

```
CREATE VIEW sales.gold.sales_metrics
WITH METRICS LANGUAGE YAML AS $$
version: 1.1          # check the docs for the current spec version
source: sales.gold.fact_sales
dimensions:
  - name: order_month
    expr: date_trunc('MONTH', order_date)
measures:
  - name: revenue
    expr: SUM(amount)
  - name: orders
    expr: COUNT(DISTINCT order_id)
$$;

SELECT order_month, MEASURE(revenue), MEASURE(orders)
FROM sales.gold.sales_metrics
GROUP BY ALL;
```

A metric view sits on top of a star schema or a wide table; measures are aggregated correctly whatever dimensions the query groups by.

## Takeaway notes: Chapter 19

- Silver is for clean, conformed entities; Gold is for consumption (star schemas, wide tables).
- Use identity columns for surrogate keys. UC key constraints are informational; `RELY` lets the optimizer use them.
- Hand-written SCD2 uses a MERGE over a union: real key to close the old row, NULL key to insert the new one.
- High-water marks miss late rows; checkpoints and change feeds do not.
- Recompute a lookback window to absorb late data; use `replaceWhere` for targeted overwrites and backfills.
- Quarantine bad rows instead of silently dropping them.

## Self-test: Chapter 19

1. Which modeling style is easiest for BI tools and analysts? *(Kimball star schema.)*
2. Does Unity Catalog enforce a `PRIMARY KEY` constraint? *(No, it is informational.)*
3. In the SCD2 MERGE, why is the merge key set to NULL for one copy of each changed row? *(So it never matches and is inserted as the new current version.)*
4. Why can a high-water mark on `updated_at` lose data? *(Rows that arrive late with an older timestamp are skipped.)*
5. What does `replaceWhere` do? *(Overwrites only rows matching the condition, atomically.)*
6. Why quarantine rather than drop invalid rows? *(You can inspect, fix, and replay them, and you notice when quality degrades.)*

---

← Previous: [Chapter 18: Advanced Structured Streaming](ch18-advanced-streaming.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 20: Production engineering: code, tests, and CI/CD](../level-4-advanced/ch20-production-engineering.md) →
