# Chapter 1: The Databricks platform and architecture

> **Level:** Level 1: Explorer  
> **Time:** 3 h  
> **Before this:** Level 0
>
> **You will be able to:**
> - Explain control plane vs compute plane
> - Compare lakehouse, lake and warehouse
> - Navigate the workspace with confidence

## 1.1 Data lake vs data warehouse vs lakehouse

Three ways to store and analyze data. The Lakehouse is Databricks' answer to the weaknesses of the first two.

| Feature | Data lake | Data warehouse | Lakehouse |
| --- | --- | --- | --- |
| Where data lives | Files in cloud object storage | Proprietary managed storage | Open files in cloud object storage |
| Data types | Anything: tables, JSON, images, logs | Mostly structured tables | Anything |
| Reliability (ACID) | No, files can be half-written or corrupted | Yes | Yes, through Delta Lake |
| Cost | Low | High | Low |
| SQL and BI speed | Weak | Strong | Strong |
| ML and AI | Possible but messy | Weak | Strong |
| Governance | Weak | Strong | Strong, through Unity Catalog |

**Example.** A coffee chain keeps sales (tables), customer reviews (text), and receipt photos (images). A warehouse handles the sales table well but not the photos. A lake stores everything but gives unreliable numbers. A lakehouse stores all three in one place and still gives you trustworthy SQL on the sales.

## 1.2 Control plane vs data plane

Databricks splits its architecture into two planes. The exam asks about this directly.

- **Control plane:** managed by Databricks. It holds the web interface, notebook code, the job scheduler, the cluster manager, and Unity Catalog metadata.
- **Data plane:** where your data is actually processed. There are two kinds:
  - **Classic compute plane:** virtual machines run inside *your own* cloud account and network.
  - **Serverless compute plane:** compute runs inside *Databricks'* cloud account and is fully managed by Databricks.

```
  CONTROL PLANE (Databricks account)            DATA PLANE
  +--------------------------------+     +------------------------------+
  | Web UI, notebooks, job         |     | Classic: VMs in YOUR cloud   |
  | scheduler, cluster manager,    | --> | Serverless: VMs managed by   |
  | Unity Catalog metadata         |     | Databricks                   |
  +--------------------------------+     +------------------------------+
                                                      |
                                         YOUR DATA stays in your cloud storage
                                         (S3 / ADLS / Google Cloud Storage)
```

**Analogy:** the control plane is the restaurant's head office (menus, schedules, manager). The data plane is the kitchen where food is cooked. Your ingredients (data) stay in your own pantry.

## 1.3 Account, workspace, and metastore

- **Account:** the top level. Holds billing, users, groups, and all workspaces. Managed in the *account console*.
- **Workspace:** the environment where people work. Companies often make one per team or per stage (dev, test, prod).
- **Unity Catalog metastore:** the central registry of data and permissions. One metastore per cloud region, shared by many workspaces.

```
  ACCOUNT
   +-- Workspace: dev   --+
   +-- Workspace: prod  --+--> one shared Unity Catalog METASTORE (per region)
   +-- Users, groups, service principals (managed at account level)
```

## 1.4 Every object type in a workspace

| Object | What it is | Example use |
| --- | --- | --- |
| Notebook | Document of code cells, text, and results | Explore data, build a pipeline step |
| Folder | Organizes workspace objects | One folder per project |
| Git folder (formerly Repos) | A folder linked to a Git repository | Version control with GitHub |
| Workspace file | A non-notebook file such as .py, .sql, .json | Shared Python module |
| Query | A saved SQL statement | Daily sales query |
| Dashboard | Visual report built from queries | Revenue by day |
| Alert | Notification when a query result meets a condition | Warn if revenue drops |
| Job | A scheduled or triggered workflow of tasks | Nightly ETL |
| Pipeline | A declarative pipeline definition | Bronze to Gold flow |
| Compute | A cluster or SQL warehouse | The machines that run code |
| Experiment and model | MLflow tracking and registered models | Compare ML runs |

## 1.5 Ways to work with Databricks

- **Web UI:** notebooks, SQL editor, catalog explorer, jobs. Best for learning.
- **Databricks CLI:** commands from your terminal.
- **REST API and SDKs** (Python, Java, Go): automate everything from code.
- **Terraform provider:** manage workspaces and resources as infrastructure code.
- **Declarative Automation Bundles** (formerly Databricks Asset Bundles): package jobs, pipelines, and notebooks as code and deploy them across environments (CI/CD).
- **Connectors (JDBC, ODBC) and IDE extensions:** connect BI tools, VS Code, and other apps.

