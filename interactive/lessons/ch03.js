// Lesson for level-1-explorer/ch03-notebooks-and-workspace-tools.md.
// Exam: Section 5 (Git folders), plus notebook skills used everywhere.
LESSONS.push({
  id: 'ch03',
  title: 'Ch 3: Notebooks and workspace tools',
  intro: 'Your daily tools: magic commands, display, dbutils, widgets, calling other notebooks, where files live, Git folders and the traps that waste afternoons.',
  missions: [
    {type: 'mcq', title: 'Magic commands', hint: 'Which magic command do you start the cell with?',
     options: ['%python', '%sql', '%md', '%sh', '%run', '%pip', '%fs'],
     items: [
      {q: 'Write a heading and notes for your team.', a: 2, why: '%md renders Markdown.'},
      {q: 'Install a Python library for this notebook only.', a: 5, why: '%pip is notebook-scoped. Put it at the very top.'},
      {q: 'Load the helper functions from ./helpers into this session.', a: 4, why: '%run runs another notebook inline and shares its variables and functions.'},
      {q: 'List the files in a volume quickly.', a: 6, why: '%fs is a shortcut for file system commands, like dbutils.fs.'},
      {q: 'Run a shell command such as ls on the driver machine.', a: 3, why: '%sh runs on the driver only, not on workers.'},
      {q: 'Your notebook defaults to Python; run one SELECT.', a: 1, why: 'Each cell can override the notebook\'s default language.'}],
     explain: `<p>%python, %sql, %scala, %r switch language. %md writes text. %sh runs shell on the <b>driver only</b>. %run inlines another notebook. %pip installs a library for this notebook session. %fs is a file shortcut.</p>`},

    {type: 'mcq', title: 'Python and SQL, one notebook', hint: 'Predict what happens.',
     items: [
      {q: 'Cell 1 is Python, cell 2 is SQL. What is the bridge that lets SQL read <code>df</code>?<pre><code>df = spark.range(5)\ndf.createOrReplaceTempView("numbers")</code></pre><pre><code>%sql\nSELECT id * 10 AS times_ten FROM numbers</code></pre>', o: ['The variable df', 'The temp view named numbers', 'A volume', 'Nothing: SQL cannot see Python data'], a: 1, why: 'Python created the temp view; SQL reads it by name. The result is 0, 10, 20, 30, 40.'},
      {q: 'Which shows a rich, sortable table with chart options?', o: ['df.show()', 'display(df)', 'print(df)', 'df.explain()'], a: 1, why: 'display is Databricks-only. df.show() prints plain text and works in any Spark environment.'},
      {q: 'What does <code>print(df)</code> show for a DataFrame?', o: ['All rows', 'Only its schema description, like DataFrame[id: bigint]', 'The first 20 rows', 'A chart'], a: 1, why: 'A DataFrame is a plan, not data. Use display or show to see rows.'}],
     explain: `<p>Temp views are the bridge between languages. <code>display(df)</code> for rich tables and charts, <code>df.show()</code> for plain text, <code>displayHTML()</code> for custom HTML.</p>`},

    {type: 'mcq', title: 'dbutils and widgets', hint: 'The Swiss army knife.',
     items: [
      {q: 'Read a database password safely.', o: ['dbutils.fs.head', 'dbutils.secrets.get("my-scope", "db-password")', 'dbutils.widgets.get', 'Paste it into the notebook'], a: 1, why: 'Secrets live in secret scopes. Displaying one shows [REDACTED].'},
      {q: 'Let a job pass a country code into this notebook.', o: ['dbutils.widgets.text("country", "ID")', 'dbutils.fs.mkdirs', 'dbutils.secrets.get', '%sh'], a: 0, why: 'Widgets parameterise notebooks; jobs can override their values.'},
      {q: 'Pass a small value (rows loaded) from one job task to the next.', o: ['dbutils.jobs.taskValues.set("rows", 100)', 'A global variable', 'dbutils.widgets.text', 'print()'], a: 0, why: 'Task values carry small values between tasks of a job.'},
      {q: 'Which widget lets the user pick several values?', o: ['text', 'dropdown', 'combobox', 'multiselect'], a: 3, why: 'text: free text; dropdown: one from a list; combobox: type or pick; multiselect: several.'},
      {q: 'What does this print?<pre><code>dbutils.widgets.dropdown("env", "dev", ["dev", "test", "prod"])\nenv = dbutils.widgets.get("env")\nprint(env)</code></pre>', o: ['["dev", "test", "prod"]', 'dev (the default, until someone picks another value)', 'env', 'Nothing'], a: 1, why: 'get returns the current value, which starts as the default.'},
      {q: 'Secret redaction means nobody can misuse a secret.', o: ['True', 'False: it stops accidental printing; anyone who can run code with it can still misuse it'], a: 1, why: 'Control who can read the secret scope.'}],
     explain: `<table><tr><th>Group</th><th>Purpose</th></tr><tr><td>dbutils.fs</td><td>Files: ls, cp, mv, rm, mkdirs, head</td></tr><tr><td>dbutils.widgets</td><td>Notebook parameters: text, dropdown, combobox, multiselect</td></tr><tr><td>dbutils.secrets</td><td>Credentials, shown as [REDACTED]</td></tr><tr><td>dbutils.notebook</td><td>Run child notebooks, return values</td></tr><tr><td>dbutils.jobs.taskValues</td><td>Small values between job tasks</td></tr></table>`},

    {type: 'mcq', title: '%run or dbutils.notebook.run?', hint: 'Two ways to call another notebook.',
     options: ['%run', 'dbutils.notebook.run()'],
     items: [
      {q: 'Load shared helper functions so you can call them in this session.', a: 0, why: '%run shares variables and functions.'},
      {q: 'Run a child notebook with parameters and get a value back.', a: 1, why: 'Parameters as a dictionary; returns a string.'},
      {q: 'Runs as a separate, ephemeral run that does NOT share variables.', a: 1, why: '%run runs inline in the same session.'},
      {q: 'Returns a value, but only as a string. Return a dictionary with json.dumps in dbutils.notebook.exit().', a: 1, why: 'Parse it in the caller with json.loads.'}],
     explain: `<table><tr><th></th><th>%run</th><th>dbutils.notebook.run()</th></tr><tr><td>Runs</td><td>Inline, same session</td><td>Separate run</td></tr><tr><td>Shares variables</td><td>Yes</td><td>No</td></tr><tr><td>Parameters</td><td>No</td><td>Yes, a dictionary</td></tr><tr><td>Returns</td><td>Nothing</td><td>A string</td></tr></table>
      <p>For real projects prefer Python modules in workspace files or Git folders (importable and testable with pytest) or a wheel for shared libraries.</p>`},

    {type: 'mcq', title: 'Where files live', hint: 'Pick the right place.',
     items: [
      {q: 'Raw CSV files that land before ingestion, governed by Unity Catalog.', o: ['A Unity Catalog volume', 'DBFS root', 'Driver local disk', 'A notebook cell'], a: 0, why: 'Path /Volumes/catalog/schema/volume/. Recommended.'},
      {q: 'A small config.json next to your notebooks.', o: ['Workspace files', 'Driver local disk', 'DBFS mounts', 'A widget'], a: 0, why: 'Workspace files suit code and small config.'},
      {q: 'Old tutorials use /mnt/... mounts and the DBFS root. Today they are…', o: ['Recommended', 'Legacy: avoid for new work', 'Required for volumes', 'Faster than volumes'], a: 1, why: 'Use volumes and external locations instead.'},
      {q: 'You save a file to the driver\'s local disk. What happens when the cluster stops?', o: ['It is kept forever', 'It is erased', 'It moves to a volume', 'It becomes a table'], a: 1, why: 'Local disk is temporary.'}],
     explain: `<p>Volumes (governed, any file type, recommended), workspace files (code and small config), cloud object storage through external locations (large external data), DBFS root and mounts (legacy), driver local disk (temporary).</p>`},

    {type: 'order', title: 'A good Git workflow', hint: 'Git folders put Git in your workspace (CI/CD is 10% of the exam). Order a feature change.',
     steps: ['Clone the repository into a Git folder', 'Create a feature branch', 'Edit and test your notebooks', 'Commit and push the branch', 'Open a pull request for review', 'Merge to main; production jobs run code from main'],
     doneMsg: 'That is the professional flow.',
     explain: `<p>A Git folder (formerly Repos) links a workspace folder to GitHub, GitLab, Azure DevOps or Bitbucket. From the UI you can clone, branch, commit, push, pull and merge. Work on a feature branch, review through a pull request, and let production run from main.</p>`},

    {type: 'tf', title: 'Traps and extras', hint: 'These cost people hours.',
     items: [
      {q: '<code>%pip install</code> in cell 10 can wipe out variables you defined in cells 1 to 9.', a: true, why: '%pip restarts the Python process. Put %pip cells at the top.'},
      {q: '<code>%sh</code> commands run on every worker.', a: false, why: 'Driver only.'},
      {q: 'Databricks Assistant output can be trusted without reading it.', a: false, why: 'Treat it like code from a junior colleague: read and test it.'},
      {q: 'Notebooks support real-time co-editing, comments and version history.', a: true, why: 'Export formats: source (.py, .sql), .ipynb and .dbc archives.'},
      {q: 'pytest unit tests are easiest with code shared through %run.', a: false, why: 'Use Python modules or a wheel; %run has no versioning and hidden dependencies.'}],
     explain: `<p>Databricks Assistant generates, explains and fixes code, but verify it. Collaboration: co-editing, comments, version history, export to .py/.sql, .ipynb or .dbc. Code reuse: %run for prototypes, Python modules for team projects, wheels for production libraries.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Build a small parameterised notebook in Free Edition.',
     tasks: [
      {title: 'Bridge Python and SQL', how: '<pre><code>df = spark.range(5)\ndf.createOrReplaceTempView("numbers")</code></pre><pre><code>%sql\nSELECT id * 10 AS times_ten FROM numbers</code></pre>'},
      {title: 'Add a widget and read it', how: '<pre><code>dbutils.widgets.dropdown("env", "dev", ["dev", "test", "prod"])\nprint(dbutils.widgets.get("env"))</code></pre>Change the dropdown at the top and run again.'},
      {title: 'Create a helpers notebook and %run it', how: 'New notebook named helpers with <code>def greet(name): return f"Hi {name}"</code>. In your main notebook: <code>%run ./helpers</code>, then <code>print(greet("Ana"))</code>.'},
      {title: 'Write and list a file in a volume', how: '<pre><code>%sql\nCREATE VOLUME IF NOT EXISTS workspace.default.landing</code></pre><pre><code>dbutils.fs.put("/Volumes/workspace/default/landing/hello.txt", "hello", True)\ndisplay(dbutils.fs.ls("/Volumes/workspace/default/landing"))</code></pre>Use your own catalog and schema if they differ.'},
      {title: 'Create a Git folder (optional, needs GitHub)', how: 'Workspace → Create → Git folder, paste a repository URL, create a branch, commit a change.'},
      {title: 'Ask Databricks Assistant to explain a cell', how: 'Then check its answer against this lesson.'}],
     explain: `<p>You built a reusable notebook: parameters, shared helpers, files in a governed volume, and a language bridge.</p>`}
  ],
  summary: `
    <h3>Magic commands</h3>
    <p>%python %sql %scala %r (language), %md (text), %sh (shell on the driver only), %run (inline another notebook), %pip (notebook-scoped install, restarts Python), %fs (files).</p>
    <h3>Showing data</h3>
    <p>display(df) rich and Databricks-only; df.show() plain text; displayHTML() custom HTML. Temp views let Python and SQL share data.</p>
    <h3>dbutils</h3>
    <p>fs (ls, cp, mv, rm, mkdirs, head), widgets (text, dropdown, combobox, multiselect), secrets (redacted, but control scope access), notebook (run children), jobs.taskValues (pass values between tasks).</p>
    <h3>Calling notebooks</h3>
    <p>%run: inline, shares variables, no parameters, no return. dbutils.notebook.run: separate run, parameters, returns a string (use json.dumps for structure). For teams: Python modules; for production libraries: wheels.</p>
    <h3>Files and Git</h3>
    <p>Volumes (recommended), workspace files, external locations; DBFS root and mounts are legacy; driver disk is temporary. Git folders (formerly Repos): branch, commit, push, pull request, production runs from main.</p>`
});
