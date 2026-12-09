# Chapter 10: Jobs, orchestration, and deployment

> **Level:** Level 2: Associate  
> **Time:** 4 h  
> **Before this:** ch09
>
> **You will be able to:**
> - Build multi-task jobs with dependencies and retries
> - Make tasks idempotent
> - Deploy with Declarative Automation Bundles

## 10.1 What a job is

A **job** (product name: **Lakeflow Jobs**, formerly Workflows) runs one or more **tasks** in an order you define. Tasks form a graph, so some run in parallel and some wait for others.

```
                 +--> Task B: clean orders ---+
  Task A: ingest +                             +--> Task D: build gold --> Task E: refresh dashboard
                 +--> Task C: clean customers +
```

Tasks B and C run at the same time after A. Task D waits for both.

## 10.2 Task types

| Task type | Runs | Typical use |
| --- | --- | --- |
| Notebook | A Databricks notebook | Most common building block |
| Python script | A `.py` file | Packaged Python logic |
| Python wheel | A packaged Python library entry point | Production-grade Python code |
| JAR | A Java or Scala program | Existing JVM code |
| SQL | A saved query, alert, dashboard refresh, or SQL file on a SQL warehouse | Reporting steps |
| Pipeline | A declarative pipeline update | Bronze to Gold flows |
| dbt | A dbt project | Teams using dbt |
| Run Job | Another job | Reuse and compose workflows |
| If/else condition | Branches on a value | Run extra steps only when needed |
| For each | Loops a task over a list of inputs | One run per country or table |

## 10.3 Triggers: what starts a job

| Trigger | Starts the job when... |
| --- | --- |
| Scheduled | A time arrives (cron-style, with a time zone) |
| File arrival | New files land in a Unity Catalog volume or external location |
| Table update | A watched table receives changes |
| Continuous | Always: when a run finishes, the next starts |
| Manual or API | Someone clicks Run now, or an outside tool calls the REST API |

## 10.4 Compute for jobs

| Option | Notes |
| --- | --- |
| Serverless compute | No setup, fast start. Recommended where available |
| New job cluster per task | Isolated, but each task pays startup time |
| Shared job cluster | Several tasks in one job share one cluster. Saves startup time and cost |
| Existing all-purpose cluster | Works but costs more and is shared. Avoid for production |
| SQL warehouse | Only for SQL tasks |

## 10.5 Dependencies and Run if conditions

By default a task runs only if all upstream tasks succeeded. You can change this with a **Run if** rule:

| Rule | Task runs when... |
| --- | --- |
| All succeeded (default) | Every upstream task succeeded |
| At least one succeeded | Any upstream task succeeded |
| None failed | No upstream task failed (skipped is fine) |
| All done | Every upstream task finished, regardless of result |
| At least one failed | Any upstream task failed (good for alerting steps) |
| All failed | Every upstream task failed |

## 10.6 Parameters and passing values

- **Job parameters** are defined once for the whole job and are available to every task.
- **Task parameters** apply to one task. A notebook task receives them as **widgets**.
- **Dynamic value references** insert run information: for example `{{job.run_id}}`, `{{job.id}}`, `{{task.name}}`.
- **Task values** pass small results between tasks.

```
# In task 'ingest' (notebook)
dbutils.jobs.taskValues.set(key='rows_loaded', value=1250)

# In a later task
n = dbutils.jobs.taskValues.get(taskKey='ingest', key='rows_loaded', default=0, debugValue=0)
```

## 10.7 Reliability features

| Feature | What it does |
| --- | --- |
| Retries | Automatically re-run a failed task (count and delay are configurable) |
| Timeouts | Stop a task that runs too long |
| Notifications | Email, Slack, and other alerts on start, success, failure, or long runtime |
| Repair run | After a failure, rerun **only the failed tasks and their dependents**, not the whole job |
| Max concurrent runs | Limits how many runs of a job overlap |
| Queueing | Holds a new run instead of skipping it when the limit is reached |

**Example:** a 6-task job fails at task 5. Use *Repair run* so tasks 1 to 4 are not repeated.

## 10.8 Monitoring runs

The **Runs** page shows every run with status, duration, a timeline (Gantt) view of tasks, and per-task output and logs. Set alerts so failures reach you without watching the page.

Two monitoring skills the 2026 exam tests:

- **Run history:** the job's runs list and duration chart let you compare today's run time with the usual baseline. A run that suddenly takes twice as long points to new data volume, skew or a changed upstream source.
- **Task graph:** in a failed run, the DAG view shows which task failed first. Downstream tasks show as *upstream failed* or skipped; fix the first red task, then use **Repair run**.

## 10.9 Developer and deployment tools

| Tool | Purpose |
| --- | --- |
| Databricks CLI | Control the workspace from a terminal and scripts |
| REST API and SDKs | Automate from code (Python, Java, Go) |
| Terraform provider | Manage workspaces, clusters, and permissions as infrastructure code |
| Declarative Automation Bundles (formerly Databricks Asset Bundles) | Define jobs, pipelines, and notebooks in YAML and deploy to many environments |
| Git folders | Version control inside the workspace |

**Declarative Automation Bundles** (DABs, formerly Databricks Asset Bundles) are the recommended way to ship projects. Key commands: `databricks bundle validate`, `databricks bundle deploy`, `databricks bundle run`, `databricks bundle destroy`.

```
# databricks.yml
bundle:
  name: coffee_pipeline

resources:
  jobs:
    nightly_etl:
      name: nightly-etl
      tasks:
        - task_key: ingest
          notebook_task:
            notebook_path: ./notebooks/ingest.py
        - task_key: build_gold
          depends_on:
            - task_key: ingest
          notebook_task:
            notebook_path: ./notebooks/gold.py

targets:
  dev:
    mode: development
    default: true
  prod:
    mode: production
```

