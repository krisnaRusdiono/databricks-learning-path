// Lesson for level-4-advanced/ch20-production-engineering.md.
LESSONS.push({
  id: 'ch20',
  title: 'Ch 20: Production engineering',
  intro: 'Turning notebooks into a project you can trust: pure, testable transformations, pytest with assertDataFrameEqual, the test pyramid for data, Declarative Automation Bundles in depth, CI/CD with GitHub Actions, environment isolation and observability.',
  missions: [
    {type: 'mcq', title: 'Where does the code go?', hint: 'A typical bundle project layout. Which file or folder?',
     options: ['databricks.yml', 'resources/*.job.yml', 'src/coffee/transforms.py', 'src/notebooks/ingest.py', 'tests/conftest.py', '.github/workflows/deploy.yml'],
     items: [
      {q: 'A pure function: DataFrame in, DataFrame out, no reading or writing.', a: 2, why: 'Business logic lives in the package so tests can import it.'},
      {q: 'A thin entry point that reads widgets, calls the package and writes the table.', a: 3, why: 'I/O, widgets and dbutils stay in entry points.'},
      {q: 'The shared Spark session fixture for every test.', a: 4, why: 'pytest loads conftest.py automatically.'},
      {q: 'Targets (dev, prod), variables and includes for the whole project.', a: 0, why: 'The root of the bundle.'},
      {q: 'The definition of the daily_sales job, split out because it grew.', a: 1, why: 'Merged into the bundle with include.'},
      {q: 'Run tests on every pull request and deploy on merge.', a: 5, why: 'The CI/CD pipeline.'}],
     explain: `<pre><code>coffee_pipeline/
  databricks.yml              # the bundle: jobs, pipelines, targets
  resources/daily_sales.job.yml
  src/coffee/transforms.py    # pure functions
  src/coffee/io.py            # reading and writing tables
  src/notebooks/ingest.py     # thin entry points
  tests/conftest.py           # Spark fixture
  tests/test_transforms.py
  pyproject.toml              # dependencies, wheel build
  .github/workflows/deploy.yml</code></pre>
      <p><b>The key rule:</b> logic in pure functions, I/O in thin entry points. Pure functions are easy to test; entry points are hard.</p>`},

    {type: 'mcq', title: 'Testing transformations', hint: 'Reading a pytest unit test.',
     items: [
      {q: 'Why separate <code>clean_orders(df)</code> from the code that reads the table?', o: ['It runs faster', 'So it can be unit-tested with tiny hand-made DataFrames', 'Spark requires it', 'To save storage'], a: 1, why: 'No table, no workspace, just data in and data out.'},
      {q: 'Which function compares a result DataFrame with the expected one?', o: ['df.equals()', 'pyspark.testing.assertDataFrameEqual', 'assert df == expected', 'display()'], a: 1, why: 'It compares schema and rows, and prints a readable diff on failure.'},
      {q: 'The test feeds a duplicate row and a row with no order_id into clean_orders. What should the result hold?', o: ['3 rows', 'Only A1, once', 'Only the null row', 'Nothing'], a: 1, why: 'The function drops null ids and duplicates; the test proves it.'},
      {q: 'Where can the <code>spark</code> fixture come from?', o: ['Only a real cluster', 'Local Spark (local[2]) or Databricks Connect against a workspace', 'Only Photon', 'A SQL warehouse'], a: 1, why: 'Local Spark is fastest for CI; Databricks Connect runs against real compute.'},
      {q: 'A 400-line notebook full of display() and dbutils calls needs tests. Best first refactor?', o: ['Add more display() calls', 'Move the transformations into pure functions in a module; keep I/O in the notebook', 'Rewrite it in SQL', 'Run it twice and compare'], a: 1, why: 'You cannot test what is tangled with I/O.'}],
     explain: `<pre><code>def test_clean_orders_drops_nulls_and_duplicates(spark):
    raw = spark.createDataFrame(
        [('A1', '10.50', '2025-01-01 09:00:00'),
         ('A1', '10.50', '2025-01-01 09:00:00'),     # duplicate
         (None, '5.00',  '2025-01-01 10:00:00')],    # missing id
        'order_id STRING, amount STRING, order_ts STRING')
    result = clean_orders(raw).select('order_id', 'amount')
    expected = ...   # one row: A1, 10.50
    assertDataFrameEqual(result, expected)</code></pre>`},

    {type: 'mcq', title: 'The test pyramid for data', hint: 'Which level of checking?',
     options: ['Unit test', 'Integration test', 'Data quality check', 'Monitoring'],
     items: [
      {q: 'One function on three hand-made rows, in seconds, on a laptop or in CI.', a: 0, why: 'Have many of these.'},
      {q: 'Run the whole job on a small sample in a staging workspace and check row counts.', a: 1, why: 'Minutes, on Databricks; fewer of these.'},
      {q: 'Every production run: fail if amount is negative or order_id is null.', a: 2, why: 'Expectations in pipelines, or a job task.'},
      {q: 'Daily row counts slowly dropped 30% over two months.', a: 3, why: 'Trends over time: lakehouse monitoring and alerts.'},
      {q: 'Raise an error if silver.orders has not been updated for 6 hours.', a: 2, why: 'A freshness check as a job task that fails loudly.'}],
     explain: `<p>Many unit tests, fewer integration tests, quality checks on every production run, monitoring for trends.</p>
      <pre><code>lag_hours = spark.sql("""
    SELECT timestampdiff(HOUR, max(_ingested_at), current_timestamp())
    FROM sales.silver.orders""").first()[0]
if lag_hours is None or lag_hours &gt; 6:
    raise Exception(f'sales.silver.orders is {lag_hours} hours stale')</code></pre>`},

    {type: 'mcq', title: 'Bundles in depth', hint: 'databricks.yml concepts and the CLI loop.',
     items: [
      {q: 'You run <code>databricks bundle deploy -t dev</code>. The job name starts with your user name and its schedule is paused. Why?', o: ['A bug', 'The dev target uses mode: development', 'You lack permissions', 'The job failed'], a: 1, why: 'Development mode prefixes names and pauses schedules so dev copies never collide or run by surprise.'},
      {q: 'Which bundle setting makes prod jobs run as a service principal?', o: ['artifacts', 'run_as', 'include', 'variables'], a: 1, why: 'Never run prod as a person.'},
      {q: 'The catalog is dev_sales in dev and prod_sales in prod. How?', o: ['Two copies of the YAML', 'A variable (${var.catalog}) overridden per target', 'An if statement in the notebook', 'Edit before each deploy'], a: 1, why: 'Targets override variables.'},
      {q: 'Build a Python wheel before deploying.', o: ['artifacts', 'resources', 'targets', 'run_as'], a: 0, why: 'Built and uploaded by deploy.'},
      {q: 'Check the YAML without deploying anything.', o: ['bundle run', 'bundle validate', 'bundle destroy', 'bundle summary'], a: 1, why: 'validate, deploy, run, summary, destroy.'},
      {q: 'Bundles or Terraform to create a new workspace, networking and the metastore?', o: ['Bundles', 'Terraform', 'Either', 'Neither'], a: 1, why: 'Bundles are for project resources (jobs, pipelines, code); Terraform for platform infrastructure.'}],
     explain: `<p>Bundle concepts: <code>bundle</code>, <code>include</code>, <code>resources</code>, <code>variables</code>, <code>targets</code>, <code>mode: development</code> / <code>production</code>, <code>run_as</code>, <code>artifacts</code>. Substitutions: <code>\${bundle.target}</code>, <code>\${workspace.current_user.short_name}</code>, <code>\${resources.jobs.daily_sales.id}</code>, <code>\${var.name}</code>.</p>
      <p>Databricks Asset Bundles were renamed Declarative Automation Bundles in March 2026 (Ch 10). Still DABs, still <code>databricks.yml</code>, same CLI commands.</p>`},

    {type: 'order', title: 'The CI/CD flow', hint: 'Put a change on its way to production in order.',
     steps: ['Open a pull request', 'Unit tests run in CI', 'Merge to main', 'Deploy the bundle to staging', 'Run integration tests in staging', 'Manual approval', 'Deploy to prod as a service principal'],
     doneMsg: 'Nobody deploys to prod from a laptop.',
     explain: `<pre><code>jobs:
  test:            # on every pull request: pip install, pytest
  deploy-staging:  # needs: test; only on push to main
    env:
      DATABRICKS_CLIENT_ID: \${{ secrets.SP_CLIENT_ID }}       # service principal, OAuth
      DATABRICKS_CLIENT_SECRET: \${{ secrets.SP_CLIENT_SECRET }}
    steps: bundle validate, bundle deploy -t staging, bundle run integration_tests
  deploy-prod:     # needs: deploy-staging; environment: prod (manual approval)
    steps: bundle deploy -t prod</code></pre>`},

    {type: 'tf', title: 'Environments and observability', hint: 'True or false?',
     items: [
      {q: 'CI/CD should deploy to prod using a personal access token of the team lead.', a: false, why: 'Use a service principal with OAuth credentials (client ID and secret) stored as CI secrets.'},
      {q: 'Separate workspaces plus separate catalogs, with the prod catalog bound only to the prod workspace, is the strongest common isolation.', a: true, why: 'Most mid-size teams use both.'},
      {q: 'A catalog per environment in one metastore needs strict grants so dev cannot write prod.', a: true, why: 'Simple, but the isolation is only as good as the grants.'},
      {q: 'system.access.audit answers "who did what".', a: true, why: 'Cost lives in system.billing.usage; job runs in system.lakeflow tables.'},
      {q: 'Databricks Connect is for infrastructure like workspaces and networks.', a: false, why: 'Connect runs Spark code from your IDE against remote compute; Terraform does infrastructure.'}],
     explain: `<p>Observability map: job runs (run history, <code>system.lakeflow</code>, notifications), pipeline quality (<code>event_log()</code>), freshness (health query or lakehouse monitoring), cost (<code>system.billing.usage</code>), audit (<code>system.access.audit</code>).</p>`},

    {type: 'mcq', title: '2026 exam additions', hint: 'Newer objectives on the Professional exam.',
     items: [
      {q: 'A test must prove the output has the agreed columns and types, whatever the rows.', o: ['assertDataFrameEqual', 'assertSchemaEqual', 'df.count()', 'display()'], a: 1, why: 'Schema only: the contract with downstream consumers.'},
      {q: 'Chain clean_orders and daily_revenue so the pipeline reads top to bottom.', o: ['raw.transform(clean_orders).transform(daily_revenue)', 'A for loop over notebooks', '%run twice', 'A UNION'], a: 0, why: 'DataFrame.transform keeps every step a pure, testable function.'},
      {q: 'A serverless job task needs pandas 2.2. Where do you declare it?', o: ['Cluster libraries', 'The task\'s environment dependencies (environment_key in the bundle), with a pinned version', 'pip install in every cell', 'The init script'], a: 1, why: 'Serverless has no cluster libraries; pin versions to avoid conflicts with the runtime.'},
      {q: 'A nightly serverless batch job has hours of slack. Which mode saves money?', o: ['Performance optimized', 'Standard mode', 'Continuous', 'Photon off'], a: 1, why: 'Standard is cheaper but may start slower; use performance optimized when latency matters.'},
      {q: 'One of five tasks failed. Fastest safe recovery?', o: ['Rerun the whole job', 'Repair the run: only the failed task and its dependants rerun, with parameter overrides if needed', 'Delete the job', 'Run tasks by hand'], a: 1, why: 'Successful tasks are not repeated.'}],
     explain: `<pre><code>result = raw.transform(clean_orders).transform(daily_revenue)
assertSchemaEqual(result.schema, expected_schema)</code></pre>`},

    {type: 'check', title: 'Do it for real', hint: 'Needs Python and the Databricks CLI on your computer. If you cannot install them, read each step and write down what you would do.',
     tasks: [
      {title: 'Start a bundle from a template', how: '<pre><code>databricks auth login --host https://&lt;your-workspace&gt;\ndatabricks bundle init default-python\ncd &lt;project_name&gt;</code></pre>Look at databricks.yml, resources/ and src/: it is the Ch 20 layout.'},
      {title: 'Write a pure function', how: 'In src/&lt;project&gt;/, add <code>clean_orders(df)</code> from the lesson: filter null order_id, cast amount, dropDuplicates on order_id.'},
      {title: 'Test it locally', how: '<pre><code>pip install pyspark pytest\npytest -q</code></pre>Add the duplicate-and-null test from the lesson. Make it fail once on purpose (expect 2 rows) to see the diff.'},
      {title: 'Validate and deploy to dev', how: '<pre><code>databricks bundle validate -t dev\ndatabricks bundle deploy -t dev\ndatabricks bundle summary -t dev</code></pre>In the workspace, find the job: its name is prefixed with your user name and its schedule is paused.'},
      {title: 'Run, then clean up', how: '<pre><code>databricks bundle run -t dev &lt;job_key&gt;\ndatabricks bundle destroy -t dev</code></pre>The job key is the name under <code>resources: jobs:</code> in the YAML.'}],
     explain: `<p>You went from template to tested, deployed and removed project. Capstone 3 adds CI/CD and a prod target on top.</p>`}
  ],
  summary: `
    <h3>Project shape</h3>
    <p>Logic in pure DataFrame functions in a package; reading, writing, widgets and dbutils in thin entry points. Layout: databricks.yml, resources/, src/, tests/, pyproject.toml, CI workflow.</p>
    <h3>Testing</h3>
    <p>pytest with a Spark fixture (local Spark or Databricks Connect) and <code>assertDataFrameEqual</code>. Pyramid: many unit tests, some integration tests, quality checks on every run, monitoring for trends.</p>
    <h3>Bundles (Declarative Automation Bundles)</h3>
    <p>bundle, include, resources, variables, targets, mode development (prefix names, pause schedules) or production, run_as a service principal, artifacts. CLI: validate, deploy, run, summary, destroy. Bundles for project resources; Terraform for workspaces, network, metastore.</p>
    <h3>CI/CD and environments</h3>
    <p>PR → unit tests → merge → staging → integration tests → approval → prod, authenticated as a service principal with OAuth. Isolate with separate catalogs, usually also separate workspaces with catalog binding.</p>
    <h3>Observability</h3>
    <p>Run history and system.lakeflow, pipeline event log, freshness checks that fail loudly, system.billing.usage, system.access.audit.</p>`
});
