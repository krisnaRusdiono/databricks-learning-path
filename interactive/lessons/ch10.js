// Lesson for level-2-associate/ch10-jobs-and-deployment.md.
// Exam: Section 4, Lakeflow Jobs (16%); Section 5, CI/CD (10%); Section 6 (run history).
LESSONS.push({
  id: 'ch10',
  title: 'Ch 10: Jobs and deployment',
  intro: 'Lakeflow Jobs (formerly Workflows): task types, triggers, compute, Run if rules, parameters and task values, reliability, monitoring, then shipping it all with Git and Declarative Automation Bundles.',
  missions: [
    {type: 'mcq', title: 'Read the task graph', hint: 'A ingests; B (clean orders) and C (clean customers) depend on A; D (build Gold) depends on B and C; E refreshes the dashboard after D.',
     items: [
      {q: 'Which tasks run at the same time?', o: ['A and B', 'B and C', 'D and E', 'None'], a: 1, why: 'Both wait only for A.'},
      {q: 'C fails. With default settings, does D run?', o: ['Yes', 'No: by default a task runs only if all upstream tasks succeeded', 'Only half of it', 'It retries B'], a: 1, why: 'The default Run if rule is All succeeded.'},
      {q: 'You want task F to send an alert only when something upstream failed. Run if rule?', o: ['All succeeded', 'At least one failed', 'All done', 'None failed'], a: 1, why: 'All failed is the stricter version.'},
      {q: 'A cleanup task must run whatever happened upstream.', o: ['All done', 'All succeeded', 'At least one succeeded', 'None failed'], a: 0, why: 'All done runs even after failures.'},
      {q: 'Task B is skipped by an if/else branch. D uses "None failed". Does D run?', o: ['Yes: skipped is not failed', 'No', 'Only if B is retried', 'It errors'], a: 0, why: 'None failed tolerates skipped tasks.'}],
     explain: `<pre><code>                 +--> B: clean orders ---+
  A: ingest -----+                       +--> D: build gold --> E: refresh dashboard
                 +--> C: clean customers +</code></pre>
      <p>Run if: All succeeded (default), At least one succeeded, None failed, All done, At least one failed, All failed.</p>`},

    {type: 'mcq', title: 'Task types and control flow', hint: 'Which task type?',
     options: ['Notebook', 'Pipeline', 'SQL', 'Run Job', 'If/else condition', 'For each', 'Python wheel', 'dbt'],
     items: [
      {q: 'Refresh a dashboard or run a saved query on a SQL warehouse.', a: 2, why: 'SQL tasks run queries, alerts, dashboard refreshes and SQL files.'},
      {q: 'Run the Bronze-to-Gold declarative pipeline as a step.', a: 1, why: 'A pipeline update.'},
      {q: 'Run the same notebook for 40 store IDs, at most 8 at once.', a: 5, why: 'For each with concurrency 8, inputs from a list or a task value.'},
      {q: 'Only run the backfill step when a parameter says full_reload = true.', a: 4, why: 'Branching.'},
      {q: 'Reuse an existing job as one step of a bigger job.', a: 3, why: 'Compose workflows.'},
      {q: 'Production-grade packaged Python code with an entry point.', a: 6, why: 'Python script tasks run a .py file; wheels are packaged libraries.'},
      {q: 'The team\'s transformations live in a dbt project.', a: 7, why: 'Native dbt task.'}],
     explain: `<p>Task types: notebook, Python script, Python wheel, JAR, SQL (query, alert, dashboard, file), pipeline, dbt, Run Job, If/else condition, For each. Control flow (branching with if/else, looping with for each, retries) is an explicit 2026 exam objective.</p>`},

    {type: 'mcq', title: 'Triggers and compute', hint: 'What starts the job, and what runs it?',
     items: [
      {q: 'Start the job when new files land in a volume.', o: ['Scheduled', 'File arrival', 'Table update', 'Continuous'], a: 1, why: 'A data-driven trigger.'},
      {q: 'Start the Gold job whenever the Silver table changes.', o: ['Scheduled', 'File arrival', 'Table update', 'Manual'], a: 2, why: 'Data-driven again.'},
      {q: 'Finance needs the report every weekday at 06:00 Jakarta time.', o: ['Scheduled (cron with a time zone)', 'Table update', 'Continuous', 'File arrival'], a: 0, why: 'Time-based.'},
      {q: 'Upstream data arrives at unpredictable times. Time-based or data-driven trigger?', o: ['Time-based: run hourly just in case', 'Data-driven: file arrival or table update', 'Manual', 'Continuous always'], a: 1, why: 'The exam asks you to choose by data availability and dependencies.'},
      {q: 'Best compute for a production job, where available?', o: ['An existing all-purpose cluster', 'Serverless (or a job cluster)', 'A SQL warehouse for Python tasks', 'Your laptop'], a: 1, why: 'Several tasks can share one job cluster to save start-up time.'}],
     explain: `<p>Triggers: scheduled, file arrival, table update, continuous, manual or API. Compute: serverless (recommended), new job cluster per task, shared job cluster, existing all-purpose cluster (avoid for production), SQL warehouse (SQL tasks only).</p>`},

    {type: 'mcq', title: 'Parameters, values and reliability', hint: 'Passing data and surviving failures.',
     items: [
      {q: 'How does a notebook task receive a task parameter?', o: ['As an environment variable', 'As a widget', 'As a temp view', 'It cannot'], a: 1, why: 'Read it with dbutils.widgets.get. Job parameters apply to every task.'},
      {q: 'Task "ingest" loaded 1,250 rows. How does a later task read it?', o: ['dbutils.jobs.taskValues.get(taskKey="ingest", key="rows_loaded", default=0)', 'A global variable', 'print()', 'dbutils.widgets.get("ingest")'], a: 0, why: 'Or the reference {{tasks.ingest.values.rows_loaded}}.'},
      {q: 'Insert the run ID into a parameter value.', o: ['{{job.run_id}}', '$RUN_ID', '%run_id', 'run_id()'], a: 0, why: 'Dynamic value references: {{job.id}}, {{task.name}} and more.'},
      {q: 'Task 5 of 6 failed. Re-run without repeating tasks 1 to 4.', o: ['Run now', 'Repair run', 'Delete the job', 'Retry all'], a: 1, why: 'Repair reruns only failed tasks and their dependents.'},
      {q: 'A task with <code>INSERT INTO</code> has 3 automatic retries. Risk?', o: ['None', 'Each retry can duplicate data: the task is not idempotent', 'Slower dashboards', 'Lost permissions'], a: 1, why: 'Use MERGE, COPY INTO, Auto Loader or overwrite patterns.'},
      {q: 'A new run starts while the last is still running and the limit is 1. Keep it instead of skipping it.', o: ['Queueing', 'Timeouts', 'Repair', 'Notifications'], a: 0, why: 'Max concurrent runs sets the limit; queueing holds the extra run.'}],
     explain: `<pre><code># task "ingest"
dbutils.jobs.taskValues.set(key="rows_loaded", value=1250)
# later task
n = dbutils.jobs.taskValues.get(taskKey="ingest", key="rows_loaded", default=0, debugValue=0)</code></pre>
      <p>Reliability: retries (count and delay), timeouts, notifications (email, Slack…), repair run, max concurrent runs, queueing. Best practices: serverless or job compute, small single-purpose tasks, idempotent writes, secrets in scopes, notifications and timeouts.</p>`},

    {type: 'mcq', title: 'Monitor and troubleshoot', hint: 'New on the 2026 exam: run history and the task graph.',
     items: [
      {q: 'Is today\'s run unusually slow? Where do you look?', o: ['DESCRIBE HISTORY', 'The job\'s run history: compare duration with past runs', 'The SQL editor', 'Catalog Explorer'], a: 1, why: 'A sudden doubling points to new data volume, skew or a changed source.'},
      {q: 'In a failed run, five tasks are red or grey. Which do you fix first?', o: ['The last one', 'The first failed task in the graph; the others show upstream failed or skipped', 'All at once', 'The fastest one'], a: 1, why: 'Then Repair run.'},
      {q: 'How do you learn about failures without watching the page?', o: ['Refresh hourly', 'Failure notifications (email, Slack, webhooks)', 'Ask a colleague', 'DESCRIBE DETAIL'], a: 1, why: 'Also alerts on long runtimes.'}],
     explain: `<p>The Runs page: status, duration, a timeline (Gantt) of tasks, per-task output and logs. Track run times and failure rates; compare against the historical baseline; read the DAG to find the upstream blocker.</p>`},

    {type: 'mcq', title: 'Git and bundles', hint: 'CI/CD is 10% of the exam.',
     items: [
      {q: 'The current name of Databricks Asset Bundles?', o: ['Lakeflow Bundles', 'Declarative Automation Bundles', 'Unity Bundles', 'Databricks Packages'], a: 1, why: 'Still called DABs, defined in databricks.yml.'},
      {q: 'Same codebase, different catalog per environment. Which bundle feature?', o: ['A variable with per-target overrides', 'Two repositories', 'A temp view', 'A widget only'], a: 0, why: 'variables: catalog: default dev_catalog; targets: prod: variables: catalog: prod_catalog.'},
      {q: 'Keep a database password out of databricks.yml during an automated deploy.', o: ['Commit it in passwords.txt', 'Declare a variable and set it from an environment variable named BUNDLE_VAR_&lt;name&gt; (from the CI secret store)', 'spark.conf.set in the notebook', 'A bundle encrypt command'], a: 1, why: 'Or read it at run time with dbutils.secrets.get. This mirrors an official sample question.'},
      {q: 'Which command checks the bundle configuration without deploying?', o: ['databricks bundle validate', 'databricks bundle run', 'databricks bundle destroy', 'git push'], a: 0, why: 'Then deploy -t dev, run, deploy -t prod.'},
      {q: 'Your dev-target job never fires on its schedule. Why?', o: ['A bug', 'mode: development pauses schedules on purpose', 'Missing GRANT', 'Wrong time zone'], a: 1, why: 'It also prefixes resource names with your user.'},
      {q: 'Prod jobs should run as…', o: ['The engineer who deployed them', 'A service principal (run_as)', 'An admin user', 'Anonymous'], a: 1, why: 'People leave; robot identities do not.'},
      {q: 'A typical CI/CD flow is…', o: ['Edit in prod directly', 'Push a branch → pull request runs bundle validate and tests → merge to main runs bundle deploy to prod', 'Email notebooks', 'Deploy from a laptop on Fridays'], a: 1, why: 'Git folders let you branch, commit, push and open pull requests from the workspace.'}],
     explain: `<pre><code># databricks.yml
bundle:
  name: coffee_pipeline
variables:
  catalog:
    default: dev_catalog
resources:
  jobs:
    daily_sales:
      name: daily_sales_\${bundle.target}
      tasks:
        - task_key: ingest
          notebook_task:
            notebook_path: ./src/ingest.py
            base_parameters:
              catalog: \${var.catalog}
targets:
  dev:
    mode: development     # prefixes names, pauses schedules
    default: true
  prod:
    mode: production
    variables:
      catalog: prod_catalog
    run_as:
      service_principal_name: sp-coffee-prod</code></pre>
      <p>Commands: databricks bundle validate, deploy -t dev, run daily_sales -t dev, deploy -t prod, destroy. Other tools: CLI, REST API and SDKs, Terraform, Git folders. External orchestrators (Airflow, Azure Data Factory) fit when many non-Databricks systems must be coordinated.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Jobs work in Free Edition. Bundles need the Databricks CLI on your computer (optional step).',
     tasks: [
      {title: 'Make two small notebooks', how: 'ingest: <pre><code>dbutils.widgets.text("country", "ID")\ncountry = dbutils.widgets.get("country")\ndbutils.jobs.taskValues.set(key="rows_loaded", value=len(country) * 100)\nprint(f"loaded {country}")</code></pre>report: <pre><code>n = dbutils.jobs.taskValues.get(taskKey="ingest", key="rows_loaded", default=0, debugValue=0)\nprint(f"ingest loaded {n} rows")</code></pre>'},
      {title: 'Build a 2-task job', how: 'Jobs &amp; Pipelines → Create → Job. Task ingest (notebook, parameter country = SG), task report depending on ingest. Run it and read both outputs.'},
      {title: 'Add a failure path', how: 'Add task alert_on_failure (any small notebook) depending on ingest with Run if = At least one failed. Break ingest (e.g. 1/0), run, then fix it and use Repair run.'},
      {title: 'Try a For each', how: 'Replace ingest with a For each task over ["ID", "SG", "MY"], concurrency 3, passing {{input}} as country.'},
      {title: 'Add a file arrival trigger', how: 'Trigger: File arrival on /Volumes/workspace/default/demo/landing. Drop a file and watch a run start.'},
      {title: 'Read the run history', how: 'Open the job\'s runs list and compare durations. Find the failed run and its first red task.'},
      {title: 'Optional: a bundle', how: 'Install the Databricks CLI, then <code>databricks bundle init</code>, <code>databricks bundle validate</code>, <code>databricks bundle deploy -t dev</code>.'}],
     explain: `<p>You built a multi-task job with parameters, task values, a failure path, repair, a loop and a data-driven trigger, then read its history.</p>`}
  ],
  summary: `
    <h3>Jobs</h3>
    <p>Lakeflow Jobs (formerly Workflows): a graph of tasks. Types: notebook, Python script, wheel, JAR, SQL, pipeline, dbt, Run Job, If/else, For each. Triggers: scheduled, file arrival, table update, continuous, manual/API; choose time-based vs data-driven by data availability. Compute: serverless or job clusters (shared job cluster saves start-up); not all-purpose for production.</p>
    <h3>Flow and data</h3>
    <p>Run if: All succeeded (default), At least one succeeded, None failed, All done, At least one failed, All failed. Job parameters vs task parameters (widgets), dynamic references ({{job.run_id}}), task values between tasks.</p>
    <h3>Reliability and monitoring</h3>
    <p>Retries (only safe when idempotent), timeouts, notifications, repair run, max concurrent runs, queueing. Run history for duration trends; the task graph for the first failure.</p>
    <h3>CI/CD</h3>
    <p>Git folders: branch, commit, push, pull request. Declarative Automation Bundles (formerly Databricks Asset Bundles): databricks.yml with resources, variables and targets; development mode pauses schedules and prefixes names; prod run_as a service principal; secrets via BUNDLE_VAR_ or secret scopes; validate, deploy, run, destroy in CI.</p>`
});