**Typical CI/CD flow:** developer pushes to a Git branch, a pull request triggers `bundle validate` and tests, merging to main triggers `bundle deploy` to production.

## 10.10 Best practices

- Use serverless or job compute for production, never a shared interactive cluster.
- Keep tasks small and single-purpose so repairs are cheap.
- Make tasks **idempotent** (safe to rerun): use MERGE, COPY INTO, or Auto Loader instead of plain INSERT.
- Store secrets in secret scopes, configuration in parameters.
- Add failure notifications and sensible timeouts.

## 10.11 Level up: examples, comparisons, and traps

**Worked example: one job that loops over countries.** A **For each** task runs a nested task once per item, in parallel.

```
Job: daily_sales
  Task 1  get_countries   (notebook)  -> dbutils.jobs.taskValues.set('countries', ['ID', 'SG', 'MY'])
  Task 2  load_country    (For each)
            inputs:      {{tasks.get_countries.values.countries}}
            concurrency: 3
            nested task: notebook ingest_country with parameter country = {{input}}
  Task 3  build_gold      (depends on Task 2, Run if: All succeeded)
```

Adding a fourth country now means changing data, not the job definition.

**Worked example: a bundle with variables and two targets.**

```
# databricks.yml
bundle:
  name: coffee_pipeline

variables:
  catalog:
    description: Catalog to write to
    default: dev_catalog

resources:
  jobs:
    daily_sales:
      name: daily_sales_${bundle.target}
      tasks:
        - task_key: ingest
          notebook_task:
            notebook_path: ./src/ingest.py
            base_parameters:
              catalog: ${var.catalog}

targets:
  dev:
    mode: development          # prefixes names with your user, pauses schedules
    default: true
  prod:
    mode: production
    variables:
      catalog: prod_catalog
    run_as:
      service_principal_name: 'sp-coffee-prod'   # prod runs as a robot account, not a person
```

```
databricks bundle validate
databricks bundle deploy -t dev
databricks bundle run daily_sales -t dev
databricks bundle deploy -t prod
```

**Secrets in bundles.** Never write a password into `databricks.yml` or a notebook. Declare a variable and supply its value at deploy time from an environment variable named `BUNDLE_VAR_<name>` (for example in your CI system's secret store), or read it at run time with `dbutils.secrets.get`.

```
variables:
  db_password:
    description: Supplied by CI, never committed
```

```
export BUNDLE_VAR_db_password="$CI_SECRET"
databricks bundle deploy -t prod
```

**Comparison: Lakeflow Jobs vs external orchestrators.**

| | Lakeflow Jobs | Apache Airflow | Azure Data Factory |
| --- | --- | --- | --- |
| Where it runs | Inside Databricks | Separate service you run (or managed) | Azure service |
| Strength | Native tasks, lineage, no extra infra | Orchestrates many systems, huge plugin ecosystem | Low-code copy activities in Azure |
| Databricks integration | Native | Databricks operators | Databricks activities |
| Choose when | Most work is in Databricks | Many non-Databricks systems to coordinate | Azure-centric, low-code teams |

**Common traps:**

- **Retries are not safe on non-idempotent tasks.** A retried `INSERT INTO` duplicates data. Use MERGE or overwrite patterns.
- `Run if: All done` runs even after failures; it is meant for cleanup and notifications.
- Repair run re-runs only failed tasks and the tasks after them. It does not re-run successful upstream tasks.
- Production jobs should run as a **service principal**. If they run as a person, they break when that person leaves.
- Bundle `mode: development` pauses schedules on purpose. Do not wonder why a dev job never fires.

**Drill questions:**

1. *You must run the same notebook for 40 store IDs in parallel, with at most 8 at once. Which task type?* For each, with concurrency 8.
2. *Which bundle setting makes prod runs use a robot identity?* `run_as` with a service principal.
3. *A task failed at step 4 of 6. How do you re-run only steps 4 to 6?* Repair run.
4. *How does a task read a value set by an earlier task?* `dbutils.jobs.taskValues.get` or the `{{tasks.<key>.values.<name>}}` reference.

## Takeaway notes: Chapter 10

- A job is a graph of tasks. Types include notebook, SQL, pipeline, wheel, dbt, Run Job, If/else, For each.
- Triggers: scheduled, file arrival, table update, continuous, manual or API.
- Run if rules let a task react to upstream failures.
- Repair run reruns only failed tasks and dependents.
- Task values pass results between tasks. Parameters arrive as widgets.
- Declarative Automation Bundles (`databricks.yml`) deploy projects across environments; secrets come from `BUNDLE_VAR_` environment variables or secret scopes.
- Compare run durations in the run history; in a failed run, fix the first failed task in the graph.
- Idempotent tasks make retries safe.

## Self-test: Chapter 10

1. *A job should start when a new file lands. Which trigger?* File arrival.
2. *Task 5 of 6 failed. How do you avoid rerunning tasks 1 to 4?* Repair run.
3. *How does a notebook task receive a parameter?* As a widget.
4. *Which task runs only after upstream failures, for alerting?* A task with Run if set to at least one failed (or all failed).
5. *Which tool deploys the same project to dev and prod from YAML?* Declarative Automation Bundles (formerly Databricks Asset Bundles).

---

← Previous: [Chapter 9: Medallion architecture and declarative pipelines](ch09-medallion-and-pipelines.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 11: Unity Catalog, security, and sharing](ch11-unity-catalog-and-security.md) →
