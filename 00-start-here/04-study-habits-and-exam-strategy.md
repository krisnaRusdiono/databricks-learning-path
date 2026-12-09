# Study habits, mistakes, and exam strategy

> **Level:** Start here  
> **Time:** 0.5 h  
> **Before this:** None
>
> **You will be able to:**
> - Set a daily and weekly study rhythm
> - Avoid the classic beginner traps
> - Use the keyword radar on exam questions

## Your weekly rhythm

- **Daily (about 1.5 hours):** 15 min flashcard recap, 60 min hands-on lab, 15 min writing notes in your own words.
- **Weekly:** one 30-minute review quiz on that week's topics, and one update to your personal cheat sheet.
- **Every two weeks:** rebuild a past lab from scratch without looking.

## Common beginner mistakes

- Skipping SQL practice and jumping straight to fancy features.
- Only watching videos and never running code. Type everything yourself.
- Confusing a **view**, a **temp view**, and a **table** (a view stores a query, not data).
- Forgetting that Spark is lazy, then wondering why nothing happened.
- Mixing up Auto Loader and COPY INTO.
- Granting `SELECT` but forgetting `USE CATALOG` and `USE SCHEMA`.
- Studying outdated naming and being confused by newer exam wording.
- Leaving expensive compute running in a paid workspace.

## Exam strategy

- **Use the official Exam Guide** as your checklist, and weight your study time by its percentages.
- **Understand, do not memorize.** Questions test whether you know *when* to use something.
- **Keyword radar:**
  - *Incrementally load new files*: think Auto Loader.
  - *Who can access what*: think Unity Catalog and GRANT.
  - *Undo or inspect past versions*: think time travel, RESTORE, DESCRIBE HISTORY.
  - *Many small files slowing queries*: think OPTIMIZE.
  - *Reclaim storage from old files*: think VACUUM.
  - *Update or insert in one step*: think MERGE.
  - *Data quality rules in a pipeline*: think expectations.
  - *Run tasks in order on a schedule*: think Jobs.
  - *Same code to dev, test and prod*: think Declarative Automation Bundles.
  - *One task runs far longer than the rest of its stage*: think data skew in the Spark UI.
- **Read code carefully.** Many questions show a snippet and ask what it does or which line completes it. Know the exact syntax of `MERGE`, `COPY INTO`, `CREATE TABLE AS`, and the Auto Loader options.
- **Time management:** with about 2 minutes per question, flag hard ones and come back.
- **Eliminate wrong answers first.** Usually two options are clearly wrong.
- **Beware old study material.** Product names changed (Delta Live Tables became declarative pipelines, Workflows became Jobs, Repos became Git folders, Databricks Asset Bundles became Declarative Automation Bundles). Check the date on any course or practice test you use.
- **Exam day:** if it is online and proctored, do the system check early, prepare your ID, and use a quiet, clear desk.

---

← Previous: [The 8-week study plan](03-eight-week-study-plan.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Prerequisites](../level-0-foundations/01-prerequisites.md) →
