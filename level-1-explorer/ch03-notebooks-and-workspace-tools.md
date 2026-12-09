# Chapter 3: Notebooks and workspace tools

> **Level:** Level 1: Explorer  
> **Time:** 3 h  
> **Before this:** ch01
>
> **You will be able to:**
> - Use magic commands, widgets and dbutils
> - Work with Git folders
> - Avoid notebook state traps (%pip, %run)

## 3.1 Notebook basics

A notebook is a document made of **cells**. Each cell holds code or text. You run cells one at a time and the result appears right below. A notebook has a *default language* (Python, SQL, Scala, or R), and you can override it per cell with a magic command.

## 3.2 Magic commands (all of them you need)

| Command | What it does | Example |
| --- | --- | --- |
| `%python` | Run the cell as Python | `%python` then `print(1+1)` |
| `%sql` | Run the cell as SQL | `%sql` then `SELECT 1` |
| `%scala` | Run the cell as Scala | Rarely needed today |
| `%r` | Run the cell as R | For R users |
| `%md` | Render the cell as Markdown text | Headings and notes |
| `%sh` | Run shell commands on the driver machine | `%sh ls /tmp` |
| `%run` | Run another notebook inside this one | `%run ./helpers` |
| `%pip` | Install a Python library for this notebook session | `%pip install pandas` |
| `%fs` | Shortcut for file system commands | `%fs ls /Volumes/main/default/files` |

**Mixing languages example:** create a table with Python, then query it with SQL in the next cell.

```
# Cell 1 (Python)
df = spark.range(5)
df.createOrReplaceTempView('numbers')
```

```
%sql
SELECT id * 10 AS times_ten FROM numbers
```

The temp view is the bridge: Python created it and SQL reads it.

## 3.3 Showing results: display vs show

- `display(df)` renders a rich, sortable table with built-in chart options. Databricks-only.
- `df.show()` prints plain text rows. Works in any Spark environment.
- `displayHTML('<h1>Hi</h1>')` renders custom HTML.

## 3.4 dbutils: the Swiss army knife

`dbutils` is a built-in helper object with several groups of utilities.

| Group | Purpose | Example |
| --- | --- | --- |
| `dbutils.fs` | Work with files | `dbutils.fs.ls('/Volumes/main/default/files')` |
| `dbutils.widgets` | Add input parameters to a notebook | `dbutils.widgets.text('country', 'ID')` |
| `dbutils.secrets` | Read secrets safely | `dbutils.secrets.get('my-scope', 'db-password')` |
| `dbutils.notebook` | Run other notebooks and return values | `dbutils.notebook.run('child', 60, {'day': '2026-11-24'})` |
| `dbutils.jobs.taskValues` | Pass small values between job tasks | `dbutils.jobs.taskValues.set('rows', 100)` |

Useful `dbutils.fs` commands: `ls` (list), `cp` (copy), `mv` (move), `rm` (delete), `mkdirs` (create folder), `head` (peek at a file).

**Secrets** are never printed in clear text. If you try to display one, Databricks shows `[REDACTED]`. Always store passwords and tokens in secret scopes, never in notebook code.

## 3.5 Widget types

Widgets turn a notebook into a reusable, parameterized tool, and jobs can pass values into them.

- **text:** free text box.
- **dropdown:** pick one value from a list.
- **combobox:** type freely or pick from a list.
- **multiselect:** pick several values.

```
dbutils.widgets.dropdown('env', 'dev', ['dev', 'test', 'prod'])
env = dbutils.widgets.get('env')
print(env)
```

## 3.6 Two ways to call another notebook

|  | `%run` | `dbutils.notebook.run()` |
| --- | --- | --- |
| How it runs | Inline, in the *same* session | As a *separate* ephemeral run |
| Shares variables and functions | Yes | No |
| Parameters | No | Yes, as a dictionary |
| Returns a value | No | Yes, a string |
| Typical use | Load shared helper functions | Run a parameterized child task |

## 3.7 Where files can live

| Location | What it is | Status |
| --- | --- | --- |
| Unity Catalog Volumes | Governed storage for any file type, path `/Volumes/catalog/schema/volume/` | Recommended |
| Workspace files | Files stored next to notebooks | Good for code and small config |
| Cloud object storage | S3, ADLS, or GCS, accessed through an external location | Recommended for large external data |
| DBFS (Databricks File System) root and mounts | An older storage abstraction layer | Legacy: avoid for new work |
| Driver local disk | Temporary disk on the driver machine | Erased when the cluster stops |

