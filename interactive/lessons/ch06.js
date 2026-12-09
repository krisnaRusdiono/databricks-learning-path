// Lesson for level-2-associate/ch06-delta-lake.md. The most tested topic.
// Exam: Sections 1, 3 and 6 (Delta, Liquid Clustering, predictive optimization).
LESSONS.push({
  id: 'ch06',
  title: 'Ch 6: Delta Lake',
  intro: 'The most tested topic. What is inside a Delta table, how ACID and time travel work, schema rules, constraints, MERGE, data layout, OPTIMIZE and VACUUM, clones, Change Data Feed and conversion.',
  missions: [
    {type: 'reveal', title: 'Inside a Delta table', hint: 'Open each part of the folder.',
     cards: [
      {label: 'Data', title: 'Parquet files', rows: {'What': 'part-0001.snappy.parquet and friends: the actual rows, columnar and compressed.', 'Rule': 'A file not listed in the log does not exist for readers.'}},
      {label: 'Truth', title: '_delta_log/ commits', rows: {'What': 'One numbered JSON file per change: 000…0.json = CREATE, 000…1.json = INSERT, 000…2.json = UPDATE.', 'Why': 'The log is the single source of truth. That is how atomic commits and time travel work.'}},
      {label: 'Speed', title: 'Checkpoints', rows: {'What': 'Every 10 commits, a Parquet checkpoint summarises the log.', 'Why': 'Readers start from the checkpoint instead of replaying every JSON file.'}},
      {label: 'Concurrency', title: 'Optimistic concurrency', rows: {'What': 'Writers do not lock. Each works on a snapshot, writes new files, then tries to add the next commit.', 'Conflict': 'If two writers change the same data, one fails and retries.', 'Readers': 'Always see a consistent snapshot, even mid-write.'}}],
     explain: `<pre><code>my_table/
 +-- part-0001.snappy.parquet       data files
 +-- part-0002.snappy.parquet
 +-- _delta_log/
      +-- 00000000000000000000.json  commit 0: CREATE TABLE
      +-- 00000000000000000001.json  commit 1: INSERT
      +-- 00000000000000000002.json  commit 2: UPDATE
      +-- 00000000000000000010.checkpoint.parquet</code></pre>`},

    {type: 'mcq', title: 'Time travel', hint: 'Going back in time, and how far you can go.',
     items: [
      {q: 'Read the table as it was at version 3.', o: ['SELECT * FROM orders VERSION AS OF 3', 'SELECT * FROM orders WHERE version = 3', 'RESTORE orders 3', 'DESCRIBE orders 3'], a: 0, why: 'Or TIMESTAMP AS OF \'2026-11-20\'. In Python: spark.read.option("versionAsOf", 3).table("orders").'},
      {q: 'A table is at version 7. You run <code>RESTORE TABLE orders TO VERSION AS OF 3</code>. New version number?', o: ['3', '7', '8', 'History is erased'], a: 2, why: 'RESTORE writes a new commit. It never erases history.'},
      {q: 'Default for <code>delta.logRetentionDuration</code> (how long history is kept)?', o: ['7 days', '30 days', '1 year', 'Forever'], a: 1, why: 'Log entries are kept 30 days by default.'},
      {q: 'Default for <code>delta.deletedFileRetentionDuration</code> (how long removed files survive before VACUUM may delete them)?', o: ['7 days (168 hours)', '30 days', '1 day', '0'], a: 0, why: 'VACUUM\'s default threshold.'},
      {q: 'You ran VACUUM with defaults. Can you read a version from 10 days ago?', o: ['Yes, the log still lists it', 'Probably not: its unreferenced files older than 7 days were deleted', 'Only with RESTORE', 'Only in Python'], a: 1, why: 'Time travel needs BOTH the log entry and the data files.'}],
     explain: `<pre><code>DESCRIBE HISTORY orders;
SELECT * FROM orders VERSION AS OF 3;
SELECT * FROM orders TIMESTAMP AS OF '2026-11-20';
RESTORE TABLE orders TO VERSION AS OF 3;   -- creates a new version</code></pre>
      <p>Two retention settings: log 30 days, deleted files 7 days. You need both to time travel.</p>`},

    {type: 'mcq', title: 'Schema rules and constraints', hint: 'Enforcement is the default; evolution is a choice.',
     items: [
      {q: 'You append a DataFrame with one extra column. No options set. What happens?', o: ['The column is added', 'The write is rejected: schema enforcement', 'The column is silently dropped', 'The table is replaced'], a: 1, why: 'Enforcement protects data quality by default.'},
      {q: 'Allow new columns from incoming data during an append.', o: ['.option("mergeSchema", "true")', '.option("overwriteSchema", "true")', 'ALTER TABLE ... DROP COLUMN', 'mode("ignore")'], a: 0, why: 'mergeSchema adds columns. It does not change existing column types.'},
      {q: 'Replace the schema entirely while overwriting.', o: ['mergeSchema', 'overwriteSchema with mode("overwrite")', 'INSERT INTO', 'CHECK'], a: 1, why: 'Or CREATE OR REPLACE TABLE.'},
      {q: 'Let a MERGE add new source columns.', o: ['MERGE WITH SCHEMA EVOLUTION INTO ...', 'MERGE ... ADD COLUMNS', 'It always does', 'Impossible'], a: 0, why: 'Renaming or dropping columns needs column mapping enabled first.'},
      {q: 'A write violates a CHECK (amount > 0) constraint in 1 of 1,000 rows. What happens?', o: ['999 rows are written', 'The whole write fails; nothing is committed', 'The bad row becomes NULL', 'A warning only'], a: 1, why: 'NOT NULL and CHECK are enforced, all or nothing.'},
      {q: 'Are PRIMARY KEY and FOREIGN KEY enforced on Delta tables?', o: ['Yes', 'No: informational only (documentation and optimizer hints)', 'Only PRIMARY KEY', 'Only in SQL warehouses'], a: 1, why: 'Duplicates on a "primary key" are possible. Dedupe yourself.'},
      {q: 'Auto-incrementing surrogate key?', o: ['id BIGINT GENERATED ALWAYS AS IDENTITY', 'id INT CHECK (id > 0)', 'A generated column YEAR(id)', 'PRIMARY KEY (id)'], a: 0, why: 'A generated column computes from other columns, e.g. order_year INT GENERATED ALWAYS AS (YEAR(order_date)).'}],
     explain: `<p>Enforcement (default) rejects mismatched writes. Evolution: mergeSchema (append new columns), overwriteSchema (replace on overwrite), ALTER TABLE ADD COLUMNS, MERGE WITH SCHEMA EVOLUTION, column mapping for rename and drop. Enforced: NOT NULL, CHECK. Not enforced: PRIMARY and FOREIGN KEY. Special columns: generated and identity.</p>`},

    {type: 'mcq', title: 'MERGE mastery', hint: 'The upsert, in every variation.',
     items: [
      {q: 'Which clause handles rows that exist in the target but NOT in the source?', o: ['WHEN MATCHED', 'WHEN NOT MATCHED', 'WHEN NOT MATCHED BY SOURCE', 'WHEN DELETED'], a: 2, why: 'Usually THEN DELETE, or update a flag.'},
      {q: 'MERGE fails: "multiple source rows matched and attempted to modify the same target row". Fix?', o: ['Retry', 'Deduplicate the source on the merge key first (ROW_NUMBER / QUALIFY)', 'Use INSERT INTO', 'Add more workers'], a: 1, why: 'Keep one row per key, usually the latest.'},
      {q: 'Replaying last week\'s data overwrote newer values. Which condition prevents it?', o: ['WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *', 'WHEN NOT MATCHED THEN INSERT *', 'WHEN MATCHED THEN DELETE', 'ON t.id &lt;&gt; s.id'], a: 0, why: 'Only apply newer changes.'},
      {q: 'A MERGE with only <code>WHEN NOT MATCHED THEN INSERT *</code>, run twice. Result?', o: ['Duplicates', 'No duplicates: existing rows are skipped (insert-only dedupe)', 'An error', 'The table is emptied'], a: 1, why: 'A standard idempotent load pattern.'},
      {q: 'In MERGE, <code>WHEN NOT MATCHED</code> means the same as…', o: ['WHEN NOT MATCHED BY TARGET: the row is only in the source', 'WHEN NOT MATCHED BY SOURCE', 'WHEN MATCHED', 'Nothing'], a: 0, why: 'Usually followed by INSERT.'}],
     explain: `<pre><code>MERGE INTO sales.silver.customers AS t
USING (
  SELECT * FROM sales.bronze.customer_updates
  QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) = 1
) AS s
ON t.customer_id = s.customer_id
WHEN MATCHED AND s.is_deleted = true THEN DELETE
WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *
WHEN NOT MATCHED BY SOURCE THEN DELETE;   -- only if the source is a full snapshot</code></pre>
      <p>Two habits: dedupe the source, and only apply newer changes.</p>`},

    {type: 'mcq', title: 'Layout and file health', hint: 'How many files must a query read? On the 2026 exam: Liquid Clustering and predictive optimization.',
     items: [
      {q: 'A brand-new table that analysts filter by customer_id and order_date. Recommended layout?', o: ['PARTITIONED BY (customer_id)', 'Liquid clustering: CLUSTER BY (customer_id, order_date)', 'ZORDER every hour', 'Nothing'], a: 1, why: 'The modern recommendation for new tables. You can change keys later with ALTER TABLE ... CLUSTER BY.'},
      {q: 'When is PARTITIONED BY still reasonable?', o: ['Every table', 'Very large (multi-terabyte) tables on a low-cardinality column like country', 'High-cardinality columns like user_id', 'Small tables'], a: 1, why: 'Over-partitioning creates tiny files, and partitions are hard to change.'},
      {q: 'Can you combine liquid clustering with PARTITIONED BY or ZORDER?', o: ['Yes', 'No', 'Only ZORDER', 'Only on Fridays'], a: 1, why: 'Pick one approach per table.'},
      {q: 'Delta skips files whose min/max values cannot match your filter. This is…', o: ['Data skipping (stats on the first 32 columns by default)', 'VACUUM', 'Deletion vectors', 'CDF'], a: 0, why: 'Clustering makes data skipping far more effective.'},
      {q: 'DELETE and UPDATE got faster because rows are marked deleted without rewriting whole files. Feature?', o: ['Deletion vectors', 'Shallow clone', 'Checkpoints', 'Photon'], a: 0, why: 'Files are rewritten later, during OPTIMIZE.'},
      {q: 'Databricks automatically runs OPTIMIZE, VACUUM and statistics on Unity Catalog managed tables. Feature?', o: ['Auto compaction', 'Predictive optimization', 'Optimized writes', 'AQE'], a: 1, why: 'Decided by Databricks, no scheduling.'},
      {q: 'Which compacts small files right after each write, with no scheduling?', o: ['OPTIMIZE', 'Auto compaction', 'VACUUM', 'RESTORE'], a: 1, why: 'Optimized writes act during the write; auto compaction right after.'}],
     explain: `<table><tr><th>Technique</th><th>Best for</th><th>Drawback</th></tr><tr><td>PARTITIONED BY</td><td>Multi-TB tables, low-cardinality column</td><td>Tiny files if overdone, hard to change</td></tr><tr><td>ZORDER BY</td><td>High-cardinality filters</td><td>Rewrites data each run, older</td></tr><tr><td>CLUSTER BY (liquid)</td><td>New tables, the default choice</td><td>Not with partitioning or Z-order</td></tr></table>
      <p>File health: optimized writes (during write), auto compaction (after write), OPTIMIZE (on demand), predictive optimization (automatic for UC managed tables). Data skipping and deletion vectors speed reads and deletes.</p>`},

    {type: 'mcq', title: 'OPTIMIZE, VACUUM, CLONE, CDF', hint: 'Maintenance and copies.',
     items: [
      {q: 'Does OPTIMIZE delete the old small files?', o: ['Yes', 'No: they stay for time travel until VACUUM removes them', 'Only with ZORDER', 'Only on Sundays'], a: 1, why: 'OPTIMIZE compacts (target about 1 GB files). VACUUM deletes.'},
      {q: 'Correct order of maintenance?', o: ['VACUUM then OPTIMIZE', 'OPTIMIZE first, VACUUM later', 'Only VACUUM', 'They are the same'], a: 1, why: 'OPTIMIZE makes the compact files; VACUUM later removes the old ones.'},
      {q: 'See what VACUUM would delete without deleting anything.', o: ['VACUUM t DRY RUN', 'VACUUM t RETAIN 0 HOURS', 'DESCRIBE DETAIL t', 'OPTIMIZE t'], a: 0, why: 'Going below 168 hours is blocked by a safety check, and risky.'},
      {q: 'A free, instant copy of a production table to test against.', o: ['DEEP CLONE', 'SHALLOW CLONE', 'CTAS', 'COPY INTO'], a: 1, why: 'Shallow copies metadata only and depends on the source files. Deep copies everything, for backups and migration.'},
      {q: 'Downstream jobs should read only the rows that changed. Enable…', o: ['Change Data Feed: delta.enableChangeDataFeed = true', 'VACUUM', 'Deletion vectors', 'A temp view'], a: 0, why: 'Then SELECT * FROM table_changes(\'orders\', 5, 8).'},
      {q: 'Which value is NOT a CDF <code>_change_type</code>?', o: ['insert', 'update_preimage', 'update_postimage', 'restore'], a: 3, why: 'The four: insert, update_preimage, update_postimage, delete. Plus _commit_version and _commit_timestamp.'},
      {q: 'Turn an existing Parquet folder into a Delta table in place.', o: ['CONVERT TO DELTA parquet.`/path`', 'OPTIMIZE', 'DEEP CLONE', 'mergeSchema'], a: 0, why: 'Partitioned Parquet needs PARTITIONED BY (...) listed.'}],
     explain: `<p>OPTIMIZE compacts, VACUUM deletes unreferenced files older than the threshold (7 days default; DRY RUN first). Shallow clone = metadata only, deep clone = full independent copy; changes to a clone never touch the source. CDF exposes insert, update_preimage, update_postimage and delete via table_changes(). CONVERT TO DELTA converts in place; CTAS copies.</p>`},

    {type: 'mcq', title: 'Ways to remove data', hint: 'Which command does what to history?',
     options: ['DELETE FROM', 'TRUNCATE TABLE', 'CREATE OR REPLACE TABLE', 'DROP TABLE', 'VACUUM'],
     items: [
      {q: 'Removes all rows, keeps the schema, and you can still time travel to before.', a: 1, why: 'TRUNCATE writes a new version.'},
      {q: 'Removes only the rows matching a condition.', a: 0, why: 'Time travel still works.'},
      {q: 'Removes the table itself; only UNDROP (managed tables) can bring it back.', a: 3, why: 'No time travel after a drop.'},
      {q: 'Removes only old unreferenced files, taking away the ability to read old versions.', a: 4, why: 'Current data is untouched.'},
      {q: 'Replaces everything with a query result and may change the schema.', a: 2, why: 'History is kept.'}]},

    {type: 'check', title: 'Do it for real', hint: 'Every Delta feature here works in Free Edition. Replace workspace.default if your catalog.schema differ.',
     tasks: [
      {title: 'Create, insert, update', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.customers (id INT, name STRING, city STRING);\nINSERT INTO workspace.default.customers VALUES (1, \'Ana\', \'Jakarta\'), (2, \'Budi\', \'Bandung\');\nUPDATE workspace.default.customers SET city = \'Surabaya\' WHERE id = 2;</code></pre>'},
      {title: 'History, time travel, restore', how: '<pre><code>%sql\nDESCRIBE HISTORY workspace.default.customers;\nSELECT * FROM workspace.default.customers VERSION AS OF 1;\nRESTORE TABLE workspace.default.customers TO VERSION AS OF 1;\nDESCRIBE HISTORY workspace.default.customers;</code></pre>Note that RESTORE added a new version.'},
      {title: 'MERGE with a deduplicated source', how: '<pre><code>%sql\nCREATE OR REPLACE TEMP VIEW updates AS SELECT * FROM VALUES\n  (2, \'Budi\', \'Medan\', 2), (2, \'Budi\', \'Bali\', 1), (3, \'Citra\', \'Jakarta\', 1)\n  AS u(id, name, city, seq);\nMERGE INTO workspace.default.customers t\nUSING (SELECT id, name, city FROM updates QUALIFY ROW_NUMBER() OVER (PARTITION BY id ORDER BY seq DESC) = 1) s\nON t.id = s.id\nWHEN MATCHED THEN UPDATE SET *\nWHEN NOT MATCHED THEN INSERT *;\nSELECT * FROM workspace.default.customers;</code></pre>Budi should be in Medan, Citra inserted. Try it once without the QUALIFY line to see the error.'},
      {title: 'Schema enforcement, then evolution', how: '<pre><code>df = spark.createDataFrame([(4, "Dewi", "Bogor", "VIP")], "id INT, name STRING, city STRING, tier STRING")\n# 1. without mergeSchema: expect an error\ndf.write.mode("append").saveAsTable("workspace.default.customers")</code></pre>Then add <code>.option("mergeSchema", "true")</code> and run again.'},
      {title: 'Constraint, clustering, maintenance', how: '<pre><code>%sql\nALTER TABLE workspace.default.customers ADD CONSTRAINT id_positive CHECK (id > 0);\nALTER TABLE workspace.default.customers CLUSTER BY (city);\nOPTIMIZE workspace.default.customers;\nDESCRIBE DETAIL workspace.default.customers;\nVACUUM workspace.default.customers DRY RUN;</code></pre>Then try inserting id -1 and watch the whole write fail.'},
      {title: 'Shallow clone and Change Data Feed', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.customers_test SHALLOW CLONE workspace.default.customers;\nALTER TABLE workspace.default.customers SET TBLPROPERTIES (delta.enableChangeDataFeed = true);\nUPDATE workspace.default.customers SET city = \'Depok\' WHERE id = 1;\nSELECT * FROM table_changes(\'workspace.default.customers\', 0) ;</code></pre>If the version 0 call errors, start from the version shown after you enabled CDF in DESCRIBE HISTORY. Find update_preimage and update_postimage.'}],
     explain: `<p>You exercised the whole chapter: history, time travel, RESTORE as a new version, a safe MERGE, enforcement vs evolution, an enforced CHECK, liquid clustering, OPTIMIZE, VACUUM DRY RUN, a shallow clone and CDF.</p>`}
  ],
  summary: `
    <h3>Structure and ACID</h3>
    <p>Delta = Parquet files + _delta_log (one JSON commit per change, a checkpoint every 10). The log is the truth. Optimistic concurrency: no locks, conflicting writers retry, readers see consistent snapshots.</p>
    <h3>Time travel</h3>
    <p>VERSION AS OF / TIMESTAMP AS OF, DESCRIBE HISTORY, RESTORE (creates a new version). Log retention 30 days, deleted-file retention 7 days; you need both.</p>
    <h3>Schema and constraints</h3>
    <p>Enforcement by default. mergeSchema (add columns), overwriteSchema (replace), ADD COLUMNS, MERGE WITH SCHEMA EVOLUTION, column mapping for rename/drop. NOT NULL and CHECK enforced (whole write fails); PK/FK informational; generated and identity columns.</p>
    <h3>DML</h3>
    <p>UPDATE, DELETE, MERGE with WHEN MATCHED, WHEN NOT MATCHED (by target), WHEN NOT MATCHED BY SOURCE. Dedupe the source; only apply newer changes; insert-only MERGE is idempotent.</p>
    <h3>Layout and maintenance</h3>
    <p>Liquid clustering for new tables (changeable keys); partition only huge tables on low-cardinality columns; Z-order is older; never combine. Data skipping, deletion vectors, optimized writes, auto compaction, predictive optimization. OPTIMIZE compacts; VACUUM deletes (7 days, DRY RUN, safety check).</p>
    <h3>Copies and changes</h3>
    <p>Shallow clone (metadata, tests) vs deep clone (full, backups). Change Data Feed: table_changes() with insert, update_preimage, update_postimage, delete. CONVERT TO DELTA in place. Removal: DELETE, TRUNCATE, CREATE OR REPLACE, DROP (UNDROP), VACUUM.</p>`
});
