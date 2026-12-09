// Lesson for level-1-explorer/ch05-tables-views-volumes.md.
// Exam: Section 3 (Gold objects) and Section 7 (managed vs external, dynamic views).
// Its checklist is the Level 1 milestone.
LESSONS.push({
  id: 'ch05',
  title: 'Ch 5: Tables, views, volumes',
  intro: 'Every data object you can create: table types, view types, the statements that create and load them, volumes for files, and the commands to inspect it all. Ends with the Level 1 milestone.',
  missions: [
    {type: 'mcq', title: 'Names and defaults', hint: 'The three-level namespace.',
     items: [
      {q: 'In <code>SELECT * FROM sales.reporting.daily_revenue</code>, which part is the schema?', o: ['sales', 'reporting', 'daily_revenue', 'SELECT'], a: 1, why: 'catalog.schema.object: building, floor, room.'},
      {q: 'After <code>USE CATALOG sales; USE SCHEMA reporting;</code> what does <code>SELECT * FROM daily_revenue</code> read?', o: ['Nothing: short names never work', 'sales.reporting.daily_revenue', 'hive_metastore.default.daily_revenue', 'A temp view only'], a: 1, why: 'USE sets the defaults for the session.'},
      {q: 'What is the catalog named <code>hive_metastore</code>?', o: ['The recommended place for new tables', 'The legacy metastore, without Unity Catalog\'s fine-grained governance', 'A backup', 'The system catalog'], a: 1, why: 'Use Unity Catalog for all new work and migrate old tables.'}],
     explain: `<p>Every object is <code>catalog.schema.object</code>. <code>USE CATALOG</code> and <code>USE SCHEMA</code> set session defaults so short names work. <code>hive_metastore</code> is legacy.</p>`},

    {type: 'mcq', title: 'Which table type?', hint: 'Five table types. Pick the one described.',
     options: ['Managed table', 'External table', 'Foreign table', 'Streaming table', 'Materialized view'],
     items: [
      {q: 'The default. Unity Catalog owns the files; DROP TABLE deletes data too (recoverable for about 7 days with UNDROP).', a: 0, why: 'Simple and fully governed.'},
      {q: 'Files live at a LOCATION you registered; DROP TABLE removes only the definition.', a: 1, why: 'For data shared with other tools or that must outlive the table.'},
      {q: 'Query a PostgreSQL table through Lakehouse Federation without copying it.', a: 2, why: 'Dropping it removes only the link.'},
      {q: 'Created and refreshed by a pipeline, ingesting a growing source incrementally.', a: 3, why: 'Chapter 9.'},
      {q: 'Stores a precomputed aggregate and refreshes it.', a: 4, why: 'Fast reads, as fresh as the last refresh.'}],
     explain: `<pre><code>-- Managed: no LOCATION
CREATE TABLE sales.reporting.orders_managed (id INT, amount DOUBLE);
-- External: you supply LOCATION
CREATE TABLE sales.reporting.orders_external (id INT, amount DOUBLE)
LOCATION 's3://my-bucket/orders/';</code></pre>
      <p>Tell them apart with <code>DESCRIBE EXTENDED</code> (the Type row). Recreate an external table with the same LOCATION and the data reappears, because the files never moved.</p>`},

    {type: 'mcq', title: 'Which view type?', hint: 'A view stores a query, not data, except one of them.',
     options: ['Standard view', 'Temporary view', 'Global temporary view', 'Materialized view', 'Dynamic view'],
     items: [
      {q: 'Only needed in this notebook session; disappears afterwards.', a: 1, why: 'Not stored in the catalog.'},
      {q: 'Visible to every notebook on the same cluster until it restarts; read it as global_temp.v.', a: 2, why: 'Must use the global_temp. prefix.'},
      {q: 'A permanent saved query anyone with permission can use.', a: 0, why: 'Recomputed on every read; always current.'},
      {q: 'A slow dashboard query over a huge join that may be an hour stale.', a: 3, why: 'Stores the result and refreshes it.'},
      {q: 'Hides the salary column unless the reader is in the hr group, using is_account_group_member().', a: 4, why: 'Row filters and column masks on tables are often simpler today (Ch 11).'}],
     explain: `<pre><code>CREATE VIEW hr.public.employees_safe AS
SELECT name,
  CASE WHEN is_account_group_member('hr') THEN salary ELSE NULL END AS salary
FROM hr.private.employees;</code></pre>
      <table><tr><th>Object</th><th>Storage</th><th>Read speed</th><th>Freshness</th></tr><tr><td>View</td><td>None</td><td>Recomputed</td><td>Always current</td></tr><tr><td>Materialized view</td><td>Stores results</td><td>Fast</td><td>Last refresh</td></tr><tr><td>Table (CTAS)</td><td>Stores results</td><td>Fast</td><td>Stale until rebuilt</td></tr><tr><td>Streaming table</td><td>Stores results</td><td>Fast</td><td>Each pipeline run</td></tr></table>`},

    {type: 'mcq', title: 'Create and load', hint: 'The statements, and the exam\'s favourite comparison.',
     items: [
      {q: 'Replace all data AND change the table\'s columns.', o: ['INSERT OVERWRITE', 'CREATE OR REPLACE TABLE ... AS SELECT', 'INSERT INTO', 'COPY INTO'], a: 1, why: 'CREATE OR REPLACE can change the schema and keeps Delta history.'},
      {q: 'Replace all data, but fail if the new data does not fit the existing schema.', o: ['INSERT OVERWRITE', 'CREATE OR REPLACE TABLE', 'MERGE', 'CTAS'], a: 0, why: 'INSERT OVERWRITE keeps the schema strict.'},
      {q: 'You run <code>INSERT INTO t SELECT * FROM staging</code> twice by accident. Result?', o: ['Same as once', 'Duplicate rows: INSERT INTO is not idempotent', 'An error', 'The table is replaced'], a: 1, why: 'COPY INTO and MERGE can be idempotent.'},
      {q: 'Replace only the rows for 2026-12-01.', o: ['INSERT INTO t REPLACE WHERE day = \'2026-12-01\' SELECT ...', 'DROP TABLE', 'INSERT INTO', 'UNDROP'], a: 0, why: 'Selective overwrite.'},
      {q: 'Load only new files from a path, safely re-runnable.', o: ['INSERT INTO', 'COPY INTO', 'CREATE VIEW', 'CTAS'], a: 1, why: 'Idempotent: files already loaded are skipped (Ch 8).'},
      {q: 'CTAS means…', o: ['CREATE TABLE AS SELECT: schema comes from the query', 'A cache setting', 'A cluster type', 'A temp view'], a: 0, why: 'CREATE TABLE t (cols) makes an empty table; CTAS fills it from a query.'}],
     explain: `<table><tr><th>Statement</th><th>Does</th></tr><tr><td>CREATE TABLE t (cols)</td><td>Empty table, your schema</td></tr><tr><td>CTAS</td><td>Table from a query</td></tr><tr><td>CREATE OR REPLACE TABLE … AS</td><td>Full replace, can change schema, keeps history</td></tr><tr><td>INSERT INTO</td><td>Adds rows, not idempotent</td></tr><tr><td>INSERT OVERWRITE</td><td>Replaces data, schema must match</td></tr><tr><td>INSERT INTO … REPLACE WHERE</td><td>Replaces matching rows</td></tr><tr><td>MERGE INTO</td><td>Upsert (Ch 6)</td></tr><tr><td>COPY INTO</td><td>New files only, idempotent (Ch 8)</td></tr></table>`},

    {type: 'mcq', title: 'Volumes and other objects', hint: 'Files go in volumes; tables hold rows.',
     items: [
      {q: 'You must store 10,000 PDF contracts. Table or volume?', o: ['Table', 'Volume', 'Temp view', 'Materialized view'], a: 1, why: 'Volumes hold files of any format, governed by Unity Catalog.'},
      {q: 'The path of a file in a volume looks like…', o: ['/mnt/data/file.csv', '/Volumes/catalog/schema/volume/file.csv', 'dbfs:/tmp/file.csv', 's3://file.csv'], a: 1, why: 'Volumes have their own governed path.'},
      {q: 'You drop an external volume. The files…', o: ['Are deleted', 'Stay', 'Move to a managed volume', 'Become a table'], a: 1, why: 'Same rule as tables: managed deletes files, external keeps them.'},
      {q: 'Where do raw CSV files land before Auto Loader loads them into Bronze?', o: ['A Unity Catalog volume', 'A dynamic view', 'The driver disk', 'A widget'], a: 0, why: 'A volume is the standard landing zone.'},
      {q: 'Which of these is NOT a Unity Catalog securable?', o: ['Functions', 'Registered models', 'Connections', 'Widgets'], a: 3, why: 'Securables also include storage credentials and external locations (Ch 11).'}],
     explain: `<p>Managed volumes keep files in Unity Catalog storage (dropping deletes them); external volumes point at your location (dropping keeps them). Other securables: functions, registered models, connections (for Federation), storage credentials and external locations.</p>`},

    {type: 'mcq', title: 'Look around', hint: 'Which command shows it?',
     options: ['SHOW TABLES', 'DESCRIBE TABLE', 'DESCRIBE EXTENDED', 'DESCRIBE DETAIL', 'DESCRIBE HISTORY', 'UNDROP TABLE'],
     items: [
      {q: 'Is this table managed or external, and who owns it?', a: 2, why: 'The Type, Location and Owner rows.'},
      {q: 'How many files does this Delta table have, and how big is it?', a: 3, why: 'Format, location, numFiles, sizeInBytes.'},
      {q: 'Who changed this table last week, and with which operation?', a: 4, why: 'Delta change history (Ch 6).'},
      {q: 'You dropped a managed table two days ago by mistake.', a: 5, why: 'Within the retention window (about 7 days). SHOW TABLES DROPPED lists candidates.'},
      {q: 'Just the columns and their types.', a: 1, why: 'Also system.information_schema.tables for metadata in SQL.'}]},

    {type: 'tf', title: 'Traps', hint: 'The ones exams love.',
     items: [
      {q: 'A temp view stores a snapshot of the data at creation time.', a: false, why: 'It stores the query. Change the table and the temp view shows the change.'},
      {q: 'CREATE OR REPLACE VIEW checks that the source query returns good data.', a: false, why: 'A broken query only fails when someone reads the view.'},
      {q: 'Dropping a managed table deletes its data files (with a short UNDROP window).', a: true, why: 'Dropping an external table keeps the files.'},
      {q: 'A global temp view can be read without the global_temp prefix.', a: false, why: 'SELECT * FROM global_temp.v.'},
      {q: 'Tables in hive_metastore get Unity Catalog\'s fine-grained controls.', a: false, why: 'Migrate them to Unity Catalog for new work.'}],
     explain: `<p>Decision guide: files → <b>volume</b>. Precomputed for speed → <b>streaming table</b> if it ingests a growing source, otherwise <b>materialized view</b>. Reusable query → <b>view</b> (dynamic if access depends on the user). Only this session → <b>temp view</b>. Otherwise → <b>managed table</b>.</p>`},

    {type: 'check', title: 'Level 1 milestone', hint: 'Load a CSV into a governed table and query it from SQL and Python. Finish this and Level 1 is proven.',
     tasks: [
      {title: 'Create a landing volume', how: '<pre><code>%sql\nCREATE VOLUME IF NOT EXISTS workspace.default.landing</code></pre>Use your own catalog.schema if different (check with SELECT current_catalog(), current_schema()).'},
      {title: 'Put a CSV file in it', how: '<pre><code>csv = "id,name,city\\n1,Ana,Jakarta\\n2,Budi,Bandung\\n3,Citra,Jakarta\\n"\ndbutils.fs.put("/Volumes/workspace/default/landing/people.csv", csv, True)</code></pre>Or upload any CSV through Catalog → your volume → Upload.'},
      {title: 'Read it with an explicit schema and save a managed table', how: '<pre><code>df = (spark.read.format("csv")\n        .option("header", True)\n        .schema("id INT, name STRING, city STRING")\n        .load("/Volumes/workspace/default/landing/people.csv"))\ndf.write.mode("overwrite").saveAsTable("workspace.default.people")</code></pre>'},
      {title: 'Query it in SQL', how: '<pre><code>%sql\nSELECT city, COUNT(*) AS people FROM workspace.default.people GROUP BY city</code></pre>'},
      {title: 'Query it in Python', how: '<pre><code>from pyspark.sql import functions as F\ndisplay(spark.table("workspace.default.people").groupBy("city").agg(F.count("*").alias("people")))</code></pre>Same answer as SQL.'},
      {title: 'Prove it is managed', how: '<pre><code>%sql\nDESCRIBE EXTENDED workspace.default.people</code></pre>Find Type: MANAGED.'},
      {title: 'Drop and undrop', how: '<pre><code>%sql\nDROP TABLE workspace.default.people;\nUNDROP TABLE workspace.default.people;\nSELECT * FROM workspace.default.people</code></pre>'},
      {title: 'Make a temp view and a view', how: '<pre><code>%sql\nCREATE OR REPLACE TEMP VIEW jakarta_tmp AS SELECT * FROM workspace.default.people WHERE city = \'Jakarta\';\nCREATE OR REPLACE VIEW workspace.default.jakarta AS SELECT * FROM workspace.default.people WHERE city = \'Jakarta\';</code></pre>Open Catalog: only the second one appears.'}],
     explain: `<p>Milestone done: a CSV landed in a governed volume, became a managed table, and was queried from both SQL and Python. You also saw UNDROP and the difference between a temp view and a view. Tick Level 1 in PROGRESS.md.</p>`}
  ],
  summary: `
    <h3>Names</h3>
    <p>catalog.schema.object; USE CATALOG and USE SCHEMA set defaults; hive_metastore is legacy.</p>
    <h3>Tables</h3>
    <p>Managed (default, drop deletes data, UNDROP within about 7 days), external (your LOCATION, drop keeps files), foreign (Lakehouse Federation), streaming table (pipeline, incremental), materialized view (stored, refreshed). DESCRIBE EXTENDED shows which.</p>
    <h3>Views</h3>
    <p>Standard (saved query), temp (session only), global temp (cluster, global_temp. prefix), materialized (stores results), dynamic (is_account_group_member to hide rows or columns).</p>
    <h3>Statements</h3>
    <p>CREATE TABLE, CTAS, CREATE OR REPLACE (can change schema) vs INSERT OVERWRITE (schema must match), INSERT INTO (not idempotent), REPLACE WHERE, MERGE, COPY INTO (idempotent).</p>
    <h3>Volumes and inspection</h3>
    <p>Volumes hold files at /Volumes/catalog/schema/volume/; managed vs external like tables; the landing zone for raw files. Other securables: functions, models, connections, storage credentials, external locations. SHOW, DESCRIBE, DESCRIBE EXTENDED, DETAIL, HISTORY, information_schema.</p>
    <h3>Level 1 complete</h3>
    <p>Next: Level 2, Chapter 6, Delta Lake.</p>`
});
