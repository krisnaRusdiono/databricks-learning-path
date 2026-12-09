// Lesson for level-1-explorer/ch02-compute.md.
// Exam: Section 1 (compute selection) and Section 6 (startup failures, library conflicts, OOM).
LESSONS.push({
  id: 'ch02',
  title: 'Ch 2: Compute',
  intro: 'The machines that run your work: which type to pick, how access modes and runtimes work, what it costs, how to size it, and how to diagnose it when it breaks.',
  missions: [
    {type: 'reveal', title: 'The compute menu', hint: 'Five kinds of compute. Open each.',
     cards: [
      {label: 'Interactive', title: 'All-purpose compute', rows: {'What': 'A cluster you start and share by hand.', 'Best for': 'Development, exploration, notebooks.', 'Watch out': 'Runs until stopped or auto-terminated. Costs more per unit of work than job compute.'}},
      {label: 'Production', title: 'Job compute', rows: {'What': 'Created automatically for one job run, deleted after.', 'Best for': 'Scheduled production pipelines.', 'Why': 'Cheaper, isolated, recommended for scheduled work.'}},
      {label: 'SQL and BI', title: 'SQL warehouse', rows: {'What': 'Compute tuned for SQL and dashboards.', 'Flavours': 'Classic and Pro run in your cloud account and start in minutes. Serverless runs in Databricks\' account and starts in seconds.'}},
      {label: 'Managed for you', title: 'Serverless compute', rows: {'What': 'Databricks-managed compute for notebooks, jobs and pipelines. Starts in seconds.', 'Note': 'No cluster configuration. The only kind in Free Edition.'}},
      {label: 'Faster starts', title: 'Instance pool', rows: {'What': 'Idle, ready-to-use VMs that clusters grab.', 'Cost': 'No DBU charge while idle, but your cloud provider still bills the idle VMs.'}}],
     explain: `<p><b>Rule of thumb:</b> develop on all-purpose or serverless, run production on job compute or serverless, give analysts a SQL warehouse (serverless if you can).</p>
      <pre><code>          DRIVER   plans the job, collects results
       /    |    \\
   WORKER WORKER WORKER   each processes a slice of the data</code></pre>`},

    {type: 'mcq', title: 'Pick the compute', hint: 'The decision guide, as exam questions.',
     options: ['All-purpose or serverless', 'Job compute or serverless jobs', 'Serverless SQL warehouse', 'Single node cluster', 'Instance pool or serverless', 'Cluster policy plus auto termination'],
     items: [
      {q: 'Exploring a new dataset in a notebook.', a: 0, why: 'Interactive work.'},
      {q: 'Nightly production ETL.', a: 1, why: 'Cheaper and isolated per run.'},
      {q: 'Analysts running dashboards and ad hoc SQL all day.', a: 2, why: 'Fast start, high concurrency, scales with demand.'},
      {q: 'A tiny dataset and some local ML with scikit-learn.', a: 3, why: 'A driver only. Cannot scale out, but cheap for small work.'},
      {q: 'Hundreds of short jobs where cluster startup time dominates.', a: 4, why: 'Pools keep VMs warm; serverless starts in seconds.'},
      {q: 'Finance demands strict spending limits on what users can create.', a: 5, why: 'Policies cap size and runtimes; auto termination stops idle clusters.'}]},

    {type: 'mcq', title: 'Modes, runtimes and settings', hint: 'The knobs on a classic cluster.',
     items: [
      {q: 'A team of analysts shares one cluster for SQL and Python, with isolation between users and Unity Catalog. Access mode?', o: ['Standard (formerly Shared)', 'Dedicated (formerly Single user)', 'No isolation shared', 'Single node'], a: 0, why: 'Standard: many users, isolated, Unity Catalog supported. API name USER_ISOLATION.'},
      {q: 'A data scientist needs R and custom libraries on a cluster only they use. Access mode?', o: ['Standard', 'Dedicated (formerly Single user)', 'No isolation shared', 'Any'], a: 1, why: 'Dedicated is assigned to one user or group. API name SINGLE_USER.'},
      {q: 'Which access mode does NOT support Unity Catalog?', o: ['Standard', 'Dedicated', 'No isolation shared (legacy)', 'All support it'], a: 2, why: 'Avoid it for new work.'},
      {q: 'You need scikit-learn, PyTorch and MLflow preinstalled. Runtime?', o: ['Standard runtime', 'ML runtime', 'Photon', 'Any LTS'], a: 1, why: 'The ML runtime adds ML libraries, with GPU variants.'},
      {q: 'What is Photon?', o: ['A GPU type', 'A faster vectorised C++ engine for SQL and DataFrame operations, at a higher DBU rate', 'A storage format', 'A Python library'], a: 1, why: 'It does not speed up Python UDFs.'},
      {q: 'Production stability matters most. Which runtime version?', o: ['The newest beta', 'An LTS (Long Term Support) version', 'Any', 'The oldest'], a: 1, why: 'LTS versions are supported longer.'},
      {q: 'What does <code>%pip install</code> in a notebook affect?', o: ['Every user on the cluster', 'Only that notebook\'s session', 'The whole workspace', 'Nothing until restart of the cluster'], a: 1, why: 'Notebook-scoped. Cluster libraries affect everyone on the cluster.'},
      {q: 'Your best protection against a cluster forgotten over the weekend?', o: ['Autoscaling', 'Auto termination', 'Photon', 'An instance pool'], a: 1, why: 'It shuts the cluster down after N idle minutes.'}],
     explain: `<ul><li><b>Cluster modes:</b> multi node (driver + workers) or single node (driver only, cannot scale out).</li>
      <li><b>Access modes:</b> Standard (formerly Shared, USER_ISOLATION), Dedicated (formerly Single user, SINGLE_USER), No isolation shared (legacy, no Unity Catalog).</li>
      <li><b>Runtime (DBR):</b> standard, ML (with GPU variants), Photon (fast C++ engine, higher DBU rate), LTS for production.</li>
      <li><b>Autoscaling</b> (min and max workers) saves money under varying load. <b>Auto termination</b> saves money when idle.</li>
      <li><b>Cluster policies</b> limit what users can create. <b>Init scripts</b> run on every node at startup. <b>Libraries:</b> cluster-scoped, notebook-scoped (%pip) or workspace-level.</li></ul>`},

    {type: 'mcq', title: 'Cost and sizing math', hint: 'Spark reads about 128 MB per task. Do the math.',
     items: [
      {q: 'What does classic compute cost?', o: ['DBUs only', 'Cloud VM charges only', 'DBUs plus the cloud provider\'s VM charges', 'A flat monthly fee'], a: 2, why: 'Serverless bundles both into one price.'},
      {q: 'A job reads 500 GB of Parquet. About how many scan tasks? (500 GB ÷ 128 MB)', o: ['About 400', 'About 4,000', 'About 40,000', 'About 64'], a: 1, why: '500,000 MB ÷ 128 MB ≈ 3,900, so about 4,000 tasks.'},
      {q: '8 workers × 8 cores = 64 cores. With 4,000 tasks, how many waves?', o: ['About 8', 'About 63', 'About 500', 'About 4,000'], a: 1, why: '4,000 ÷ 64 ≈ 63 waves of tasks.'},
      {q: 'You double the workers from 8 to 16. What happens, roughly?', o: ['Twice as slow', 'About half the time at a similar total cost', 'Same time, double cost', 'No change'], a: 1, why: 'Twice the machines for half the time. This stops working with skew, a driver bottleneck or too few partitions.'},
      {q: '1 TB scan, 8,000 tasks, 32 cores. How many waves?', o: ['32', '250', '8,000', '25'], a: 1, why: '8,000 ÷ 32 = 250.'}],
     explain: `<p>Tasks ≈ data size ÷ 128 MB (spark.sql.files.maxPartitionBytes). Waves = tasks ÷ total cores. Runtime ≈ waves × seconds per task. More workers is usually faster at a similar cost, until skew, the driver or too few partitions limit you.</p>`},

    {type: 'mcq', title: 'Diagnose the failure', hint: 'New on the 2026 exam: startup failures, library conflicts and out-of-memory errors.',
     items: [
      {q: 'A cluster fails to start. Where do you look first?', o: ['The dashboard', 'The cluster event log and init script logs', 'DESCRIBE HISTORY', 'The SQL editor'], a: 1, why: 'Common causes: cloud capacity or quota for that VM type, a failing init script, a policy blocking the settings, network or permissions.'},
      {q: 'Code worked yesterday; today <code>import</code> fails with a version error. Nobody changed the notebook. Likely cause?', o: ['A data skew', 'An unpinned library installed a newer, conflicting version', 'VACUUM ran', 'The metastore moved'], a: 1, why: 'Pin versions (%pip install pandas==2.2.2), prefer notebook-scoped %pip, stay on an LTS runtime, check the Libraries tab for failed installs.'},
      {q: 'The driver crashes with out-of-memory right after <code>rows = df.collect()</code> on a big table. Fix?', o: ['Add more workers', 'Do not pull all rows to the driver: use take(10), limit(), or write the result to a table', 'Use Photon', 'Use a temp view'], a: 1, why: 'collect() and toPandas() put all data in the driver\'s memory. Workers do not help the driver.'},
      {q: 'Executors run out of memory in one stage, and the Spark UI shows disk spill and one huge task. Fixes include…', o: ['Fix the skew, raise spark.sql.shuffle.partitions or repartition, or use memory-heavier nodes', 'Restart the workspace', 'Drop the table', 'Use collect()'], a: 0, why: 'Executor OOM comes from partitions that are too big for memory.'}],
     explain: `<table><tr><th>Symptom</th><th>Look at</th><th>Fix</th></tr>
      <tr><td>Startup failure</td><td>Event log, init script logs</td><td>Other VM type or zone, fix the init script, check the policy</td></tr>
      <tr><td>Library conflict</td><td>Libraries tab</td><td>Pin versions, notebook-scoped %pip, LTS runtime</td></tr>
      <tr><td>Driver OOM</td><td>Your code: collect, toPandas, huge broadcast</td><td>take, limit, write to a table</td></tr>
      <tr><td>Executor OOM</td><td>Spark UI: spill, one huge task</td><td>Fix skew, more partitions, bigger nodes (spark.executor.memory)</td></tr></table>`},

    {type: 'tf', title: 'Serverless vs classic, and traps', hint: 'Quick fire.',
     items: [
      {q: 'You need a GPU and a custom init script. Serverless is the right choice.', a: false, why: 'Classic gives full control of VM types, GPUs and init scripts.'},
      {q: 'Serverless starts in seconds and is billed as one bundled price.', a: true, why: 'Classic takes minutes and bills DBUs plus VM charges.'},
      {q: 'Autoscaling always makes jobs cheaper.', a: false, why: 'Only under varying load. A job that always needs 10 workers gains nothing.'},
      {q: 'Instance pools are free while their VMs sit idle.', a: false, why: 'The DBU charge stops; the cloud provider still bills the VMs.'},
      {q: 'Running production jobs on an all-purpose cluster works but costs more and mixes interactive users with production.', a: true, why: 'Use job compute or serverless jobs.'},
      {q: 'Photon speeds up Python UDFs.', a: false, why: 'Photon speeds SQL and DataFrame operations; UDFs fall back to slower paths.'}],
     explain: `<p>Serverless: seconds to start, Databricks manages and hosts it, one bundled price, best for most new and bursty work. Classic: minutes to start, you configure it, VMs in your account, DBUs plus VM charges, needed for GPUs, custom init scripts and special networking.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Free Edition is serverless-only, so classic clusters are reading-only. These you can do.',
     tasks: [
      {title: 'Open Compute and find your SQL warehouse', how: 'Note its type (serverless) and its size. Open its settings and find auto stop.'},
      {title: 'See the driver and workers idea in action', how: '<pre><code>df = spark.range(0, 10_000_000)\ndisplay(df.groupBy((df.id % 10).alias("bucket")).count())</code></pre>Ten million rows, ten buckets, counted in parallel by the workers in a few seconds.'},
      {title: 'Install a notebook-scoped library', how: '<pre><code>%pip install pyjokes==0.8.3</code></pre>Then in a new cell: <code>import pyjokes; print(pyjokes.get_joke())</code>. Notice earlier variables are gone: %pip restarted Python.'},
      {title: 'Read a cluster policy', how: 'Re-read the JSON policy in Chapter 2 section 2.12 and explain each line out loud.'}],
     explain: `<p>You saw serverless compute in action, a notebook-scoped library, and the %pip restart trap.</p>`}
  ],
  summary: `
    <h3>Types</h3>
    <p>All-purpose (interactive, costs more), job compute (per run, cheaper, production), SQL warehouse (Classic and Pro in your account, Serverless in Databricks'), serverless for notebooks, jobs and pipelines (the only kind in Free Edition), instance pools (warm VMs; cloud still bills idle VMs).</p>
    <h3>Settings</h3>
    <p>Multi node or single node. Access modes: Standard (formerly Shared), Dedicated (formerly Single user), No isolation shared (legacy, no Unity Catalog). Runtimes: standard, ML, Photon, LTS. Autoscaling for varying load, auto termination for idle time. Cluster policies, init scripts, and cluster-scoped vs notebook-scoped (%pip) libraries.</p>
    <h3>Cost and sizing</h3>
    <p>Classic = DBUs + VM charges; serverless = one price. Tasks ≈ size ÷ 128 MB, waves = tasks ÷ cores. More workers: faster at similar cost, until skew or the driver limits you.</p>
    <h3>Troubleshooting</h3>
    <p>Startup failure: event log and init script logs. Library conflict: pin versions, %pip, LTS. Driver OOM: stop collect()/toPandas() on big data. Executor OOM: fix skew, more partitions, bigger nodes.</p>`
});