## 1.6 Level up: examples, comparisons, and traps

**Worked example: mapping requirements to platform pieces.** A coffee chain says: "We have 300 stores sending sales files every hour, a CRM in PostgreSQL, and receipt photos. Finance wants a daily dashboard, marketing wants a churn model, and only HR may see employee salaries." Map each need to a lakehouse piece:

| Requirement | Platform piece | Chapter |
| --- | --- | --- |
| Hourly sales files | Volume as landing zone + Auto Loader into Bronze | 5, 8 |
| CRM in PostgreSQL | Lakeflow Connect (copy) or Lakehouse Federation (query in place) | 8, 11 |
| Receipt photos | Volume (files, not rows) | 5 |
| Reliable, correctable sales tables | Delta Lake | 6 |
| Daily dashboard | Gold table + SQL warehouse + AI/BI dashboard | 12 |
| Churn model | MLflow + Unity Catalog model registry | 13 |
| Only HR sees salaries | Unity Catalog column mask or dynamic view | 11 |
| Runs every hour without humans | Lakeflow Jobs or a declarative pipeline | 9, 10 |

Practice this "requirement to component" mapping. It is how both exams and real design meetings work.

**Comparison: Databricks next to other data platforms (approximate, for orientation only).**

| Aspect | Databricks | Snowflake | Google BigQuery | Microsoft Fabric |
| --- | --- | --- | --- | --- |
| Core idea | Lakehouse on open formats in your cloud storage | Cloud data warehouse, managed storage | Serverless warehouse | All-in-one analytics SaaS on OneLake |
| Main storage format | Delta Lake (Parquet), Iceberg interop | Proprietary, with Iceberg table support | Proprietary, with open-format options | Delta Parquet in OneLake |
| Strongest at | Engineering, streaming, ML and AI, open data | SQL analytics, ease of use | Serverless SQL at scale | Microsoft ecosystem integration |
| Main languages | Python, SQL, Scala, R | SQL (plus Snowpark for Python) | SQL (plus Python options) | SQL, Python, Power BI |
| Governance layer | Unity Catalog | Built-in roles and Horizon | IAM and Dataplex | Purview and workspace roles |

The point is not which is "best". It is knowing that Databricks' identity is **open storage + one engine for SQL, streaming, and AI + one governance layer**.

**Common traps:**

- Thinking your data is stored "inside Databricks". With classic compute and external storage, data stays in *your* cloud account. Only metadata and code live in the control plane.
- Confusing a **workspace** (where people work) with a **metastore** (the registry of data and permissions shared by workspaces in a region).
- Believing a lakehouse means "no warehouse features". It has ACID, SQL, BI, and governance; it just keeps them on open files.

**Drill questions:**

1. *A company wants one copy of data for BI, data science, and streaming, stored in an open format. Which architecture?* A lakehouse.
2. *Two workspaces in the same region must see the same tables and permissions. What do they share?* The same Unity Catalog metastore.
3. *Serverless SQL warehouses run where?* In the serverless compute plane, inside Databricks' cloud account.
4. *Which tool lets you deploy the same jobs to dev and prod as code?* Declarative Automation Bundles (formerly Databricks Asset Bundles).

## Takeaway notes: Chapter 1

- Lakehouse = lake's cheap flexible storage + warehouse's reliability and speed, in one platform.
- Control plane (Databricks-managed brain) vs data plane (where data is processed). Your data stays in your cloud storage.
- Classic compute runs in *your* cloud account. Serverless runs in *Databricks'* account.
- Account > workspaces; one Unity Catalog metastore per region is shared by workspaces.
- Git folders connect Databricks to Git. Declarative Automation Bundles = deployment as code.

## Self-test: Chapter 1

1. *Where does a classic cluster's virtual machines run?* In your own cloud account (data plane).
2. *Where is notebook code and job scheduling managed?* The control plane.
3. *Why choose a lakehouse over a plain lake?* It adds ACID reliability, governance, and fast SQL on cheap open storage.

---

← Previous: [The big picture](../level-0-foundations/03-the-big-picture.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 2: Compute (the machines that run your work)](ch02-compute.md) →
