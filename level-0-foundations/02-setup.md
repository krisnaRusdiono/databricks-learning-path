# Setup your workspace

> **Level:** Level 0: Foundations  
> **Time:** 1 h  
> **Before this:** Module 0-01
>
> **You will be able to:**
> - Create a Free Edition workspace
> - Run your first notebook cell

Good news: Databricks runs in your browser, so there is almost nothing to install.

**Step 1: Create a Databricks Free Edition account.** Sign up on the Databricks website. You get a real workspace instantly. It is serverless-only and has usage quotas, and it is for non-commercial learning. Because it is serverless-only, topics about manually configuring classic clusters can only be studied by reading. If your company gives you a paid workspace or trial, use that too.

**Step 2: A modern browser** (Chrome, Edge, Firefox).

**Step 3 (recommended): Python 3.10 or newer and VS Code** on your computer, to practice plain Python outside Databricks.

**Step 4: Git and a GitHub account.** Databricks can connect to Git for version control, and it is good professional practice.

**Step 5 (later, optional): Databricks CLI**, a command-line tool for managing your workspace.

**Step 6: A notes tool and flashcards** (Notion, Obsidian, Anki, or plain paper). You will write your own cheat sheet as you go.

**Your first 15 minutes:**

1. Sign in to your workspace and look at the left sidebar (Workspace, Catalog, Jobs & Pipelines, SQL, Compute).
2. Create a new Notebook.
3. Run this in the first cell:

```
print('Hello Databricks!')
display(spark.range(5))
```

If you see a small table with numbers 0 to 4, you just ran your first Spark job.

---

← Previous: [Prerequisites](01-prerequisites.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [The big picture](03-the-big-picture.md) →
