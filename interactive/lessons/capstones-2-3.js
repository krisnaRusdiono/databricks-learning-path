// Lesson for projects/capstones-2-and-3.md.
// Two self-directed builds: tick each step when it works (or when you wrote down how you would do it).
LESSONS.push({
  id: 'capstones-2-3',
  title: 'Capstones 2 and 3',
  intro: 'Capstone 2 (Coffee Chain at Scale) proves Level 3; Capstone 3 (Production Platform) proves Level 4. Plan 15 to 25 hours. Some features (multiple workspaces, service principals, system tables) may need a trial or company workspace: if one is missing, write down how you would do it. That still counts.',
  missions: [
    {type: 'check', title: 'Capstone 2: data and Bronze', hint: 'The coffee shop is now 200 stores. Data is bigger, arrives late, and two teams write to the same tables.',
     tasks: [
      {title: 'Generate the data', how: 'A notebook that writes JSON files for 200 stores and about 5 million orders, with 5% duplicate orders, 1% invalid amounts and some events up to 2 days late. Keep the exact counts of duplicates and invalid rows: you will check them later.'},
      {title: 'Add a mega store', how: 'One store gets 30% of all orders. This is your skew for the performance step.'},
      {title: 'Generate a customer change feed', how: 'Address changes and deletes, written out of order, with a sequence column (for example <code>change_seq</code>).'},
      {title: 'Bronze with Auto Loader', how: '<code>schemaHints</code>, <code>_rescued_data</code>, <code>_metadata.file_path</code> and <code>trigger(availableNow=True)</code>. Rerun: no new rows.'}],
     explain: `<p>Bronze keeps everything as received, with lineage columns. Every later step reads from here, so you can always rebuild.</p>`},

    {type: 'check', title: 'Capstone 2: Silver and Gold', hint: 'Chapters 18 and 19 in practice.',
     tasks: [
      {title: 'Deduplicate orders', how: 'Stream from Bronze with <code>withWatermark</code> and <code>dropDuplicatesWithinWatermark([\'order_id\'])</code>.'},
      {title: 'Quarantine invalid rows', how: 'Rule-based split as in Ch 19 (remember <code>is_valid IS NULL</code>). Quarantine count must equal the invalid rows you generated.'},
      {title: 'SCD2 with AUTO CDC', how: 'A declarative pipeline: <code>AUTO CDC ... SEQUENCE BY change_seq ... STORED AS SCD TYPE 2</code>, with deletes applied.'},
      {title: 'SCD2 with your own MERGE', how: 'The Ch 19 UNION ALL MERGE on the same feed. Compare with AUTO CDC: same current rows, same number of history rows.'},
      {title: 'Gold star schema', how: '<code>fact_sales</code>, <code>dim_store</code>, <code>dim_customer</code>, <code>dim_date</code> with identity keys.'},
      {title: 'Daily revenue with a lookback', how: 'Recompute the last 3 days and overwrite them with <code>replaceWhere</code>. Late events within 2 days must appear after the next run.'}]},

    {type: 'check', title: 'Capstone 2: break it on purpose', hint: 'Performance, concurrency and exactly-once fan-out.',
     tasks: [
      {title: 'Feel the skew', how: 'Join orders with customers without fixes. Record the duration and Spark UI evidence: max task time vs median, shuffle read of the biggest task.'},
      {title: 'Fix the skew', how: 'AQE skew join, broadcast, or salt the mega store key. Record the after numbers.'},
      {title: 'Reproduce a MERGE conflict', how: 'Run two MERGE jobs at once on the same table until one fails with a concurrent-modification error.'},
      {title: 'Fix the conflict', how: 'Make each MERGE condition more selective (for example add the store or date it touches) so the jobs write disjoint data.'},
      {title: 'Fan out with foreachBatch', how: 'One stream writing to two tables with <code>txnAppId</code> and <code>txnVersion</code> (the batch ID). Kill it mid-run, restart, prove no duplicates in either table.'}]},

    {type: 'check', title: 'Capstone 2: acceptance', hint: 'Tick only what you can prove.',
     tasks: [
      {title: 'Re-running any step creates no duplicates', how: 'Run every step twice and compare row counts.'},
      {title: 'Late events within 2 days appear in Gold after the next run', how: 'Drop a late file, run, check the affected day.'},
      {title: 'Quarantine count matches the invalid rows you generated', how: 'Compare with the count from the generator.'},
      {title: 'Both SCD2 implementations agree', how: 'Same current rows and the same number of history rows (an EXCEPT query both ways returns nothing).'},
      {title: 'Before and after evidence for the skew fix', how: 'Screenshots or numbers from the Spark UI.'},
      {title: 'One-page write-up', how: 'What broke, why, and how you fixed it.'}]},

    {type: 'check', title: 'Capstone 3: repository, tests and bundle', hint: 'Three groups (engineering, analytics, finance) and a CFO who wants to know what it costs.',
     tasks: [
      {title: 'Restructure the repository', how: 'Move Capstone 2 into the Ch 20 layout: <code>src/</code>, <code>tests/</code>, <code>resources/</code>, <code>databricks.yml</code>.'},
      {title: 'At least 10 unit tests', how: 'pytest on your pure transformations with <code>assertDataFrameEqual</code>.'},
      {title: 'One integration test job', how: 'Runs the pipeline on a small sample and checks row counts.'},
      {title: 'Bundle targets', how: '<code>dev</code> and <code>prod</code>, catalog chosen by variable, prod <code>run_as</code> a service principal, schedules and failure notifications.'},
      {title: 'CI/CD workflow', how: 'GitHub Actions: tests on pull request, deploy to dev or staging on merge, deploy to prod after manual approval. Never commit secrets.'}]},

    {type: 'check', title: 'Capstone 3: governance and operations', hint: 'Chapters 21 and 22 in practice.',
     tasks: [
      {title: 'Catalogs per environment; analysts read only Gold', how: 'Grants to groups, never to people.'},
      {title: 'Mask email, filter by region', how: 'Column mask on customer email; row filter by region on Gold orders.'},
      {title: 'Tag every PII column and write a policy note', how: 'A short document: who sees what, and why.'},
      {title: 'Freshness check task', how: 'Fails the job if Silver is more than 6 hours stale.'},
      {title: 'Cost dashboard', how: 'On <code>system.billing.usage</code>: cost per day, per job and per tag for the last 30 days.'},
      {title: 'Runbook', how: 'Ch 22 format (symptom, first checks, common causes) for your five most likely failures.'},
      {title: 'Design document', how: 'Two pages using the Ch 23 approach, including the trade-offs you made.'}]},

    {type: 'check', title: 'Capstone 3: acceptance', hint: 'The definition of done.',
     tasks: [
      {title: 'Fresh clone + bundle deploy -t dev recreates everything', how: 'Try it in a new folder.'},
      {title: 'A failing test blocks the merge', how: 'Open a pull request with a broken test and watch CI stop it (branch protection on).'},
      {title: 'Nobody deploys to prod from a laptop', how: 'Only the CI service principal has rights to deploy prod.'},
      {title: 'An analyst account sees masked emails and only its region', how: 'Test with a real analyst user or group membership.'},
      {title: 'The cost dashboard shows spend per job for 30 days', how: 'Open it and check one job against the billing query.'},
      {title: 'You can explain every decision in five minutes', how: 'Explain it to someone else, or ask a peer to review your design document as an exam examiner would.'}],
     explain: `<p><b>Portfolio tip:</b> Capstones 2 and 3 make a strong public portfolio project. Use generated data only, and never commit secrets. Next: the Professional practice exam, aiming for 24 of 30.</p>`}
  ],
  summary: `
    <h3>Capstone 2: Coffee Chain at Scale</h3>
    <p>Generated data with duplicates, invalid amounts, late events, a mega store and an out-of-order change feed. Auto Loader Bronze; watermark dedup and quarantine in Silver; SCD2 twice (AUTO CDC and MERGE) and compared; star schema and lookback with replaceWhere; skew found and fixed with evidence; MERGE conflict reproduced and fixed; idempotent foreachBatch fan-out.</p>
    <h3>Capstone 3: Production Platform</h3>
    <p>Ch 20 repository layout, 10+ unit tests and an integration job, bundle with dev and prod targets and a service principal, CI/CD with approval. Catalogs per environment, Gold-only analysts, masks, region filters, PII tags and a policy note. Freshness check, cost dashboard, runbook, two-page design document.</p>
    <h3>Done means</h3>
    <p>Reruns never duplicate, a fresh clone redeploys everything, tests block bad merges, and you can defend every decision in five minutes.</p>`
});
