# Chapter 20: Production engineering: code, tests, and CI/CD

> **Level:** Level 4: Advanced / Professional  
> **Time:** 8 h  
> **Before this:** Level 3
>
> **You will be able to:**
> - Structure code as a testable package
> - Unit-test transformations with pytest
> - Ship with Declarative Automation Bundles and CI/CD

## 20.1 From notebook to project

Notebooks are great for exploring. Production code needs to be **versioned, tested, reviewed, and deployed the same way every time**. A typical project layout:

```
coffee_pipeline/
  databricks.yml              # the bundle: jobs, pipelines, targets
  resources/
    daily_sales.job.yml       # job definitions (split out when they grow)
  src/
    coffee/
      __init__.py
      transforms.py           # pure functions: DataFrame in, DataFrame out
      io.py                   # reading and writing tables
    notebooks/
      ingest.py               # thin entry points that call src/coffee
  tests/
    conftest.py               # shared Spark session fixture
    test_transforms.py
  pyproject.toml              # dependencies, wheel build
  .github/workflows/deploy.yml
```

**The key rule:** keep business logic in **pure functions** that take and return DataFrames. Keep reading, writing, widgets, and `dbutils` in thin entry points. Pure functions are easy to test; entry points are hard.

## 20.2 Writing testable transformations

```
# src/coffee/transforms.py
from pyspark.sql import DataFrame, functions as F

def clean_orders(df: DataFrame) -> DataFrame:
    return (df
        .filter(F.col('order_id').isNotNull())
        .withColumn('amount', F.col('amount').cast('decimal(12,2)'))
        .withColumn('order_date', F.to_date('order_ts'))
        .dropDuplicates(['order_id']))

def daily_revenue(df: DataFrame) -> DataFrame:
    return df.groupBy('order_date').agg(F.sum('amount').alias('revenue'))
```

```
# tests/conftest.py
import pytest
from pyspark.sql import SparkSession

@pytest.fixture(scope='session')
def spark():
    return SparkSession.builder.master('local[2]').appName('tests').getOrCreate()
    # or, against a real workspace: from databricks.connect import DatabricksSession
    #                               DatabricksSession.builder.getOrCreate()
```

```
# tests/test_transforms.py
from pyspark.testing import assertDataFrameEqual
from coffee.transforms import clean_orders

def test_clean_orders_drops_nulls_and_duplicates(spark):
    raw = spark.createDataFrame(
        [('A1', '10.50', '2025-01-01 09:00:00'),
         ('A1', '10.50', '2025-01-01 09:00:00'),     # duplicate
         (None, '5.00',  '2025-01-01 10:00:00')],    # missing id
        'order_id STRING, amount STRING, order_ts STRING')

    result = clean_orders(raw).select('order_id', 'amount')

    expected = spark.createDataFrame([('A1', 10.50)], 'order_id STRING, amount DOUBLE') \
                    .selectExpr('order_id', 'CAST(amount AS DECIMAL(12,2)) AS amount')
    assertDataFrameEqual(result, expected)
```

## 20.3 The test pyramid for data

| Level | What it checks | Runs where | Speed |
| --- | --- | --- | --- |
| **Unit tests** | One function on tiny hand-made DataFrames | Laptop or CI with local Spark (or Databricks Connect) | Seconds |
| **Integration tests** | A whole job on a small sample in a dev or staging workspace | Databricks | Minutes |
| **Data quality checks** | Real data in production: nulls, ranges, row counts, freshness | Inside pipelines (expectations) or as job tasks | Every run |
| **Monitoring** | Trends over time: volume drops, schema drift | Lakehouse monitoring, alerts | Continuous |

Many unit tests, fewer integration tests, and quality checks on every production run.

## 20.4 Declarative Automation Bundles in depth

Databricks Asset Bundles were renamed **Declarative Automation Bundles** in March 2026. Nothing else changed: still DABs, `databricks.yml`, and `databricks bundle` commands.

| Concept | What it is |
| --- | --- |
| `bundle` | Name and settings of the project |
| `include` | Extra YAML files to merge (for example `resources/*.yml`) |
| `resources` | Jobs, pipelines, dashboards, models, schemas, volumes, and more, defined as code |
| `variables` | Values that change per target (`${var.catalog}`) |
| `targets` | Environments such as `dev`, `staging`, `prod`, each with its workspace, mode, and overrides |
| `mode: development` | Prefixes resource names with your user name, pauses schedules, allows quick iteration |
| `mode: production` | Checks for safer settings, for example that it is deployed from a known Git state and runs as a set identity |
| `run_as` | The identity jobs run as (a service principal in prod) |
| `artifacts` | Things to build before deploy, such as a Python wheel |

**Useful substitutions:** `${bundle.target}`, `${workspace.current_user.short_name}`, `${resources.jobs.daily_sales.id}`, `${var.name}`.

**CLI loop:**

```
databricks bundle init                  # start from a template
databricks bundle validate -t dev       # check the YAML
databricks bundle deploy -t dev         # upload code and create or update resources
databricks bundle run daily_sales -t dev
databricks bundle summary -t dev        # what was deployed and where
databricks bundle destroy -t dev        # remove dev resources
```

## 20.5 CI/CD with GitHub Actions

