# Prerequisites

> **Level:** Level 0: Foundations  
> **Time:** 1-5 h (depends on you)  
> **Before this:** None
>
> **You will be able to:**
> - Check your SQL, Python and data basics
> - Fill gaps before Level 1

Nothing is officially mandatory, but these four things make everything easier:

- **SQL basics (most important).** SELECT, WHERE, GROUP BY, ORDER BY, JOIN. A large part of the exam is SQL.
- **Python basics.** Variables, functions, lists, dictionaries, loops. You only need enough to read PySpark code.
- **Data basics.** What a table, row, and column are. What CSV, JSON, and Parquet files are. What ETL (Extract, Transform, Load) means.
- **Cloud basics.** What a cloud provider is (AWS, Azure, Google Cloud) and what object storage is (S3, ADLS, GCS: a giant online folder for files).

**Quick self-check.** Can you explain what this does?

```
SELECT city, COUNT(*) AS customers
FROM customers
WHERE active = true
GROUP BY city
ORDER BY customers DESC;
```

If yes (it counts active customers per city, biggest city first), you are ready. If not, spend a week or two on free SQL practice first. It is the best investment you can make.

---

← Previous: [Study habits, mistakes, and exam strategy](../00-start-here/04-study-habits-and-exam-strategy.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Setup your workspace](02-setup.md) →
