# Databricks Learning Path: from zero to advanced

> **Disclaimer:** This is an independent, unofficial study guide. It is not affiliated with, endorsed by, or sponsored by Databricks, Inc. Databricks and related product names are trademarks of their respective owners. The practice questions are original and are not real exam questions. Databricks renames products and updates its exam guides often: this content was last checked in December 2026. Always confirm against the official exam guide and documentation before you book an exam.

## Live app

The interactive app is live at **https://databricks-learning-path.vercel.app**. It is served by Vercel from [krisnaRusdiono/databricks-learning-path](https://github.com/krisnaRusdiono/databricks-learning-path), a copy on the author's personal account that exists only to deploy the site. This repository is the source: open issues and pull requests here, not on the copy.

## The guide

This folder is the guide split into modules. Work through it top to bottom, and tick off each module in [PROGRESS.md](PROGRESS.md).

## How the path works

```
00 Start here  ->  Level 0 Foundations  ->  Level 1 Explorer  ->  Level 2 Associate
                                                                   |  Capstone 1
                                                                   |  Associate question bank (51/60)
                                                                   v
                   Level 4 Advanced  <-  Level 3 Practitioner
                   |  Capstones 2 and 3
                   |  Professional practice exam (24/30)
```

The **8-week study plan** in `00-start-here` maps weeks to Levels 1 and 2. Levels 3 and 4 are self-paced; plan 6 to 10 more weeks.

## How each module is built

1. **Header:** level, time estimate, what to finish first, learning objectives.
2. **Lessons:** explanation, worked examples, comparison tables, traps.
3. **Level up:** harder, closer-to-production material.
4. **Takeaway notes:** rewrite these in your own words.
5. **Self-test:** answer before moving on; under 80% means re-read.
6. **Footer:** previous / next links.

Chapter numbers (ch01 to ch26) are kept from the original guide, so a note like "[Ch 6]" in an exam question points to `ch06-...`.

## Course map

### [Start here](00-start-here/README.md)

- [Welcome and the learning ladder](00-start-here/01-welcome-and-ladder.md) (0.5 h)
- [Choose your certification](00-start-here/02-choose-your-certification.md) (0.5 h)
- [The 8-week study plan](00-start-here/03-eight-week-study-plan.md) (Reference for 8 weeks)
- [Study habits, mistakes, and exam strategy](00-start-here/04-study-habits-and-exam-strategy.md) (0.5 h)

### [Level 0: Foundations](level-0-foundations/README.md)

- [Prerequisites](level-0-foundations/01-prerequisites.md) (1-5 h (depends on you))
- [Setup your workspace](level-0-foundations/02-setup.md) (1 h)
- [The big picture](level-0-foundations/03-the-big-picture.md) (1 h)

### [Level 1: Explorer](level-1-explorer/README.md)

- [Chapter 1: The Databricks platform and architecture](level-1-explorer/ch01-platform-architecture.md) (3 h)
- [Chapter 2: Compute (the machines that run your work)](level-1-explorer/ch02-compute.md) (4 h)
- [Chapter 3: Notebooks and workspace tools](level-1-explorer/ch03-notebooks-and-workspace-tools.md) (3 h)
- [Chapter 4: Apache Spark fundamentals](level-1-explorer/ch04-spark-fundamentals.md) (6 h)
- [Chapter 5: Data objects: tables, views, and volumes](level-1-explorer/ch05-tables-views-volumes.md) (4 h)

### [Level 2: Associate](level-2-associate/README.md)

- [Chapter 6: Delta Lake deep dive](level-2-associate/ch06-delta-lake.md) (6 h)
- [Chapter 7: SQL and data transformation toolkit](level-2-associate/ch07-sql-transformations.md) (6 h)
- [Chapter 8: Data ingestion and Structured Streaming](level-2-associate/ch08-ingestion-and-streaming.md) (6 h)
- [Chapter 9: Medallion architecture and declarative pipelines](level-2-associate/ch09-medallion-and-pipelines.md) (6 h)
- [Chapter 10: Jobs, orchestration, and deployment](level-2-associate/ch10-jobs-and-deployment.md) (4 h)
- [Chapter 11: Unity Catalog, security, and sharing](level-2-associate/ch11-unity-catalog-and-security.md) (5 h)
- [Chapter 12: Databricks SQL, dashboards, performance, and cost](level-2-associate/ch12-sql-dashboards-performance-cost.md) (4 h)
- [Chapter 13: Machine learning and generative AI on Databricks (overview)](level-2-associate/ch13-ml-and-genai-overview.md) (3 h)

### [Level 3: Practitioner](level-3-practitioner/README.md)

- [Chapter 16: Spark performance engineering](level-3-practitioner/ch16-spark-performance.md) (8 h)
- [Chapter 17: Delta Lake internals](level-3-practitioner/ch17-delta-internals.md) (6 h)
- [Chapter 18: Advanced Structured Streaming](level-3-practitioner/ch18-advanced-streaming.md) (8 h)
- [Chapter 19: Data modeling and pipeline design patterns](level-3-practitioner/ch19-data-modeling-patterns.md) (6 h)

### [Level 4: Advanced / Professional](level-4-advanced/README.md)

- [Chapter 20: Production engineering: code, tests, and CI/CD](level-4-advanced/ch20-production-engineering.md) (8 h)
- [Chapter 21: Governance at scale](level-4-advanced/ch21-governance-at-scale.md) (6 h)
- [Chapter 22: Cost management and platform operations](level-4-advanced/ch22-cost-and-operations.md) (5 h)
- [Chapter 23: Architecture case studies and big comparisons](level-4-advanced/ch23-architecture-case-studies.md) (5 h)

### [Projects](projects/README.md)

- [Capstone 1: Coffee Shop Pipeline](projects/capstone-1-coffee-shop-pipeline.md) (8-12 h)
- [Chapter 25: Capstone projects 2 and 3](projects/capstones-2-and-3.md) (15-25 h)

### [Exams](exams/README.md)

- [Chapter 14: Practice question bank (exam style)](exams/associate-question-bank.md) (2 h per attempt)
- [Chapter 24: Professional-style practice exam](exams/professional-practice-exam.md) (1.5 h per attempt)

### [Cheat sheets](cheat-sheets/README.md)

- [Chapter 15: Master cheat sheet](cheat-sheets/associate-cheat-sheet.md) (Review)
- [Chapter 26: Advanced cheat sheet](cheat-sheets/advanced-cheat-sheet.md) (Review)

### [Reference](reference/README.md)

- [Glossary](reference/glossary.md) (Reference)
- [Resources](reference/resources.md) (Reference)

## Your next step

1. Find your level in **Section 0.5** (the learning ladder) and start at the first chapter you cannot explain aloud.
2. If you are new, start Week 1 today: create your Free Edition account, run the Hello Databricks cell, and run the lazy-evaluation lab.
3. After every chapter, work its **Level-up** block and answer the drill questions with the answers covered.
4. Once you pass 51 of 60 in Chapter 14 and finish Capstone 1, continue with **Part 3** (Chapter 16 onward) and Capstones 2 and 3.
5. Keep a mistake log. Re-test the topics in it every week.

---

## Credits

- **Author:** Krisna ([github.com/krisnarusdionodev](https://github.com/krisnarusdionodev)), who planned, reviewed and published this course.
- **Writing help:** drafted and fact-checked with Claude (Anthropic), then reviewed by the author.
- **Sources:** every source used to write and check the content is listed in [reference/resources.md](reference/resources.md#sources-used-for-this-guide).

## Contributing and license

Corrections and updates are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). The learning content is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and the code under MIT; details in [LICENSE](LICENSE).
