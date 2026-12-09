# Chapter 2: Compute (the machines that run your work)

> **Level:** Level 1: Explorer  
> **Time:** 4 h  
> **Before this:** ch01
>
> **You will be able to:**
> - Choose between serverless, all-purpose, job compute and SQL warehouses
> - Explain access modes and cluster policies
> - Size compute roughly from data volume

## 2.1 What compute is

Compute is a group of machines that runs your code. Every Spark job has one **driver** (the boss that plans the work) and zero or more **workers** (the staff that do the work in parallel).

```
            +----------+
            |  DRIVER  |  plans the job, collects results
            +----+-----+
        +--------+--------+
   +----v---+ +--v-----+ +v-------+
   | WORKER | | WORKER | | WORKER |   each processes a slice of the data
   +--------+ +--------+ +--------+
```

## 2.2 All compute types

| Type | What it is | Best for | Notes |
| --- | --- | --- | --- |
| All-purpose compute (interactive cluster) | A cluster you start and share manually | Development, exploration, notebooks | Stays on until stopped or auto-terminated. Costs more per unit of work than job compute |
| Job compute (job cluster) | A cluster created automatically for one job run and deleted after | Production pipelines | Cheaper, isolated, recommended for scheduled work |
| SQL warehouse | Compute tuned for SQL and BI | SQL editor, dashboards, BI tools | Three flavors, see 2.3 |
| Serverless compute (notebooks, jobs, pipelines) | Databricks-managed compute that starts in seconds | Anything where you do not want to manage machines | No cluster configuration. This is the only kind in Free Edition |
| Instance pool | A set of idle, ready-to-use virtual machines | Faster cluster start times | Idle VMs still cost cloud money, but no Databricks DBU charge while idle |

**Rule of thumb:** develop on all-purpose or serverless, run production on job compute or serverless, and use SQL warehouses for analysts and dashboards.

## 2.3 The three SQL warehouse types

| Type | Where it runs | Startup | Key idea |
| --- | --- | --- | --- |
| Classic | Your cloud account | Slowest (minutes) | Basic SQL performance |
| Pro | Your cloud account | Slow (minutes) | Adds extra performance and integration features |
| Serverless | Databricks' cloud account | Fastest (seconds) | Best performance and elasticity, no management |

## 2.4 Cluster modes

- **Multi node:** one driver plus workers. Use for real data volumes.
- **Single node:** a driver only, no workers. Spark runs locally on one machine. Use for small data, light ML, and learning. It cannot scale out.

## 2.5 Access modes (who can use the cluster and how)

Access modes decide user isolation and whether Unity Catalog works. Names changed over time, so both are shown.

| Current name | Old name | Meaning | Unity Catalog |
| --- | --- | --- | --- |
| Standard | Shared | Many users share it safely, with isolation between them | Supported |
| Dedicated | Single user | Assigned to one user or one group | Supported |
| No isolation shared | Legacy | Many users, no isolation | Not supported, avoid for new work |

**Example:** a team of analysts sharing one cluster to run SQL and Python uses *Standard*. A data scientist installing special libraries and using R uses *Dedicated*.

## 2.6 Databricks Runtime (DBR) versions

The runtime is the software image on each machine: Spark, Delta Lake, Python, and libraries.

- **Standard runtime:** Spark, Delta Lake, and common data libraries.
- **ML runtime:** adds scikit-learn, TensorFlow, PyTorch, MLflow and similar libraries. Has GPU variants.
- **Photon:** a faster, vectorized query engine written in C++, enabled with a checkbox. It speeds up SQL and DataFrame operations at a higher DBU rate.
- **LTS (Long Term Support):** a runtime version supported for a longer period. Choose LTS for production stability.

## 2.7 Autoscaling and auto termination

- **Autoscaling:** you set a minimum and maximum number of workers. Databricks adds workers when busy and removes them when idle.
- **Auto termination:** the cluster shuts down after N minutes of inactivity. This is your best protection against surprise bills.

## 2.8 Governance and extras

- **Cluster policies:** admin-defined rules that limit what users can create (for example maximum size, allowed runtimes).
- **Init scripts:** shell scripts that run on each node at startup (install system packages).
- **Libraries:** *cluster-scoped* (installed for everyone on the cluster), *notebook-scoped* (`%pip install` affects only that notebook session), or workspace-level.

## 2.9 What it costs

Classic compute cost = **DBUs** (Databricks Units, a measure of processing per hour at a rate depending on compute type) **plus** the cloud provider's charge for the virtual machines. Serverless bundles both into one price.

## 2.10 Decision guide

| Situation | Choose |
| --- | --- |
| Exploring data in a notebook | All-purpose compute or serverless |
| Nightly production ETL | Job compute or serverless jobs |
| Analysts running dashboards | Serverless SQL warehouse |
| Tiny dataset and local ML | Single node cluster |
| Many short jobs, startup time hurts | Instance pool or serverless |
| Need strict spending limits | Cluster policy plus auto termination |

## 2.11 Troubleshooting compute (on the 2026 exam)

The Associate exam asks you to diagnose three kinds of failure.

