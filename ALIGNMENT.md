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

Not checked against an official PDF yet. Third-party sources describe a new outline dated October 2026 (Lakeflow, AUTO CDC, Liquid Clustering, VARIANT). Check it before starting Level 3.
