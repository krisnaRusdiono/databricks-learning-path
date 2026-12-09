# Alignment with the official exam guides

Checked on 2026-12-07 against the **Data Engineer Associate** exam guide (exam published May 4, 2026; guide updated August 6, 2026) from the [official certification page](https://www.databricks.com/learn/certification/data-engineer-associate). Re-check two weeks before booking: Databricks updates the guide without notice.

## Verdict

The course is still aligned. Chapters 1 to 13 cover almost every objective, including Lakeflow Connect, Liquid Clustering, predictive optimization, AUTO CDC, ABAC, row filters and column masks, DENY, Jobs triggers (file arrival, table update), control flow, Git folders and bundles.

The planning layer was out of date: the 2026 outline adds **Implementing CI/CD (10%)** and **Troubleshooting, Monitoring, and Optimization (10%)** at Associate level. On 2026-12-07 these Start-here files were updated: 02 (sections and weights), 03 (weeks 6 and 8), 04 (keyword radar, renamed products).

## Exam outline (Associate)

| Section | Weight | Main chapters |
|---|---:|---|
| Databricks Intelligence Platform | 6% | Ch 1, 2 |
| Data Ingestion and Loading | 21% | Ch 8 |
| Data Transformation and Modeling | 22% | Ch 4, 7, 9 |
| Working with Lakeflow Jobs | 16% | Ch 10 |
| Implementing CI/CD | 10% | Ch 3, 10 |
| Troubleshooting, Monitoring, and Optimization | 10% | Ch 4, 6, 12 |
| Governance and Security | 15% | Ch 5, 11 |

## Gaps to fill when building those lessons

- ~~Ch 10 bundle rename and `BUNDLE_VAR_` secrets~~: added on 2026-12-07.
- ~~Jobs run history and task graph~~: added to Ch 10 (10.8) on 2026-12-07.
- ~~Tuning settings (`autoBroadcastJoinThreshold`, `default.parallelism`, memory)~~: added to Ch 4 on 2026-12-07.
- ~~Diagnosing cluster startup failures, library conflicts and out-of-memory errors~~: added to Ch 2 (section 2.11) on 2026-12-07.
- ~~Lakeflow Connect standard vs managed connectors~~: added to Ch 8 on 2026-12-07.
- ~~Audit log delivery, managed/external conversion, DENY nuance~~: added to Ch 11 on 2026-12-07. Docs checked: SQL DENY is hive_metastore-only; UC has ABAC DENY policies (Beta).

## Professional exam

Checked on 2026-12-09 against the **Data Engineer Professional** outline dated October 9, 2026. Two third-party guides that cite the official PDF agree on the outline below; the PDF itself was not read. The certification web page may still show the older ten-section outline: trust the PDF. 60 scored questions, 120 minutes, no published pass mark.

| Section | Weight | Main chapters |
|---|---:|---|
| Developing Code for Data Processing using Python and SQL | 23% | Ch 4, 8, 9, 10, 16, 18, 20 |
| Data Ingestion & Acquisition | 12% | Ch 8, 18, 21, 23 |
| Data Manipulation | 12% | Ch 7, 9, 19 |
| Monitoring and Alerting | 10% | Ch 12, 20, 22 |
| Cost & Performance Optimization | 15% | Ch 6, 16, 17, 22 |
| Ensuring Data Security and Compliance | 8% | Ch 11, 17, 21 |
| Data Governance | 5% | Ch 11, 21 |
| Debugging and Deploying | 10% | Ch 2, 10, 16, 20 |
| Data Modeling | 5% | Ch 19, 23 |

**Added on 2026-12-09** (notes and interactive lessons):

- Ch 19.8: VARIANT (`parse_json`, `variant_get`, `try_variant_get`, path syntax) and Unity Catalog metric views.
- Ch 20.9: `assertSchemaEqual`, `DataFrame.transform`, serverless environment dependencies and version pinning, serverless performance mode, repair runs.
- Ch 21.9: governed tags, hashing, tokenization, generalization, pseudonymization, GDPR delete then VACUUM.
- Ch 20 and Ch 22: the Declarative Automation Bundles name (renamed March 2026), and a corrected statement on DBU rates (serverless SQL can cost more per DBU than all-purpose, so compare total cost).

**Still thin** (fine to study from the official docs):

- Kinesis and Pub/Sub sources (Kafka is covered in depth; the patterns are the same).
- AUTO CDC and ingestion into **Iceberg** targets; `ai_query` inside pipelines (mentioned in Ch 13 only).
- SQL alerts on monitoring queries (Ch 12 has the basics).
- The professional practice exam has 30 questions and does not yet test the 2026 additions above. Use it for the core, and the Ch 19 to 21 lesson missions for the new topics.

## Verdict: is this enough to learn from in 2026?

**Associate: yes.** Chapters 1 to 13, Capstone 1 and the 60-question bank cover every section of the 2026 outline, and the product names are current (Lakeflow, AUTO CDC, Declarative Automation Bundles, ABAC).

**Professional: yes for the concepts, not on its own for the experience.** After the 2026-12-09 additions, every one of the nine sections has a home chapter and an interactive lesson. What the course cannot provide is the year of hands-on work Databricks recommends: Capstones 2 and 3 are the substitute, and they are not optional. A learner who skips them and only clicks through lessons will recognise the terms but miss the scenario questions.

**Shelf life.** Databricks renames products and rewrites exam guides several times a year. Re-check the official exam guide two weeks before booking, and treat any feature name here as "true in December 2026".

## Judgement on learner progress

Total effort is about **150 to 180 hours**: roughly 75 to 85 h for Start, Level 0 to 2, Capstone 1 and the Associate bank, then 70 to 90 h for Levels 3 and 4, Capstones 2 and 3 and the Professional exam.

| Stage | Realistic pace (8 to 10 h a week) | Ready to move on when |
|---|---|---|
| Level 0 to 2 + Capstone 1 | 8 to 10 weeks | Capstone 1 works end to end **and** 51/60 on the Associate bank, then book the Associate exam |
| Level 3 | 3 to 4 weeks | Every Level 3 lesson at 80% or more, and you can explain a skew fix and an SCD2 MERGE without notes |
| Level 4 + Capstones 2 and 3 | 4 to 6 weeks | Both capstones meet their acceptance criteria **and** 24/30 on the Professional practice exam |

**Where learners stall:**

- **Python.** Level 3 and 4 code is mostly PySpark, and the Professional exam's largest section (23%) is "Python and SQL". A SQL-only learner should spend 10 to 20 hours on basic Python (functions, lists, dicts, imports) before Level 3, or Chapters 16, 18 and 20 will be slow.
- **Capstones.** Lesson scores rise quickly because questions are recognisable; capstones expose what is not yet understood. Judge readiness by the capstones, not by the lesson percentages.
- **Workspace limits.** Free Edition lacks some Level 4 features (multiple workspaces, service principals, some system tables). Writing down how you would do it counts, but try a trial workspace for at least the bundle and CI/CD steps.

A score of 80% or more on a lesson means "understood"; the exam targets (51/60, 24/30) mean "ready to book". The professional target is deliberately stricter than the likely pass mark because the real exam is longer and covers the 2026 additions.
