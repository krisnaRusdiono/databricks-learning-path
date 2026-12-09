# Welcome and the learning ladder

> **Level:** Start here  
> **Time:** 0.5 h  
> **Before this:** None
>
> **You will be able to:**
> - Know the five levels (0 to 4) and where you start
> - Know what 'done' looks like at each level

## Hello, future Databricks pro

Think of me as your mentor. Here is how we will work:

- **Learn by doing.** Every concept comes with a small exercise you run yourself.
- **One idea at a time.** Each idea gets an analogy, a picture, and a tiny example.
- **Exam-aware.** Everything is tied back to what certification exams actually ask.

**Time plan:** about 8 weeks at 6-8 hours per week. Faster is fine, slower is fine. Consistency beats speed.

**Assumption:** since you did not name a certification, this guide targets the **Databricks Certified Data Engineer Associate**, the most common starting point. It covers the core platform that every other Databricks exam builds on, so nothing you learn here is wasted. Section 1 helps you pick a different one.

## The learning ladder: from zero to advanced

This guide is no longer only exam prep. It is a full path from "I have never opened Databricks" to "I can design, build, test, secure, and operate a production lakehouse." The certification is a milestone on the way, not the finish line.

**A note on accuracy:** Databricks changes quickly. Everything here is written to be close to how the platform really works, and the concepts are stable, but exact menu names, defaults, and limits can drift. When a detail matters (an exam, a production setting), confirm it in the official documentation.

### The five levels

| Level | Name | You can... | Study | Milestone that proves it | Matching certification |
| --- | --- | --- | --- | --- | --- |
| 0 | Foundations | Write SQL with JOIN and GROUP BY, read basic Python, explain files vs tables | Sections 2 to 4 | Solve the self-check in Section 2 without help | None |
| 1 | Explorer | Use notebooks, compute, tables, views, and volumes with confidence | Chapters 1 to 5 | Load a CSV into a governed table and query it from SQL and Python | None |
| 2 | Associate engineer | Build an incremental Bronze to Gold pipeline, schedule it, and secure it | Chapters 6 to 15 | Capstone 1 (Coffee Shop Pipeline), 51 of 60 in Chapter 14 | Data Engineer Associate |
| 3 | Practitioner | Tune slow jobs, handle concurrency and late data, model a warehouse layer | Chapters 16 to 19 | Capstone 2 (Coffee Chain at Scale) | Preparation for Professional |
| 4 | Advanced engineer | Ship tested code through CI/CD, govern many teams, control cost, design architectures | Chapters 20 to 23, then 24 to 26 | Capstone 3 (Production Platform), 24 of 30 in Chapter 24 | Data Engineer Professional |

```
  LEVEL 0        LEVEL 1          LEVEL 2              LEVEL 3                LEVEL 4
  SQL, Python -> Platform,     -> Delta, ingestion, -> Performance, Delta  -> CI/CD, testing,
  data basics    compute,         pipelines, jobs,     internals, advanced     governance at scale,
                 tables           Unity Catalog        streaming, modeling     cost, architecture
     |              |                  |                     |                      |
  Sections 2-4   Ch 1-5           Ch 6-15               Ch 16-19               Ch 20-26
                                  [Associate exam]                             [Professional exam]
```

### The 16-week plan

Weeks 1 to 8 are the roadmap in Section 5 (Levels 0 to 2). Weeks 9 to 16 continue it.

| Week | Theme | Read | Lab |
| --- | --- | --- | --- |
| 9 | Reading the Spark UI and tuning | Ch 16 | Make a slow skewed join, find it in the Spark UI, fix it with salting or broadcast |
| 10 | Delta Lake internals | Ch 17 | Open `_delta_log` JSON files and explain every action. Trigger a concurrent write conflict on purpose |
| 11 | Advanced streaming | Ch 18 | Build a stream-stream join with watermarks, then an idempotent `foreachBatch` MERGE |
| 12 | Modeling and patterns | Ch 19 | Build a star schema in Gold and a hand-written SCD Type 2 MERGE |
| 13 | Production code and tests | Ch 20 | Move your Silver logic into a Python module with pytest tests |
| 14 | CI/CD with Asset Bundles | Ch 20 | Deploy Capstone 2 to a `dev` and a `prod` target from the CLI |
| 15 | Governance at scale and cost | Ch 21, 22 | Design group-based access for three teams. Write a cost-per-job query on system tables |
| 16 | Architecture and review | Ch 23 to 26 | Write a one-page design for a case study, then take the Chapter 24 exam |

### How to study each chapter

1. **Read** the core sections once without taking notes.
2. **Run** every code block yourself. Change one thing and predict the result before running it again.
3. **Work the Level-up block:** the extra examples, comparisons, and traps.
4. **Rewrite the takeaway notes** in your own words. If you cannot, re-read that section.
5. **Answer the self-test and drill questions** with the answers covered. Track misses in a "mistake log".
6. **Teach it back:** explain the chapter aloud in two minutes. Gaps show up immediately.

---

[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Choose your certification](02-choose-your-certification.md) →