| Symptom | Likely causes | Where to look and what to do |
| --- | --- | --- |
| Cluster fails to start | Cloud capacity or quota limits for that VM type, a failing init script, a cluster policy that blocks the settings, network or permission problems in your cloud account | The cluster **event log** and init script logs. Try another instance type or zone, fix or remove the init script, check the policy |
| Library conflict (`ModuleNotFoundError`, version errors, code that worked yesterday breaks) | Two libraries need different versions of a dependency, a library clashes with a version already in the runtime, an unpinned version changed | The cluster **Libraries** tab for failed installs. Pin versions (`%pip install pandas==2.2.2`), prefer notebook-scoped `%pip` over cluster-wide installs, stay on an LTS runtime |
| Out of memory (OOM) | **Driver:** `collect()` or `toPandas()` on big data, broadcasting a table that is too large. **Executors:** skewed or very large partitions, too few shuffle partitions | Avoid pulling data to the driver, raise `spark.sql.shuffle.partitions` or repartition, fix skew, choose memory-heavier nodes (`spark.driver.memory`, `spark.executor.memory` on classic compute). Disk spill in the Spark UI is an early warning |

## 2.12 Level up: examples, comparisons, and traps

**Worked example: sizing a cluster with simple math.** A nightly job reads 500 GB of Parquet.

- Spark reads files in chunks of about 128 MB (`spark.sql.files.maxPartitionBytes`). 500 GB / 128 MB is about **4,000 tasks** in the scan stage.
- A cluster of 8 workers with 8 cores each has **64 cores**, so it runs 64 tasks at once. 4,000 / 64 is about **63 "waves"** of tasks.
- If each task takes about 20 seconds, the scan takes about 63 x 20 s, roughly **21 minutes**. Doubling to 16 workers roughly halves that, at roughly the same total cost, because you pay for twice the machines for half the time.

**Lesson:** for parallel work, more workers usually means faster at a similar cost. Adding workers stops helping when there is skew (one huge task), a driver bottleneck, or too few partitions.

**Comparison: serverless vs classic compute.**

| Question | Serverless | Classic (all-purpose or job cluster) |
| --- | --- | --- |
| Startup time | Seconds | Minutes |
| Who manages machines | Databricks | You configure (size, runtime, policies) |
| Where VMs run | Databricks' account | Your cloud account |
| Custom init scripts, special VM types, GPUs | Limited | Full control |
| Billing | One bundled price | DBUs plus cloud VM charges |
| Best for | Most new work, bursty or interactive loads | Special hardware, custom networking, steady heavy loads you want to fine-tune |

**Example: a cluster policy** (admins write these as JSON) that forces small, auto-terminating, tagged clusters:

```
{
  "autotermination_minutes": {"type": "range", "maxValue": 60, "defaultValue": 30},
  "num_workers":             {"type": "range", "maxValue": 8},
  "spark_version":           {"type": "unlimited", "defaultValue": "auto:latest-lts"},
  "custom_tags.team":        {"type": "fixed", "value": "data-eng"},
  "data_security_mode":      {"type": "fixed", "value": "USER_ISOLATION"}
}
```

`USER_ISOLATION` is the API name of the Standard access mode. `SINGLE_USER` is the API name of Dedicated.

**Common traps:**

- "Autoscaling makes jobs cheaper." Only under varying load. A job that always needs 10 workers gains nothing and pays for scale-up delays.
- "Photon speeds everything up." It speeds SQL and DataFrame operations. Python UDFs fall back to slower paths.
- "Instance pools are free while idle." The Databricks DBU charge stops, but your cloud provider still bills the idle VMs.
- Using an all-purpose cluster for production jobs. It works, but costs more and mixes interactive users with production.

**Drill questions:**

1. *A data scientist needs R and custom libraries on a cluster used only by them. Which access mode?* Dedicated (single user).
2. *Your job reads 1 TB, the cluster has 32 cores, and the scan has 8,000 tasks. Roughly how many waves?* 8,000 / 32 = 250 waves.
3. *Which setting is your best protection against forgotten clusters running all weekend?* Auto termination.
4. *You need a GPU and a custom init script. Serverless or classic?* Classic.

## Takeaway notes: Chapter 2

- Driver plans, workers execute. More workers = more parallel work.
- Startup failure: read the event log. Library conflict: pin versions, use `%pip`. Driver OOM: stop collecting big data to the driver.
- Job compute is cheaper and cleaner for production than all-purpose compute.
- SQL warehouses come in Classic, Pro, and Serverless. Serverless starts fastest.
- Standard (shared) and Dedicated (single user) access modes both support Unity Catalog.
- Photon speeds up queries. LTS runtimes are for stability.
- Autoscaling saves money under varying load. Auto termination saves money when idle.
- `%pip install` is notebook-scoped.

## Self-test: Chapter 2

1. *Which compute is best for a scheduled production job?* Job compute (or serverless jobs).
2. *What does a single node cluster lack?* Worker nodes, so it cannot scale out.
3. *Which access modes work with Unity Catalog?* Standard and Dedicated.
4. *Which warehouse type starts in seconds?* Serverless.

---

← Previous: [Chapter 1: The Databricks platform and architecture](ch01-platform-architecture.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 3: Notebooks and workspace tools](ch03-notebooks-and-workspace-tools.md) →
