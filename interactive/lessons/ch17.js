// Lesson for level-3-practitioner/ch17-delta-internals.md.
LESSONS.push({
  id: 'ch17',
  title: 'Ch 17: Delta internals',
  intro: 'What really happens inside a Delta table: the log and its actions, checkpoints, optimistic concurrency and its exceptions, table features, deletion vectors, clustering choices, change data feed, privacy deletes, UniForm and clones.',
  missions: [
    {type: 'mcq', title: 'Inside _delta_log', hint: 'Each commit is a JSON file; each line is an action.',
     options: ['add', 'remove', 'metaData', 'protocol', 'commitInfo', 'txn'],
     items: [
      {q: 'A data file now belongs to the table (with path, size and statistics).', a: 0, why: 'Readers use the stats to skip files.'},
      {q: 'A file no longer belongs to the table; it stays on storage until VACUUM.', a: 1, why: 'That is why time travel works.'},
      {q: 'Who, when, which operation, and metrics like numUpdatedRows.', a: 4, why: 'DESCRIBE HISTORY shows these.'},
      {q: 'Schema, partition columns and table properties.', a: 2, why: 'A schema change or ALTER TABLE … SET TBLPROPERTIES writes a new metaData action.'},
      {q: 'Minimum reader and writer versions and the table features in use.', a: 3, why: 'Enabling a feature can lock out old readers.'},
      {q: 'The last batch committed by a streaming or idempotent writer (app id and version).', a: 5, why: 'Used by txnAppId/txnVersion writes in Chapter 18.'}],
     explain: `<pre><code>UPDATE one row in a 1-million-row file (no deletion vectors):
{"commitInfo": {"operation": "UPDATE", "operationMetrics": {"numUpdatedRows": "1"}}}
{"remove": {"path": "part-001.parquet", "dataChange": true}}
{"add":    {"path": "part-009.parquet", "dataChange": true, "stats": "{\\"numRecords\\":1000000}"}}</code></pre>
      <p>The whole file was rewritten for one row: the reason deletion vectors exist.</p>`},

    {type: 'order', title: 'How a read works', hint: 'Order the steps a reader takes.',
     steps: ['Find the latest checkpoint (via _last_checkpoint)', 'Read the checkpoint, then apply every JSON commit after it, in order', 'Get the list of active files with their statistics', 'Use statistics to skip files that cannot match', 'Read only the remaining Parquet files'],
     doneMsg: 'Checkpoints keep a table with 50,000 commits fast to open.',
     explain: `<p>A <b>checkpoint</b> is a Parquet summary of the whole table state, written periodically (<code>delta.checkpointInterval</code>: every 100 commits on recent Databricks runtimes, 10 on older tables and some open-source setups).</p>`},

    {type: 'mcq', title: 'Optimistic concurrency', hint: 'Delta assumes conflicts are rare and checks at commit time.',
     items: [
      {q: 'Two jobs INSERT INTO (blind append) the same table at once.', o: ['Conflict', 'Never conflict', 'Only with Serializable', 'Only on Fridays'], a: 1, why: 'Blind appends never conflict.'},
      {q: 'Writer A read version 10 and tries to commit 11, but B already committed 11 touching different files. Result?', o: ['A fails', 'A checks for a logical conflict, finds none, and commits as 12 automatically', 'B is rolled back', 'Both fail'], a: 1, why: 'Only real overlaps fail.'},
      {q: 'Two MERGEs (Indonesia and Singapore) on <code>t.order_id = s.order_id</code>; one fails with ConcurrentAppendException. Best first fix?', o: ['Retry forever', 'Add the separating column to the condition (AND t.country = \'SG\') so jobs touch different files', 'VACUUM', 'Serializable isolation'], a: 1, why: 'Then: deletion vectors + liquid clustering (row-level concurrency), run them in sequence, retry with backoff.'},
      {q: 'Default isolation level?', o: ['Serializable', 'WriteSerializable', 'Read committed', 'Snapshot only'], a: 1, why: 'Serializable is stricter and causes more conflicts.'},
      {q: 'What removes many file-level conflicts on recent runtimes?', o: ['Row-level concurrency (with deletion vectors and liquid clustering)', 'More workers', 'OPTIMIZE', 'Photon'], a: 0, why: 'Conflicts are detected per row instead of per file.'}],
     explain: `<table><tr><th>Exception</th><th>Meaning</th></tr><tr><td>ConcurrentAppendException</td><td>Another writer added files where you read</td></tr><tr><td>ConcurrentDeleteReadException</td><td>Another writer removed a file you read</td></tr><tr><td>ConcurrentDeleteDeleteException</td><td>Two writers removed the same file</td></tr><tr><td>MetadataChangedException</td><td>Schema or properties changed: retry</td></tr><tr><td>ProtocolChangedException</td><td>Protocol upgraded mid-operation: retry</td></tr></table>
      <p>MERGE, UPDATE, DELETE and OPTIMIZE can conflict with each other when they touch the same files.</p>`},

    {type: 'mcq', title: 'Features, deletion vectors, clustering', hint: 'Modern Delta capabilities and their trade-offs.',
     items: [
      {q: 'You enable deletionVectors on a table an old external reader uses. Risk?', o: ['None', 'The protocol upgrades and the old reader may no longer read it', 'Data loss', 'Slower writes'], a: 1, why: 'Some features can be dropped later (ALTER TABLE … DROP FEATURE), some not easily.'},
      {q: 'With deletion vectors, DELETE one row…', o: ['Rewrites the file', 'Writes a tiny bitmap marking the row deleted', 'Is not allowed', 'Deletes the table'], a: 1, why: 'Readers skip marked rows; physical removal happens later.'},
      {q: 'Physically rewrite files to remove rows marked by deletion vectors.', o: ['VACUUM', 'REORG TABLE t APPLY (PURGE)', 'OPTIMIZE ZORDER', 'RESTORE'], a: 1, why: 'OPTIMIZE also rewrites them eventually.'},
      {q: 'A new UC managed table with predictive optimization; let Databricks choose clustering keys.', o: ['PARTITIONED BY', 'ZORDER', 'CLUSTER BY AUTO', 'Nothing'], a: 2, why: 'Picks keys from query patterns.'},
      {q: 'Filter column has millions of distinct values. Hive-style partitioning on it is…', o: ['Ideal', 'Terrible (tiny files); use liquid clustering', 'Required', 'The same as Z-ORDER'], a: 1, why: 'Liquid clustering keys can change later with ALTER TABLE … CLUSTER BY (new).'}],
     explain: `<table><tr><th></th><th>Partitioning</th><th>Z-ORDER</th><th>Liquid</th><th>Auto liquid</th></tr><tr><td>Change keys</td><td>Rewrite table</td><td>Per OPTIMIZE</td><td>ALTER … CLUSTER BY</td><td>Databricks picks</td></tr><tr><td>Incremental</td><td>Yes</td><td>No</td><td>Yes</td><td>Yes</td></tr><tr><td>Use for</td><td>Legacy, huge low-cardinality key</td><td>Legacy</td><td>Most new tables</td><td>UC managed + predictive optimization</td></tr></table>`},

    {type: 'mcq', title: 'CDF, privacy, UniForm, clones', hint: 'Propagate changes, forget people, share formats, copy tables.',
     items: [
      {q: 'Which _change_type values does the change data feed produce?', o: ['insert, delete, update_preimage, update_postimage', 'add, remove', 'new, old', 'I, U, D'], a: 0, why: 'Plus _commit_version and _commit_timestamp.'},
      {q: 'Gold must update incrementally from a Silver table that receives UPDATEs.', o: ['A plain streaming read of Silver', 'Read Silver\'s change feed and MERGE inserts/postimages and apply deletes', 'Full rebuild only', 'A shallow clone'], a: 1, why: 'Plain streaming reads need append-only sources.'},
      {q: 'GDPR delete with deletion vectors on. Correct sequence?', o: ['DELETE only', 'DELETE → REORG … APPLY (PURGE) → VACUUM after retention, plus Bronze files, CDF, clones and exports', 'VACUUM only', 'RESTORE'], a: 1, why: 'The hard part is knowing every copy.'},
      {q: 'Let an Iceberg engine read a Delta table without copying data.', o: ['Deep clone', 'UniForm (writes Iceberg metadata alongside Delta)', 'Delta Sharing only', 'CONVERT TO DELTA'], a: 1, why: 'Data files are shared; Hudi support is in preview.'},
      {q: 'A shallow clone suddenly fails to read. Likely cause?', o: ['Photon', 'VACUUM on the source removed files the clone points to', 'Too many columns', 'A grant'], a: 1, why: 'Deep clones copy data: backups and migrations.'}],
     explain: `<pre><code>ALTER TABLE t SET TBLPROPERTIES (delta.enableChangeDataFeed = true);
SELECT * FROM table_changes('sales.silver.customers', 15, 20);
spark.readStream.option("readChangeFeed", "true").option("startingVersion", 15).table("sales.silver.customers")

DELETE FROM sales.silver.customers WHERE customer_id = 'C-123';
REORG TABLE sales.silver.customers APPLY (PURGE);
VACUUM sales.silver.customers;   -- default retention 7 days</code></pre>`},

    {type: 'check', title: 'Do it for real', hint: 'In Free Edition, with a small table of your own.',
     tasks: [
      {title: 'Make a table and watch its history', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.dv_demo AS SELECT id, id % 10 AS grp FROM range(100000);\nUPDATE workspace.default.dv_demo SET grp = -1 WHERE id = 7;\nDELETE FROM workspace.default.dv_demo WHERE id = 8;\nDESCRIBE HISTORY workspace.default.dv_demo;</code></pre>Read operationMetrics for the UPDATE: numUpdatedRows, numDeletionVectorsAdded or files rewritten.'},
      {title: 'Check features and properties', how: '<pre><code>%sql\nSHOW TBLPROPERTIES workspace.default.dv_demo;\nDESCRIBE DETAIL workspace.default.dv_demo;</code></pre>Look for delta.enableDeletionVectors, minReaderVersion, minWriterVersion and tableFeatures.'},
      {title: 'Purge deleted rows physically', how: '<pre><code>%sql\nREORG TABLE workspace.default.dv_demo APPLY (PURGE);\nDESCRIBE HISTORY workspace.default.dv_demo;</code></pre>'},
      {title: 'Use the change data feed', how: '<pre><code>%sql\nALTER TABLE workspace.default.dv_demo SET TBLPROPERTIES (delta.enableChangeDataFeed = true);\nUPDATE workspace.default.dv_demo SET grp = 99 WHERE id &lt; 3;\nSELECT * FROM table_changes(\'workspace.default.dv_demo\', 0) WHERE _change_type LIKE \'update%\';</code></pre>Start from the version where CDF was enabled if version 0 errors.'},
      {title: 'Clone it', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.dv_shallow SHALLOW CLONE workspace.default.dv_demo;\nCREATE OR REPLACE TABLE workspace.default.dv_deep DEEP CLONE workspace.default.dv_demo;\nDESCRIBE HISTORY workspace.default.dv_shallow;</code></pre>'},
      {title: 'Try liquid clustering', how: '<pre><code>%sql\nALTER TABLE workspace.default.dv_demo CLUSTER BY (grp);\nOPTIMIZE workspace.default.dv_demo;\nDESCRIBE DETAIL workspace.default.dv_demo;</code></pre>See clusteringColumns.'}],
     explain: `<p>You saw log actions through history, table features, deletion vectors and purge, change data feed, clones and liquid clustering on a real table.</p>`}
  ],
  summary: `
    <h3>Log</h3>
    <p>JSON commit per version with actions add, remove, metaData, protocol, commitInfo, txn. Checkpoints (Parquet state summaries, delta.checkpointInterval) keep reads fast; readers use file stats to skip.</p>
    <h3>Concurrency</h3>
    <p>Optimistic: write, then check at commit; auto-retry if no logical conflict. WriteSerializable default. Blind appends never conflict; MERGE/UPDATE/DELETE/OPTIMIZE can when touching the same files. Fix with selective conditions, row-level concurrency, sequencing, retries.</p>
    <h3>Features</h3>
    <p>Table features upgrade the protocol and can lock out old readers. Deletion vectors: cheap small changes, physical removal via OPTIMIZE or REORG … APPLY (PURGE). Clustering: partitioning (legacy, low cardinality), Z-ORDER (legacy), liquid (new tables), CLUSTER BY AUTO.</p>
    <h3>CDF, privacy, copies</h3>
    <p>CDF: insert, delete, update_preimage, update_postimage; table_changes or readChangeFeed. GDPR: DELETE, PURGE, VACUUM, and every copy. UniForm: Iceberg metadata on shared files. Shallow clone (metadata, breaks after source VACUUM) vs deep clone (full copy).</p>`
});