## 3.8 Git folders (formerly Repos)

A Git folder links a folder in your workspace to a Git repository (GitHub, GitLab, Azure DevOps, Bitbucket). You can **clone, create branches, commit, push, pull, and merge** from the UI. Use them for version control and CI/CD. Good practice: work on a feature branch, open a pull request, and let production jobs run code from the main branch.

## 3.9 Databricks Assistant

An AI helper built into notebooks and the SQL editor. It can **generate** code from plain English, **explain** code, **fix errors**, and add comments. Treat its output like code from a junior colleague: read it and test it before trusting it.

## 3.10 Collaboration features

- **Real-time co-editing** and cell comments.
- **Version history** to restore earlier notebook versions.
- **Export formats:** source file (.py, .sql), IPython notebook (.ipynb), and Databricks archive (.dbc).

## 3.11 Level up: examples, comparisons, and traps

**Worked example: a reusable, parameterized ingestion notebook.**

```
# Cell 1: parameters (a job can override these)
dbutils.widgets.text('source_path', '/Volumes/workspace/default/demo/landing')
dbutils.widgets.dropdown('env', 'dev', ['dev', 'prod'])

source_path = dbutils.widgets.get('source_path')
env = dbutils.widgets.get('env')
target = f'{env}_catalog.bronze.orders' if env == 'prod' else 'workspace.default.bronze_orders'

# Cell 2: a secret, never hard-coded
api_key = dbutils.secrets.get(scope='coffee', key='pos_api_key')

# Cell 3: the work
df = spark.read.format('json').load(source_path)
df.write.mode('append').saveAsTable(target)

# Cell 4: report a value to later job tasks
dbutils.jobs.taskValues.set(key='rows_loaded', value=df.count())
```

The same notebook now runs in dev and prod, and nothing secret lives in the code.

**Comparison: three ways to reuse code.**

| Approach | How | Pros | Cons | Best for |
| --- | --- | --- | --- | --- |
| `%run ./helpers` | Inline another notebook | Easiest, shares variables | No versioning, no unit tests, hidden dependencies | Learning, quick prototypes |
| Python modules in workspace files or Git folders | `from helpers.cleaning import clean_sales` | Real imports, testable with pytest | Need a project layout | Most team projects |
| Python wheel (packaged library) | Build a `.whl`, install on compute | Versioned, reusable across jobs | Build and release step | Shared libraries, production |

**Common traps:**

- `%pip install` restarts the Python process for that notebook, so variables defined earlier are lost. Put `%pip` cells at the very top.
- Secret redaction stops *accidental printing*. It is not a full security boundary: anyone who can run code with the secret can still misuse it. Control who can read a scope.
- `%sh` runs on the **driver only**, not on workers.
- `dbutils.notebook.run` returns a **string**. Return JSON with `dbutils.notebook.exit(json.dumps(result))` if you need structure.

**Drill questions:**

1. *You added `%pip install` in cell 10 and earlier variables disappeared. Why?* `%pip` restarted the Python interpreter.
2. *How should a child notebook return a dictionary?* Serialize it with `json.dumps` in `dbutils.notebook.exit()` and parse it in the caller.
3. *Which reuse method lets you write pytest unit tests most easily?* Python modules (or a wheel), not `%run`.
4. *Where does a `%sh` command run?* On the driver.

## Takeaway notes: Chapter 3

- Magic commands switch a cell's language. `%run` shares variables, `dbutils.notebook.run` does not.
- A temp view lets Python and SQL cells share data.
- Use `dbutils.secrets` for credentials. Output is redacted.
- Widgets parameterize notebooks. Four types: text, dropdown, combobox, multiselect.
- Prefer Volumes over legacy DBFS mounts.
- Git folders give you branches, commits, and CI/CD.

## Self-test: Chapter 3

1. *You want to reuse functions from another notebook in your current session. Which command?* `%run`.
2. *You need to run a child notebook with parameters and get a value back?* `dbutils.notebook.run`.
3. *Where should you store a database password?* A secret scope, read with `dbutils.secrets.get`.
4. *How do SQL and Python cells share a DataFrame?* Register a temp view.

---

← Previous: [Chapter 2: Compute (the machines that run your work)](ch02-compute.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 4: Apache Spark fundamentals](ch04-spark-fundamentals.md) →
