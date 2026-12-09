// Lesson for level-0-foundations/03-the-big-picture.md.
// Maps to exam Section 1, Databricks Intelligence Platform (6%).
LESSONS.push({
  id: '0-big-picture',
  title: 'The big picture',
  intro: 'One mental model for everything that follows: Databricks as a professional restaurant kitchen. By the end you can explain the lakehouse in one paragraph and name its building blocks.',
  missions: [
    {type: 'reveal', title: 'Tour the kitchen',
     hint: 'Each part of Databricks has a job in the kitchen. Open all six.',
     cards: [
      {label: 'The pantry', title: 'Cloud storage', rows: {'Kitchen': 'Where raw ingredients sit.', 'Databricks': 'Object storage (S3, ADLS, GCS) holding your files.'}},
      {label: 'Shelves and inventory book', title: 'Delta Lake', rows: {'Kitchen': 'Organised shelves with a book recording every change.', 'Databricks': 'Turns files into reliable tables with ACID transactions and history (time travel).'}},
      {label: 'The kitchen staff', title: 'Spark and compute', rows: {'Kitchen': 'They do the heavy work; hire more when it gets busy.', 'Databricks': 'Machines running Spark. Scale up for big jobs, turn off when idle.'}},
      {label: 'The manager with the keys', title: 'Unity Catalog', rows: {'Kitchen': 'Decides who enters which room and keeps a record of everything.', 'Databricks': 'Permissions, lineage and audit for all data and AI assets.'}},
      {label: 'Recipes and the schedule', title: 'Notebooks, Jobs, Pipelines', rows: {'Kitchen': 'What to cook, in what order, and when.', 'Databricks': 'Notebooks hold the code; Lakeflow Jobs and declarative pipelines run it on schedule.'}},
      {label: 'The serving counter', title: 'SQL warehouses and dashboards', rows: {'Kitchen': 'Where customers collect finished dishes.', 'Databricks': 'Where analysts query Gold tables and read dashboards.'}}],
     explain: `<p>Storage holds the files, Delta Lake makes them reliable tables, compute does the work, Unity Catalog governs it all, notebooks, Jobs and pipelines describe and schedule the work, and SQL warehouses serve the results.</p>`},

    {type: 'mcq', title: 'Who does what?', hint: 'Match the description to the part of Databricks.',
     options: ['Cloud storage', 'Delta Lake', 'Spark and compute', 'Unity Catalog', 'Jobs and pipelines', 'SQL warehouse'],
     items: [
      {q: 'An analyst is denied access to the HR table. Which part made that decision?', a: 3, why: 'Unity Catalog is the manager with the keys.'},
      {q: 'A bad load corrupted yesterday\'s data, and you roll the table back to an earlier version.', a: 1, why: 'Delta Lake keeps a transaction log, so history and rollback are possible.'},
      {q: 'Month-end processing is slow, so you add more machines for one hour.', a: 2, why: 'Compute is the staff; you hire more when busy.'},
      {q: 'Raw JSON files from the shop app land here before anything else happens.', a: 0, why: 'The pantry: object storage.'},
      {q: 'Ingest, clean and refresh the dashboard run in order every morning.', a: 4, why: 'The recipes and the schedule: Lakeflow Jobs and pipelines.'},
      {q: 'Many analysts run ad hoc SQL on Gold tables all day.', a: 5, why: 'The serving counter. A serverless SQL warehouse suits this: fast start, many users, scales with demand.'}]},

    {type: 'order', title: 'Follow the data',
     hint: 'Put the journey of data through the lakehouse in order.',
     steps: ['Data sources (files, databases, streams, APIs)', 'Ingest', 'Bronze: raw, as it arrived', 'Silver: cleaned and validated', 'Gold: business-ready summaries', 'Consumers: dashboards, ML models, apps'],
     doneMsg: 'That is the whole lakehouse in one line.',
     explain: `<pre><code> SOURCES  -->  Ingest -> Bronze -> Silver -> Gold  -->  CONSUMERS
               [Spark compute] [Delta tables]           dashboards, ML,
               [Unity Catalog governs everything]       apps, SQL
               [Cloud object storage underneath]</code></pre>
      <p>Compute does the moving, Delta stores every layer, Unity Catalog governs every layer, and object storage holds the files underneath.</p>`},

    {type: 'mcq', title: 'Bronze, Silver or Gold?', hint: 'Which layer of the medallion architecture does each belong to?',
     options: ['Bronze', 'Silver', 'Gold'],
     items: [
      {q: 'Raw JSON from the payment API, exactly as it arrived, including broken records.', a: 0, why: 'Bronze keeps everything as received. Never throw anything away: you may need to replay it.'},
      {q: 'Orders with duplicates removed, dates cast to DATE, NULL customer IDs filtered out.', a: 1, why: 'Silver is cleaned and validated.'},
      {q: 'Daily revenue per city for the sales dashboard.', a: 2, why: 'Gold is business-ready aggregates.'},
      {q: 'Customers joined with their region, with standard column names, ready for many uses.', a: 1, why: 'Cleaned, conformed, still detailed: Silver.'},
      {q: 'A materialized view of monthly churn that the BI team reads.', a: 2, why: 'Gold objects for BI and analytics: tables, views, materialized views.'}],
     explain: `<ul><li><b>Bronze:</b> raw, exactly as it arrived. Keep everything.</li><li><b>Silver:</b> cleaned and validated: duplicates removed, types fixed, bad rows handled.</li><li><b>Gold:</b> business-ready summaries for BI, ML and apps.</li></ul><p>Data quality checks sit between the layers so Silver and Gold can be trusted.</p>`},

    {type: 'mcq', title: 'Lakehouse and names', hint: 'Why the lakehouse exists, and how tables are named.',
     items: [
      {q: 'What was the problem with the "old way"?', o: ['Data was too small', 'A cheap but messy data lake plus a separate expensive warehouse, with data copied between them', 'There was no SQL', 'Everything was real-time'], a: 1, why: 'Two systems, two copies, constant syncing.'},
      {q: 'The lakehouse in one line is…', o: ['A faster warehouse', 'One place that is cheap like a lake and reliable like a warehouse', 'A backup system', 'A dashboard tool'], a: 1, why: 'Open files in cheap storage, made reliable by Delta Lake and governed by Unity Catalog.'},
      {q: 'In <code>main.sales.orders</code>, what is <code>sales</code>?', o: ['The catalog', 'The schema', 'The table', 'A column'], a: 1, why: 'The three-level name is catalog.schema.table, like Building.Floor.Room.'},
      {q: 'In the Building.Floor.Room analogy, the <b>catalog</b> is…', o: ['The building', 'The floor', 'The room', 'The key'], a: 0, why: 'Catalog = building, schema = floor, table (or view, volume) = room.'},
      {q: 'Exam style. A team needs fast iteration, reliable rollback after bad loads, an audit trail for regulators, and one source of truth for both AI and BI. What fits?', o: ['CSV files with manual copies for rollback', 'Delta Lake ACID transactions and time travel, governed by Unity Catalog for access and lineage', 'Object storage only, with ad hoc SQL for recovery', 'In-memory DataFrames shared between teams'], a: 1, why: 'Rollback = time travel; audit and one governed source = Unity Catalog. This mirrors an official sample question.'},
      {q: 'Exam style. Analysts run ad hoc SQL all day on curated tables. They need fast startup and many users at once, without paying for huge clusters. Which compute?', o: ['A job cluster with autoscaling', 'An all-purpose cluster with fixed workers', 'A serverless SQL warehouse with autoscaling', 'A single-node cluster'], a: 2, why: 'SQL warehouses are built for SQL and BI concurrency; serverless starts fast and scales. Job clusters are for scheduled ETL.'}],
     explain: `<p><b>Lakehouse:</b> one copy of data in cheap object storage, made reliable by Delta Lake (ACID, history) and governed by Unity Catalog. It replaces a separate lake and warehouse. <b>Names:</b> catalog.schema.table, like Building.Floor.Room. Section 1 of the exam (6%) asks exactly these: core components, and picking the right compute for a workload.</p>`},

    {type: 'tf', title: 'Vocabulary you must own', hint: 'Quick fire.',
     items: [
      {q: 'The workspace is your Databricks website environment: notebooks, folders, jobs, all in one place.', a: true, why: 'Workspace = the environment you log into.'},
      {q: 'A notebook mixes code, text and results in cells.', a: true, why: 'Cells can be Python, SQL or Markdown.'},
      {q: 'Compute is where your tables are stored.', a: false, why: 'Storage holds tables. Compute only runs code and can be turned off without losing data.'},
      {q: 'Gold tables contain raw data exactly as it arrived.', a: false, why: 'That is Bronze. Gold is business-ready.'},
      {q: 'Unity Catalog governs data across the whole lakehouse, not just one notebook.', a: true, why: 'One governance layer for all workspaces and assets attached to it.'}],
     explain: `<p><b>Workspace:</b> your Databricks environment. <b>Notebook:</b> cells of code, text and results. <b>Compute:</b> machines that run code (serverless, clusters, SQL warehouses), separate from storage. <b>Three-level name:</b> catalog.schema.table.</p>`}
  ],

  summary: `
    <h3>The kitchen</h3>
    <p>Cloud storage = pantry. Delta Lake = shelves with an inventory book. Spark and compute = staff. Unity Catalog = manager with the keys. Notebooks, Jobs, Pipelines = recipes and schedule. SQL warehouses and dashboards = serving counter.</p>
    <h3>The flow</h3>
    <p>Sources → Ingest → Bronze → Silver → Gold → Consumers, with Spark doing the work, Delta storing each layer, Unity Catalog governing it, and object storage underneath.</p>
    <h3>Medallion</h3>
    <p>Bronze: raw, keep everything. Silver: cleaned and validated. Gold: business-ready.</p>
    <h3>Why a lakehouse</h3>
    <p>The old way had a cheap messy lake and an expensive separate warehouse, with copying in between. The lakehouse is one place, cheap like a lake and reliable like a warehouse.</p>
    <h3>Vocabulary</h3>
    <p>Workspace, notebook, compute (serverless, clusters, SQL warehouses), and the three-level name catalog.schema.table (Building.Floor.Room).</p>
    <h3>Next</h3>
    <p>Level 1, Chapter 1: the Databricks platform and architecture in depth. Before that, tick Level 0 in PROGRESS.md.</p>`
});
