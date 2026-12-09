// Lesson for level-0-foundations/02-setup.md.
LESSONS.push({
  id: '0-setup',
  title: 'Set up your workspace',
  intro: 'Databricks runs in your browser, so there is almost nothing to install. Learn the toolkit, the screens and your first cell here, then do it for real in the last mission.',
  missions: [
    {type: 'reveal', title: 'Your toolkit',
     hint: 'Six tools. Open each to see what it is for and when you need it.',
     cards: [
      {label: 'Step 1 · now', title: 'Databricks Free Edition', rows: {'What': 'A real Databricks workspace, free, ready in minutes.', 'Limits': 'Serverless compute only, usage quotas, for non-commercial learning.', 'So': 'Classic cluster configuration can only be studied by reading. If your company gives you a paid workspace or trial, use that too.'}},
      {label: 'Step 2 · now', title: 'A modern browser', rows: {'What': 'Chrome, Edge or Firefox. The whole platform is a website.'}},
      {label: 'Step 3 · recommended', title: 'Python 3.10+ and VS Code', rows: {'What': 'Python on your own computer, and a code editor.', 'Why': 'To practise plain Python (lists, functions, loops) outside Databricks, quickly and for free.'}},
      {label: 'Step 4 · soon', title: 'Git and a GitHub account', rows: {'What': 'Version control for your code.', 'Why': 'Databricks Git folders connect a workspace to Git. Branch, commit, push and pull requests are on the 2026 Associate exam (CI/CD, 10%).'}},
      {label: 'Step 5 · later', title: 'Databricks CLI', rows: {'What': 'A command-line tool for managing your workspace.', 'Why': 'Used to validate and deploy Declarative Automation Bundles in CI/CD. You will meet it in Chapter 10.'}},
      {label: 'Step 6 · now', title: 'Notes and flashcards', rows: {'What': 'Notion, Obsidian, Anki or plain paper.', 'Why': 'Your own cheat sheet, mistake log and daily 15-minute flashcard recap.'}}],
     explain: `<p>Today you need only a browser, the Free Edition workspace and a notes tool. Install Python and VS Code this week for Python practice. Git and the CLI come back when you reach CI/CD in Chapter 10.</p>`},

    {type: 'mcq', title: 'Free Edition facts', hint: 'Know what your practice workspace can and cannot do.',
     items: [
      {q: 'What kind of compute does Free Edition give you?', o: ['Classic clusters you size yourself', 'Serverless only', 'GPU clusters', 'None: it is read-only'], a: 1, why: 'Free Edition is serverless-only, with usage quotas.'},
      {q: 'Because of that, which topic must you study by reading rather than doing?', o: ['Writing SQL', 'Configuring classic clusters (node types, workers, autoscaling settings)', 'Creating tables', 'Using notebooks'], a: 1, why: 'Everything else in Levels 1 and 2 can be practised hands-on.'},
      {q: 'Free Edition is meant for…', o: ['Production workloads for your company', 'Non-commercial learning and experiments', 'Hosting customer data', 'Only taking the exam'], a: 1, why: 'Use a company workspace or trial for real work.'},
      {q: 'The 2026 Associate guide recommends about six months of hands-on experience. What is the realistic plan?', o: ['Skip hands-on, read faster', 'Do every lab in Free Edition so you build that experience while studying', 'Wait six months before starting', 'Only watch videos'], a: 1, why: 'The official guide itself suggests practising objectives in Free Edition.'}],
     explain: `<p>Free Edition: a real workspace, serverless compute only, usage quotas, for non-commercial learning. You can practise almost every Associate objective in it; only classic cluster setup is reading-only. Doing the labs is how you earn the "hands-on experience" the exam expects.</p>`},

    {type: 'mcq', title: 'Find your way around', hint: 'Which area of the left sidebar do you open?',
     options: ['Workspace', 'Catalog', 'Jobs & Pipelines', 'SQL', 'Compute'],
     items: [
      {q: 'Find the notebook you created yesterday, or make a new folder.', a: 0, why: 'Workspace is the file browser for notebooks, folders and Git folders.'},
      {q: 'Browse catalogs, schemas and tables, see a table\'s columns, permissions and lineage.', a: 1, why: 'Catalog Explorer is the window into Unity Catalog.'},
      {q: 'Make a notebook run every night at 2 AM, or build a declarative pipeline.', a: 2, why: 'Jobs & Pipelines is where Lakeflow Jobs and pipelines live.'},
      {q: 'Write a query in the SQL editor or build a dashboard for analysts.', a: 3, why: 'The SQL section holds the SQL editor, queries, dashboards and alerts.'},
      {q: 'See which SQL warehouses or clusters exist and whether they are running.', a: 4, why: 'Compute lists the machines. In Free Edition you will mostly see serverless and a SQL warehouse.'}],
     explain: `<ul><li><b>Workspace:</b> your files: notebooks, folders, Git folders.</li><li><b>Catalog:</b> your data, governed by Unity Catalog.</li><li><b>Jobs &amp; Pipelines:</b> automation and orchestration.</li><li><b>SQL:</b> SQL editor, queries, dashboards, alerts.</li><li><b>Compute:</b> the machines that run everything.</li></ul><p>Menu names drift between releases. If one is missing, search the docs for its current name.</p>`},

    {type: 'mcq', title: 'Your first cell', hint: 'Predict before you run it for real.',
     items: [
      {q: 'What appears when you run this cell?<pre><code>print("Hello Databricks!")\ndisplay(spark.range(5))</code></pre>', o: ['Only the text', 'The text, then a small table with numbers 0 to 4', 'A table with numbers 1 to 5', 'An error: spark is not defined'], a: 1, why: 'range(5) counts from 0 and stops before 5, like Python indexes. display draws a table.'},
      {q: 'Where did <code>spark</code> come from? You never created it.', o: ['It is a typo', 'Databricks creates the SparkSession for you in every notebook, named spark', 'You must import it first', 'It is a SQL keyword'], a: 1, why: 'spark is your entry point to Spark: spark.table, spark.read, spark.sql, spark.range.'},
      {q: 'What is the column called in <code>spark.range(5)</code>?', o: ['value', 'id', 'number', 'range'], a: 1, why: 'spark.range always makes one column named id.'},
      {q: 'Your notebook is in Python. How do you run one SQL query in it?', o: ['Open a new notebook', 'Start the cell with %sql', 'Wrap it in print()', 'You cannot'], a: 1, why: 'Magic commands (%sql, %python, %md) switch a single cell\'s language.'}],
     explain: `<p>Every Databricks notebook gives you a ready <b>SparkSession</b> called <code>spark</code>. <code>spark.range(n)</code> makes a one-column DataFrame named <code>id</code> from 0 to n − 1, and <code>display()</code> draws it as a table. Seeing that table means you just ran your first Spark job. Mix languages with <code>%sql</code>, <code>%python</code> and <code>%md</code>.</p>`},

    {type: 'check', title: 'Do it for real',
     hint: 'Hands-on in your own workspace. Mark each step done when it works. This mission is the real proof for this lesson.',
     tasks: [
      {title: 'Sign up for Databricks Free Edition and sign in', how: 'Search "Databricks Free Edition" or go to databricks.com/learn/free-edition.'},
      {title: 'Tour the sidebar', how: 'Click Workspace, Catalog, Jobs &amp; Pipelines, SQL and Compute once each. Say out loud what each is for.'},
      {title: 'Create a notebook named 00-hello', how: 'New → Notebook. Rename it at the top.'},
      {title: 'Run your first Spark job', how: '<pre><code>print("Hello Databricks!")\ndisplay(spark.range(5))</code></pre>You should see a table with id 0 to 4.'},
      {title: 'Find your default catalog and schema', how: 'New cell:<pre><code>%sql\nSELECT current_catalog(), current_schema()</code></pre>Note both names. Later labs use them as catalog.schema.table.'},
      {title: 'Query the sample data in SQL', how: '<pre><code>%sql\nSELECT * FROM samples.nyctaxi.trips LIMIT 10</code></pre>If samples is missing, open Catalog and look for a sample catalog.'},
      {title: 'Same query in Python', how: '<pre><code>display(spark.table("samples.nyctaxi.trips").limit(10))</code></pre>Same result, second language.'},
      {title: 'Install Python 3.10+ and VS Code on your computer', how: 'Check in a terminal: <code>python3 --version</code>'},
      {title: 'Install Git and create a GitHub account', how: 'Check: <code>git --version</code>'},
      {title: 'Start your flashcard deck', how: 'Ten cards from Start here: the keyword radar is a good first set.'}],
     explain: `<p>You now have a workspace, a notebook, your first Spark job, your catalog and schema names, and the same query in SQL and Python. Keep 00-hello: you will reuse it in Level 1.</p>`}
  ],

  summary: `
    <h3>Toolkit</h3>
    <p>Free Edition (serverless only, quotas, non-commercial), a modern browser, Python 3.10+ with VS Code for plain Python, Git and GitHub (Git folders, CI/CD), the Databricks CLI later (bundles), and a notes and flashcards tool.</p>
    <h3>The sidebar</h3>
    <p>Workspace (files), Catalog (data in Unity Catalog), Jobs &amp; Pipelines (automation), SQL (editor, dashboards), Compute (machines).</p>
    <h3>First cell</h3>
    <p><code>spark</code> is the SparkSession Databricks creates for you. <code>spark.range(5)</code> makes a column <code>id</code> from 0 to 4; <code>display()</code> draws it. Magic commands switch a cell's language. <code>current_catalog()</code> and <code>current_schema()</code> tell you where new tables go.</p>
    <h3>Next</h3>
    <p>The big picture: how storage, Delta Lake, compute and Unity Catalog fit together.</p>`
});
