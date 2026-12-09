// Lesson for level-4-advanced/ch23-architecture-case-studies.md.
LESSONS.push({
  id: 'ch23',
  title: 'Ch 23: Architecture case studies',
  intro: 'Putting it all together: a repeatable way to answer design questions, four case studies (retail POS, IoT, database CDC, a RAG assistant), and the big comparisons: Lambda vs Kappa vs incremental, Delta vs Iceberg vs Hudi, copy vs federate vs share.',
  missions: [
    {type: 'order', title: 'How to approach a design question', hint: 'Put the steps in order.',
     steps: ['Sources: what, how much, how often, batch or change feed?', 'Latency: how fresh must results be?', 'Consumers: dashboards, ML, APIs, partners?', 'Constraints: privacy, regions, budget, team skills', 'Design: ingestion → Bronze → Silver → Gold → serving, plus governance and operations', 'Trade-offs: say what you chose and what you gave up'],
     doneMsg: 'Requirements first, design second, trade-offs always.'},

    {type: 'mcq', title: 'Case A: retail POS analytics', hint: '2,000 stores send files every 15 minutes. Dashboards fresh within 1 hour. Exact daily finance totals. Card numbers must never reach analysts.',
     items: [
      {q: 'Ingestion schedule?', o: ['Continuous streaming', 'Auto Loader with availableNow every 30 minutes', 'Daily batch', 'Manual upload'], a: 1, why: 'Meets the 1-hour need at a fraction of the cost of always-on compute.'},
      {q: 'Where are card numbers hashed or dropped?', o: ['Gold', 'In the dashboard', 'Bronze: as early as possible', 'Never'], a: 2, why: 'Sensitive data removed at the first layer never leaks downstream.'},
      {q: 'Deduplicate on transaction ID in Silver with…', o: ['DISTINCT in Gold', 'dropDuplicatesWithinWatermark or MERGE', 'VACUUM', 'A temp view'], a: 1, why: 'Bounded state, or an idempotent upsert.'},
      {q: 'Finance totals must be exact despite late files.', o: ['Ignore late files', 'Recompute daily totals with a 3-day lookback', 'Append forever', 'Increase the watermark to a year'], a: 1, why: 'The Ch 19 lookback pattern with replaceWhere.'},
      {q: 'Regional managers see only their region.', o: ['One dashboard per region', 'A row filter by region', 'A separate catalog per manager', 'Trust them'], a: 1, why: 'One table, one filter.'}],
     explain: `<p>Bronze: raw rows + file path + ingest time, card hashed. Silver: typed and deduplicated. Gold: hourly store revenue (materialized view), daily finance totals with lookback. Serving: AI/BI dashboards on a serverless SQL warehouse. Ops: freshness alert if Silver is over 2 hours stale; tag <code>team=retail</code>.</p>`},

    {type: 'mcq', title: 'Case B: IoT sensor monitoring', hint: '50,000 machines send readings to Kafka every second. Alerts within 1 minute. 2 years of history.',
     items: [
      {q: 'Is always-on streaming justified here?', o: ['No, availableNow is always enough', 'Yes: the 1-minute alert requirement needs it', 'Only on weekends', 'Use a daily job'], a: 1, why: 'Choose the cheapest freshness that meets the requirement; here that is continuous.'},
      {q: 'What does Bronze keep so you can replay?', o: ['Nothing extra', 'Raw payload plus Kafka partition and offset', 'Only aggregates', 'Only the latest reading'], a: 1, why: 'Replay from Bronze if logic changes.'},
      {q: 'State store for millions of windows per machine?', o: ['Default in-memory', 'RocksDB', 'A Delta table', 'The driver'], a: 1, why: 'Keeps large state off the JVM heap.'},
      {q: 'Control storage for 2 years of per-second data?', o: ['Keep everything forever', 'Silver at full detail for 90 days; older data kept as Gold daily aggregates', 'Delete after a week', 'Store as CSV'], a: 1, why: 'The trade-off: full detail is limited in time.'},
      {q: 'Limit how much each micro-batch reads from Kafka.', o: ['maxFilesPerTrigger', 'maxOffsetsPerTrigger', 'availableNow', 'shuffle partitions'], a: 1, why: 'maxFilesPerTrigger is for file sources.'}]},

    {type: 'mcq', title: 'Cases C and D: CDC and RAG', hint: 'Database replication, then an assistant on internal documents.',
     items: [
      {q: 'Replicate PostgreSQL customers with full history, out-of-order changes, least custom code.', o: ['Hand-written SCD2 MERGE', 'AUTO CDC in a declarative pipeline, SCD Type 2, SEQUENCE BY the source log position', 'Nightly full copy', 'Federation'], a: 1, why: 'Orders can be SCD Type 1. Trade-off: logic tied to declarative pipelines.'},
      {q: 'Get the changes out of PostgreSQL in the first place.', o: ['Lakeflow Connect (or a CDC tool writing to Kafka or files)', 'Delta Sharing', 'A dashboard', 'VACUUM'], a: 0, why: 'Managed connectors where available.'},
      {q: 'What keeps a Vector Search index in sync with the chunk table?', o: ['A nightly rebuild', 'A Delta Sync index using the change data feed', 'Manual upload', 'Time travel'], a: 1, why: 'Turn CDF on for the chunk table.'},
      {q: 'Chunking for RAG?', o: ['Whole documents', 'A few hundred tokens with overlap, stored with source and page', 'One word per chunk', 'Random lengths'], a: 1, why: 'Quality depends on parsing, chunking and retrieval.'},
      {q: 'Users must not get answers from documents they may not read.', o: ['Ignore it', 'Build the index only from documents the audience may see, or filter by permissions at query time', 'Hide the sources', 'Use a bigger model'], a: 1, why: 'Governance of the source documents.'},
      {q: 'How do you know the assistant is good?', o: ['Ask one colleague', 'A test set of questions with expected answers: MLflow evaluation and tracing', 'Count tokens', 'Check latency only'], a: 1, why: 'Evaluate before and after every change.'}]},

    {type: 'mcq', title: 'Comparisons to know cold', hint: 'Lambda vs Kappa vs incremental, table formats, copy vs query in place.',
     items: [
      {q: 'Main difference between Lambda and lakehouse incremental?', o: ['Lambda is cheaper', 'Lambda has separate batch and speed code paths; incremental uses one codebase run as stream or availableNow', 'Incremental needs Kafka', 'None'], a: 1, why: 'Kappa is streaming only and reprocesses by replaying the log.'},
      {q: 'Format known for broad engine support and hidden partitioning?', o: ['Delta Lake', 'Apache Iceberg', 'Apache Hudi', 'Parquet'], a: 1, why: 'On Databricks: UniForm and Unity Catalog managed Iceberg tables.'},
      {q: 'Format known for upsert-heavy workloads and record-level indexing?', o: ['Delta Lake', 'Iceberg', 'Hudi', 'CSV'], a: 2, why: 'Started at Uber.'},
      {q: 'Occasional queries against a source database during a migration.', o: ['Ingest everything', 'Lakehouse Federation', 'Delta Sharing', 'Clean rooms'], a: 1, why: 'Query in place; copy when use becomes regular and heavy.'},
      {q: 'Data owned by another organisation, no copy by you.', o: ['Federation', 'Delta Sharing', 'Ingest', 'A temp view'], a: 1, why: 'The provider shares, you read.'},
      {q: 'Regular, heavy use with the best performance.', o: ['Ingest (copy)', 'Federation', 'Sharing', 'Any'], a: 0, why: 'Copy into Delta and optimise.'}]},

    {type: 'check', title: 'Design one yourself', hint: 'Pick a system you know (your job, an app you use) and design it on paper with the six steps.',
     tasks: [
      {title: 'Requirements', how: 'Write sources (what, volume, frequency), latency, consumers and constraints in four lines.'},
      {title: 'Layers', how: 'A table like the case studies: ingestion, Bronze, Silver, Gold, serving. Name the exact feature for each (Auto Loader, AUTO CDC, materialized view…).'},
      {title: 'Governance and operations', how: 'Where is sensitive data removed or masked? Which tags, filters and alerts?'},
      {title: 'Trade-offs', how: 'Two sentences: what you chose and what you gave up (cost vs freshness, simplicity vs flexibility).'},
      {title: 'Explain it in five minutes', how: 'Out loud, or paste it to Claude and ask for a review as a Professional exam examiner would.'}]}
  ],
  summary: `
    <h3>Method</h3>
    <p>Sources, latency, consumers, constraints → design (ingestion, Bronze, Silver, Gold, serving, governance, operations) → trade-offs.</p>
    <h3>Case studies</h3>
    <p>A Retail: availableNow every 30 min, hash cards at Bronze, dedup in Silver, lookback for exact totals, row filter by region. B IoT: continuous Kafka stream, offsets kept, watermark and windows, RocksDB, limited full-detail retention. C CDC: Lakeflow Connect + AUTO CDC (SCD2, SEQUENCE BY). D RAG: parse, chunk with overlap, Delta Sync Vector Search index via CDF, permission-aware retrieval, MLflow evaluation.</p>
    <h3>Comparisons</h3>
    <p>Lambda (two code paths) vs Kappa (stream only) vs incremental lakehouse (one codebase). Delta (Databricks integration), Iceberg (broad engines, hidden partitioning), Hudi (upserts, record indexes); UniForm for interop. Ingest for heavy use, Federation for occasional or migration, Delta Sharing for others' data.</p>
    <h3>Rule</h3>
    <p>Choose the cheapest freshness that meets the requirement, remove sensitive data early, and always state the trade-off.</p>`
});
