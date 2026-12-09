# Chapter 12: Databricks SQL, dashboards, performance, and cost

> **Level:** Level 2: Associate  
> **Time:** 4 h  
> **Before this:** ch06
>
> **You will be able to:**
> - Size and scale SQL warehouses
> - Build a dashboard
> - Find cost and slow-query drivers

## 12.1 The analytics toolbox

| Component | What it is | Example |
| --- | --- | --- |
| SQL editor | Browser editor to write, run, and save queries | Explore `gold_daily_revenue` |
| SQL warehouse | The compute that runs SQL (Classic, Pro, Serverless) | A serverless warehouse for the finance team |
| Query parameters | Placeholders so one query serves many inputs | `WHERE country = :country` |
| Dashboards (AI/BI dashboards) | Datasets (queries) plus a canvas of visualizations, filters, and text | Revenue overview for managers |
| Alerts | Check a query on a schedule and notify when a condition is met | Alert when daily revenue falls below a target |
| Genie | Ask questions about your data in plain language | How many orders did we get last week? |
| Query history and profile | Past runs and a step-by-step breakdown of where time was spent | Find the slow join |
| BI connectors | JDBC, ODBC, and partner connections | Power BI or Tableau reading Gold tables |

## 12.2 Choosing a visualization

| Question you are answering | Chart |
| --- | --- |
| One headline number | Counter |
| Change over time | Line or area |
| Compare categories | Bar |
| Share of a whole (few parts) | Pie or stacked bar |
| Relationship between two numbers | Scatter |
| Intensity across two categories | Heatmap |
| Drop-off through steps | Funnel |
| Values by location | Map |
| Exact values to look up | Table |

## 12.3 Dashboard design tips