```
# .github/workflows/deploy.yml
name: deploy
on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.11' }
      - run: pip install -e '.[dev]'
      - run: pytest -q

  deploy-staging:
    needs: test
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    environment: staging
    env:
      DATABRICKS_HOST: ${{ secrets.DATABRICKS_HOST }}
      DATABRICKS_CLIENT_ID: ${{ secrets.SP_CLIENT_ID }}          # service principal, OAuth
      DATABRICKS_CLIENT_SECRET: ${{ secrets.SP_CLIENT_SECRET }}
    steps:
      - uses: actions/checkout@v4
      - uses: databricks/setup-cli@main
      - run: databricks bundle validate -t staging
      - run: databricks bundle deploy -t staging
      - run: databricks bundle run integration_tests -t staging

  deploy-prod:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: prod                     # require a manual approval in GitHub settings
    env:
      DATABRICKS_HOST: ${{ secrets.DATABRICKS_HOST_PROD }}
      DATABRICKS_CLIENT_ID: ${{ secrets.SP_CLIENT_ID_PROD }}
      DATABRICKS_CLIENT_SECRET: ${{ secrets.SP_CLIENT_SECRET_PROD }}
    steps:
      - uses: actions/checkout@v4
      - uses: databricks/setup-cli@main
      - run: databricks bundle deploy -t prod
```

The flow: **pull request → unit tests → merge → deploy to staging → integration tests → approval → deploy to prod.** Nobody deploys to prod from a laptop.

## 20.6 Environment strategies

| Strategy | How | Pros | Cons |
| --- | --- | --- | --- |
| Catalog per environment | `dev`, `staging`, `prod` catalogs in one metastore | Simple, one place to govern | Need strict grants so dev cannot write prod |
| Workspace per environment | Separate workspaces bound to environment catalogs | Strong isolation of compute and users | More admin work |
| Both | Separate workspaces **and** catalogs, with workspace-catalog binding | Strongest isolation | Most setup |

Most mid-size teams use **separate workspaces plus separate catalogs**, with the prod catalog bound only to the prod workspace.

## 20.7 Observability

| Signal | Where |
| --- | --- |
| Job success, duration, retries | Job run history, `system.lakeflow` tables, job notifications |
| Pipeline data quality | Pipeline event log (`event_log()`) |
| Table freshness and volume | A small "health" query per Gold table, or lakehouse monitoring |
| Cost | `system.billing.usage` (Chapter 22) |
| Who did what | `system.access.audit` |

**Example: a freshness check as a job task that fails loudly.**

```
lag_hours = spark.sql("""
    SELECT timestampdiff(HOUR, max(_ingested_at), current_timestamp())
    FROM sales.silver.orders""").first()[0]
if lag_hours is None or lag_hours > 6:
    raise Exception(f'sales.silver.orders is {lag_hours} hours stale')
```

## 20.8 Level up: comparisons

**Ways to run code from outside a workspace:**

| Tool | Use |
| --- | --- |
| Databricks Connect | Run Spark code from your IDE against remote compute; great for unit and integration tests |
| Databricks CLI | Scripts, bundles, automation |
| REST API and SDKs | Custom tooling |
| Terraform provider | Workspace and account infrastructure (workspaces, networking, metastores, groups) |

**Bundles vs Terraform:** bundles are for **project resources** (jobs, pipelines, the code they run). Terraform is for **platform infrastructure** (workspaces, network, metastore, account-level groups). Many teams use both.

## 20.9 Level up: 2026 Professional exam additions

**More testing tools.** `assertSchemaEqual` checks only the schema (column names, types, nullability), which is useful when a test cares about the contract, not the rows. `DataFrame.transform` chains your pure functions so the pipeline reads top to bottom and each step stays testable on its own:

```
from pyspark.testing import assertSchemaEqual

result = raw.transform(clean_orders).transform(daily_revenue)
assertSchemaEqual(result.schema, expected_schema)
```

**Dependencies on serverless.** Serverless notebooks, jobs and pipelines have no cluster libraries. Declare packages in the task's **environment** (in the bundle: an `environments` entry with `dependencies`, then `environment_key` on the task), and pin versions (`pandas==2.2.3`). If a package conflicts with one the runtime already ships, pin a compatible version instead of the latest.

**Serverless performance mode.** Serverless jobs and pipelines can run **performance optimized** (fast startup and execution, costs more) or in **standard** mode (cheaper, may take longer to start). Use standard for scheduled batch work with slack in its deadline, and performance optimized when latency matters.

**Repair runs.** When one task of a job fails, repair the run: only the failed task and its dependants rerun, and you can override parameters for the repair (Ch 10).

## Takeaway notes: Chapter 20

- Logic in pure DataFrame functions; I/O in thin entry points.
- Test with pytest and `assertDataFrameEqual`, using local Spark or Databricks Connect.
- Test pyramid: many unit tests, some integration tests, quality checks on every run.
- Declarative Automation Bundles (formerly Asset Bundles) define resources, variables, and targets; dev mode prefixes names and pauses schedules.
- CI/CD: test on pull request, deploy to staging on merge, approve, deploy to prod with a service principal.
- Isolate environments with separate catalogs, usually also separate workspaces.
- Monitor runs, quality, freshness, cost, and audit logs.

## Self-test: Chapter 20

1. Why separate `clean_orders(df)` from the code that reads the table? *(So it can be unit-tested with tiny DataFrames.)*
2. Which function compares two DataFrames in a test? *(`pyspark.testing.assertDataFrameEqual`.)*
3. What does `mode: development` do to schedules? *(Pauses them.)*
4. Which identity should CI/CD use to deploy to prod? *(A service principal with OAuth credentials.)*
5. Bundles or Terraform to create a new workspace? *(Terraform.)*
6. Name two environment isolation strategies. *(Catalog per environment, workspace per environment, or both.)*

---

← Previous: [Chapter 19: Data modeling and pipeline design patterns](../level-3-practitioner/ch19-data-modeling-patterns.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 21: Governance at scale](ch21-governance-at-scale.md) →
