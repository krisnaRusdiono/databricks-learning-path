# Chapter 22: Cost management and platform operations

> **Level:** Level 4: Advanced / Professional  
> **Time:** 5 h  
> **Before this:** ch20
>
> **You will be able to:**
> - Query billing system tables
> - Set budgets, policies and tags
> - Monitor pipelines and data freshness

## 22.1 Where the money goes

| Cost | Paid to | Driven by |
| --- | --- | --- |
| DBUs (Databricks units) | Databricks | Compute type, size, hours, features (Photon, serverless) |
| Cloud VMs (classic compute) | Your cloud provider | Instance types and hours |
| Storage | Your cloud provider (or bundled for default storage) | Data size, old versions kept, small files |
| Network | Your cloud provider | Data leaving a region, NAT gateways |

Per DBU, **job compute is much cheaper than all-purpose compute** for the same work. SQL warehouse rates depend on the tier (classic, pro, serverless), and serverless rates include the VM cost, so compare **total** cost, not the DBU rate alone. Exact prices vary by cloud, region, and contract.

## 22.2 Billing queries on system tables

```
-- DBUs and estimated list cost per day and product for the last 30 days
SELECT u.usage_date,
       u.billing_origin_product,
       SUM(u.usage_quantity)                     AS dbus,
       SUM(u.usage_quantity * p.pricing.default) AS est_list_cost
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name
 AND u.usage_start_time >= p.price_start_time
 AND (p.price_end_time IS NULL OR u.usage_start_time < p.price_end_time)
WHERE u.usage_date >= current_date() - 30
GROUP BY ALL
ORDER BY u.usage_date, est_list_cost DESC;

-- The 10 most expensive jobs this month
SELECT u.usage_metadata.job_id,
       SUM(u.usage_quantity * p.pricing.default) AS est_list_cost
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name
 AND u.usage_start_time >= p.price_start_time
 AND (p.price_end_time IS NULL OR u.usage_start_time < p.price_end_time)
WHERE u.usage_date >= date_trunc('month', current_date())
  AND u.usage_metadata.job_id IS NOT NULL
GROUP BY ALL
ORDER BY est_list_cost DESC
LIMIT 10;

-- Cost by team tag
SELECT u.custom_tags['team'] AS team, SUM(u.usage_quantity) AS dbus
FROM system.billing.usage u
WHERE u.usage_date >= current_date() - 30
GROUP BY ALL;
```

Join job IDs to names with `system.lakeflow.jobs`, and run durations with `system.lakeflow.job_run_timeline`. `list_prices` gives list prices, not your negotiated discount.

## 22.3 Guardrails

| Guardrail | What it prevents |
| --- | --- |
| **Cluster policies** | Oversized clusters, missing auto termination, missing tags |
| **Tags** (`custom_tags`, serverless budget policies) | Untraceable spend |
| **Budgets and alerts** | Surprise bills; alert when a team crosses a threshold |
| **Auto stop on warehouses** | Idle warehouses running all night |
| **Job compute instead of all-purpose** | Paying interactive prices for scheduled work |
| **Predictive optimization** | Forgotten `VACUUM` (storage growth) and `OPTIMIZE` (slow, expensive reads) |

**Example policy for production jobs:**

```
{
  "cluster_type":            {"type": "fixed", "value": "job"},
  "autoscale.max_workers":   {"type": "range", "maxValue": 20},
  "node_type_id":            {"type": "allowlist", "values": ["m6i.xlarge", "m6i.2xlarge"]},
  "aws_attributes.availability": {"type": "fixed", "value": "SPOT_WITH_FALLBACK"},
  "custom_tags.cost_center": {"type": "unlimited", "isOptional": false}
}
```

(Node types and cloud attributes differ per cloud. This one is AWS-shaped.)

## 22.4 Cost levers, ranked by usual impact

1. **Turn off what is idle:** auto termination, auto stop, no all-day interactive clusters.
2. **Use the right compute type:** job compute or serverless for jobs, not all-purpose.
3. **Read less data:** clustering, file compaction, selecting columns, filtering early.
4. **Run less often:** does the dashboard need hourly data, or is daily fine?
5. **Process incrementally:** streaming checkpoints, change feeds, materialized views, instead of full rebuilds.
6. **Right-size:** fewer, bigger nodes or more, smaller ones based on the Spark UI, not guesses.
7. **Spot instances** for workers on fault-tolerant batch jobs.

## 22.5 Operating the platform: a runbook

| Symptom | First checks | Common causes |
| --- | --- | --- |
| Job failed | Run output, error message, which task | Schema change upstream, permissions, out of memory, source files missing |
| Job much slower than usual | Spark UI of this run vs a normal run | Data volume jump, skew from a new hot key, small files, cluster could not get VMs |
| Stream falling behind | `lastProgress` input vs processed rate | Volume spike, state growth, slow sink |
| Costs jumped | Billing query by product, job, and tag | A new job, a cluster left running, a schedule set too often |
| User cannot see a table | `SHOW GRANTS`, the parent `USE` privileges, workspace binding | Missing `USE SCHEMA`, wrong group, catalog not bound to workspace |
| Dashboard slow at 9 a.m. | Warehouse queue time | Too few clusters for concurrency |

## Takeaway notes: Chapter 22

- Costs are DBUs plus cloud VMs, storage, and network.
- `system.billing.usage` joined with `system.billing.list_prices` gives estimated list cost by product, job, and tag.
- Guardrails: cluster policies, tags, budgets, auto stop, job compute, predictive optimization.
- The biggest savings: stop idle compute, use the right compute type, read less data, run less often.
- Keep a runbook mapping symptoms to first checks.

## Self-test: Chapter 22

1. Which two system tables give estimated cost? *(`system.billing.usage` and `system.billing.list_prices`.)*
2. Which field in usage data links spend to a job? *(`usage_metadata.job_id`.)*
3. Name two settings a cluster policy commonly enforces. *(Max workers, auto termination, node types, required tags.)*
4. Cheapest compute type for a scheduled nightly job? *(Job compute or serverless jobs.)*
5. Costs doubled last week. First query? *(Usage grouped by day and product, then by job and tag.)*

---

← Previous: [Chapter 21: Governance at scale](ch21-governance-at-scale.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 23: Architecture case studies and big comparisons](ch23-architecture-case-studies.md) →