- Put the most important number at the top. Use filters (date, region) so one dashboard serves many people.
- Point dashboards at **Gold** tables. They are small, clean, and fast.
- Use a serverless warehouse and schedule refreshes, so viewers do not wait.
- A dashboard viewer needs permission on the data (or the dashboard can run with the publisher's credentials, if configured). Check access when sharing.

## 12.4 Why queries are slow: symptoms and fixes

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Thousands of tiny files, slow reads | Small file problem | `OPTIMIZE`, or enable predictive optimization |
| Query scans the whole table despite a filter | No data skipping or pruning | Liquid clustering or partitioning on the filter column, select only needed columns |
| One task takes far longer than the rest | **Data skew**: one key has far more rows | Let AQE handle skew, broadcast the small side, or add a salt to the hot key |
| Huge shuffle, spilling to disk | Wide operation on large data, memory pressure | Filter earlier, reduce columns, increase shuffle partitions, use bigger workers |
| Join is very slow | Wrong join strategy | Broadcast the small table, check the query profile |
| Python code very slow | Row-by-row Python UDF | Replace with built-in functions or a Pandas UDF |
| Same data recomputed many times | No reuse | `cache()` a DataFrame that is reused, or materialize an intermediate table |
| Driver crashes | `collect()` on big data | Use `limit`, `take`, or write to a table |

## 12.5 The performance checklist

1. Use **Delta** tables (Parquet underneath).
2. **Filter early** and select only the columns you need. Avoid `SELECT *` on wide tables.
3. Keep files healthy with `OPTIMIZE`, and cluster on commonly filtered columns (liquid clustering).
4. Enable **Photon** on classic compute, or use serverless.
5. **Broadcast** small tables in joins.
6. Prefer built-in functions to UDFs.
7. Keep statistics fresh (`ANALYZE TABLE t COMPUTE STATISTICS`) so the optimizer plans well.
8. Keep **AQE** on (it is by default).
9. Right-size compute: autoscaling for variable load, bigger workers when jobs spill to disk.
10. Read the **Query Profile** (SQL) or **Spark UI** (notebooks) to find the slow stage before you change anything.

**Mentor rule:** measure first, then tune. Guessing wastes time.

## 12.6 Controlling cost

| Lever | How it saves money |
| --- | --- |
| Auto termination | Stops idle clusters and warehouses |
| Job compute or serverless jobs | Pay only while the job runs |
| Autoscaling | Fewer workers when load is light |
| Right-sized warehouses | Match size to the workload, do not default to the largest |
| Cluster policies | Cap size, enforce tags and auto termination |
| Tags | Attribute spend to teams for chargeback |
| Usage tables | Query `system.billing.usage` to see who spends what |
| Predictive optimization | Automates `OPTIMIZE` and `VACUUM` so you do not pay engineers or compute to do it by hand |

## 12.7 Level up: examples, comparisons, and traps

**Worked example: investigating a slow dashboard query.** Open the query in **Query History**, then **Query Profile**. Read it in this order:

| Look at | Healthy | Problem sign | Typical fix |
| --- | --- | --- | --- |
| Files and bytes read vs pruned | Most files pruned | Almost nothing pruned | Liquid clustering on filter columns, avoid functions on filter columns |
| Time per operator | Spread out | One join or sort dominates | Broadcast the small side, filter earlier, materialize the result |
| Spill | None | GBs spilled to disk | Bigger warehouse size, reduce data earlier |
| Rows produced by a join | Close to input | Far more than input | A missing or wrong join key (row explosion) |
| Queued time | Near zero | Seconds to minutes | More clusters (scaling) or a separate warehouse |

**Worked example: a parameterized query and an alert.**

```
-- Dashboard dataset with a parameter the viewer picks
SELECT order_date, SUM(amount) AS revenue
FROM sales.gold.orders
WHERE region = :region
  AND order_date >= :start_date
GROUP BY order_date;

-- Alert query: trigger when yesterday's revenue drops below 50% of the 7-day average
SELECT
  SUM(CASE WHEN order_date = current_date() - 1 THEN amount END)
  / (SUM(CASE WHEN order_date BETWEEN current_date() - 8 AND current_date() - 2 THEN amount END) / 7)
  AS ratio
FROM sales.gold.orders;
-- Alert condition: ratio < 0.5, schedule: daily, notify: #sales-ops
```

**Comparison: ways to deliver analytics.**

| | AI/BI dashboard | Genie space | External BI (Power BI, Tableau) | Notebook |
| --- | --- | --- | --- | --- |
| Audience | Business viewers | Business users asking questions in words | Existing BI users | Engineers and analysts |
| Interaction | Filters and parameters | Natural language | Rich BI features | Code |
| Setup | Low | Curate tables, instructions, and sample questions | Connector and a warehouse | None |
| Governance | Unity Catalog | Unity Catalog | Unity Catalog through the warehouse | Unity Catalog |

**Warehouse sizing rule of thumb:**

| Symptom | Change |
| --- | --- |
| Single queries are slow, spill, or are heavy | Increase the **size** (2X-Small up to 4X-Large) |
| Many users wait in a queue | Increase the **max clusters** (scaling) |
| Idle most of the day | Serverless with short auto stop |

**Common traps:**

- A bigger size does not fix queueing; more clusters does. More clusters do not make one heavy query faster; a bigger size does.
- Query results caching can make a second run look fast. Test performance on a fresh query or with caching disabled for a fair comparison.
- Wrapping a filter column in a function (`WHERE year(order_date) = 2025`) can block file skipping. Prefer `order_date >= '2025-01-01' AND order_date < '2026-01-01'`.
- A dashboard on a Bronze or Silver table is slow and fragile. Point dashboards at Gold tables or materialized views.

**Drill questions:**

1. *Fifty analysts log in at 9 a.m. and queries queue. Bigger size or more clusters?* More clusters.
2. *Query Profile shows 98% of files read and none pruned. Likely fix?* Cluster the table on the filtered column and avoid functions on it in filters.
3. *A join outputs 50 times more rows than both inputs. What do you suspect?* A wrong or non-unique join key.
4. *Business users want to ask "what were sales in Bali last week?" in plain words. Which tool?* A Genie space.

## Takeaway notes: Chapter 12

- Databricks SQL = SQL editor + warehouses + dashboards + alerts + Genie.
- Build dashboards on Gold tables, matching chart type to question.
- Small files: OPTIMIZE. Skew: AQE, broadcast, salting. Python UDFs: replace with built-ins.
- Read the Query Profile or Spark UI before tuning.
- Auto termination, job compute, autoscaling, and tags are the cost basics.

## Self-test: Chapter 12

1. *One task runs 20 times longer than the others. What is it?* Data skew.
2. *Which tool shows where a SQL query spent its time?* Query Profile.
3. *You want an email when revenue drops under a threshold.* A SQL alert.
4. *Fastest way to cut cost on an idle all-purpose cluster?* Auto termination.

---

← Previous: [Chapter 11: Unity Catalog, security, and sharing](ch11-unity-catalog-and-security.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 13: Machine learning and generative AI on Databricks (overview)](ch13-ml-and-genai-overview.md) →
