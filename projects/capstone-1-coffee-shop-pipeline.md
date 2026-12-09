# Capstone 1: Coffee Shop Pipeline

> **Level:** Projects  
> **Time:** 8-12 h  
> **Before this:** Level 2 (ch06 to ch11)
>
> **You will be able to:**
> - Build Bronze, Silver, Gold end to end
> - Automate, break, restore, secure and visualise it

Build one end-to-end project. It ties all weeks together and is the best exam prep there is.

1. **Create** a catalog/schema (or use `workspace.default`) and a Volume called `coffee`.
2. **Generate or download** small sales files (CSV or JSON). Upload batch 1 into `coffee/landing`.
3. **Bronze:** ingest with Auto Loader into `bronze_sales`.
4. **Silver:** remove duplicates, cast `amount` to decimal, drop rows with null `sale_id`.
5. **Gold:** `gold_daily_revenue` (revenue per day) and `gold_top_products`.
6. **Automate:** put it in a Job, or a declarative pipeline, with a daily schedule.
7. **Break it on purpose:** upload a file with a bad column and watch schema enforcement react.
8. **Time travel:** accidentally delete rows from Silver, then `RESTORE` them.
9. **Share safely:** create a group (or use a test user) and `GRANT` read access to Gold only.
10. **Visualize:** build a simple dashboard from `gold_daily_revenue`.

When you finish, you will have practiced most of the Associate exam topics with your own hands.

---

← Previous: [Chapter 23: Architecture case studies and big comparisons](../level-4-advanced/ch23-architecture-case-studies.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 25: Capstone projects 2 and 3](capstones-2-and-3.md) →
