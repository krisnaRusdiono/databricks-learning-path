// Lesson for level-1-explorer/ch01-platform-architecture.md.
// Exam: Section 1, Databricks Intelligence Platform (6%).
LESSONS.push({
  id: 'ch01',
  title: 'Ch 1: Platform and architecture',
  intro: 'Where things live in Databricks: lake vs warehouse vs lakehouse, the control plane and the compute plane, accounts, workspaces and metastores, and every object you will meet in a workspace.',
  missions: [
    {type: 'mcq', title: 'Lake, warehouse or lakehouse?', hint: 'Pick the architecture each statement describes.',
     options: ['Data lake', 'Data warehouse', 'Lakehouse'],
     items: [
      {q: 'Cheap files of any type in object storage, but no ACID: a half-written file can corrupt your numbers.', a: 0, why: 'Flexible and cheap, but unreliable and weak at SQL and governance.'},
      {q: 'Fast, reliable SQL and strong governance, but proprietary storage, high cost, and mostly structured tables only.', a: 1, why: 'Great for BI, weak for ML, images and raw files.'},
      {q: 'Open files in cheap object storage, with ACID through Delta Lake and governance through Unity Catalog.', a: 2, why: 'The best of both: one copy for SQL, streaming and AI.'},
      {q: 'A coffee chain wants sales tables, review text and receipt photos in one place, with trustworthy SQL on sales.', a: 2, why: 'A warehouse cannot hold the photos well; a lake cannot give trustworthy numbers.'},
      {q: 'Strong at SQL and BI, but ML on it is weak.', a: 1, why: 'Warehouses are built for structured SQL analytics.'}],
     explain: `<table><tr><th></th><th>Lake</th><th>Warehouse</th><th>Lakehouse</th></tr>
      <tr><td>Storage</td><td>Files in object storage</td><td>Proprietary</td><td>Open files in object storage</td></tr>
      <tr><td>Data types</td><td>Anything</td><td>Mostly tables</td><td>Anything</td></tr>
      <tr><td>ACID</td><td>No</td><td>Yes</td><td>Yes (Delta Lake)</td></tr>
      <tr><td>Cost</td><td>Low</td><td>High</td><td>Low</td></tr>
      <tr><td>SQL and BI</td><td>Weak</td><td>Strong</td><td>Strong</td></tr>
      <tr><td>ML and AI</td><td>Messy</td><td>Weak</td><td>Strong</td></tr>
      <tr><td>Governance</td><td>Weak</td><td>Strong</td><td>Strong (Unity Catalog)</td></tr></table>`},

    {type: 'mcq', title: 'Control plane or compute plane?', hint: 'The exam asks this directly. Where does each thing live?',
     options: ['Control plane (Databricks account)', 'Classic compute plane (your cloud account)', 'Serverless compute plane (Databricks account)', 'Your cloud storage'],
     items: [
      {q: 'The web UI, notebook code, the job scheduler and the cluster manager.', a: 0, why: 'The control plane is the head office: Databricks runs it.'},
      {q: 'Unity Catalog metadata: table names, schemas, permissions.', a: 0, why: 'Metadata lives in the control plane; the data itself does not.'},
      {q: 'The virtual machines of an all-purpose cluster you created.', a: 1, why: 'Classic compute runs inside your own cloud account and network.'},
      {q: 'A serverless SQL warehouse.', a: 2, why: 'Serverless compute runs in Databricks\' cloud account, fully managed.'},
      {q: 'The Parquet files of your external tables.', a: 3, why: 'Your data stays in your own S3, ADLS or GCS. Only metadata and code sit in the control plane.'}],
     explain: `<pre><code>  CONTROL PLANE (Databricks)        COMPUTE (DATA) PLANE
  web UI, notebooks, scheduler,     Classic: VMs in YOUR cloud account
  cluster manager, UC metadata  --> Serverless: VMs in Databricks' account
                                            |
                                    YOUR DATA in your cloud storage</code></pre>
      <p>Analogy: the control plane is the head office (menus, schedules, manager); the compute plane is the kitchen; your data is the pantry you own.</p>`},

    {type: 'order', title: 'Account to table',
     hint: 'Put the levels in order, from the top of the hierarchy to the bottom.',
     steps: ['Account (billing, users, groups, all workspaces)', 'Unity Catalog metastore (one per region)', 'Catalog', 'Schema', 'Table, view, volume, function or model'],
     doneMsg: 'Right. Workspaces attach to the metastore; data objects live under it.',
     explain: `<ul><li><b>Account:</b> the top level, managed in the account console. Holds billing, users, groups, service principals and every workspace.</li>
      <li><b>Workspace:</b> where people work. Often one per team or per stage (dev, test, prod). Several workspaces in a region attach to the <b>same</b> metastore.</li>
      <li><b>Metastore:</b> the central registry of data and permissions, one per cloud region. Under it: catalog → schema → objects.</li></ul>
      <p>Classic trap: a <b>workspace</b> is where people work; a <b>metastore</b> is the registry of data shared by workspaces.</p>`},

    {type: 'mcq', title: 'Which workspace object?', hint: 'Pick the object you would create.',
     options: ['Notebook', 'Git folder', 'Workspace file', 'Query', 'Dashboard', 'Alert', 'Job', 'Pipeline', 'Experiment'],
     items: [
      {q: 'Get an email when daily revenue drops below a threshold.', a: 5, why: 'An alert notifies when a query result meets a condition.'},
      {q: 'Keep your project in GitHub and work on a branch from Databricks.', a: 1, why: 'Git folders (formerly Repos) link a folder to a Git repository.'},
      {q: 'A shared Python module (cleaning.py) that several notebooks import.', a: 2, why: 'Workspace files hold non-notebook files: .py, .sql, .json.'},
      {q: 'Run the ETL every night at 2 AM.', a: 6, why: 'A job is a scheduled or triggered workflow of tasks.'},
      {q: 'Declare a Bronze to Gold flow and let Databricks work out the order.', a: 7, why: 'A pipeline holds a declarative pipeline definition.'},
      {q: 'Compare the metrics of 20 ML training runs.', a: 8, why: 'MLflow experiments track runs; registered models live in Unity Catalog.'},
      {q: 'A visual revenue-by-day report for managers.', a: 4, why: 'Dashboards are built from queries.'}],
     explain: `<p>The workspace objects: notebook, folder, Git folder, workspace file, query, dashboard, alert, job, pipeline, compute, and MLflow experiments and models. Know which one solves which need.</p>`},

    {type: 'mcq', title: 'Ways to work', hint: 'The same platform has many doors. Which one fits?',
     items: [
      {q: 'Deploy the same jobs and pipelines to dev, test and prod as code.', o: ['Web UI', 'Declarative Automation Bundles', 'ODBC driver', 'Alerts'], a: 1, why: 'Formerly Databricks Asset Bundles. Deployed with the Databricks CLI.'},
      {q: 'Manage whole workspaces and cloud resources as infrastructure code.', o: ['Terraform provider', 'A notebook', 'A dashboard', 'Git folders'], a: 0, why: 'Terraform is the infrastructure-as-code door.'},
      {q: 'Connect Power BI or Tableau to Databricks tables.', o: ['JDBC/ODBC connectors', 'Init scripts', 'Widgets', 'Terraform'], a: 0, why: 'BI tools talk to SQL warehouses through JDBC/ODBC.'},
      {q: 'Automate everything from your own Python program.', o: ['REST API and SDKs', 'The SQL editor', 'Alerts', 'Volumes'], a: 0, why: 'The REST API, wrapped by SDKs for Python, Java and Go.'}],
     explain: `<p>Web UI (learning and exploring), Databricks CLI (terminal), REST API and SDKs (automation from code), Terraform (infrastructure as code), Declarative Automation Bundles (deploy jobs and pipelines across environments), JDBC/ODBC and IDE extensions (BI tools and VS Code).</p>`},

    {type: 'mcq', title: 'Requirement to component', hint: 'How exams and design meetings work. Map each need to the platform piece.',
     items: [
      {q: '300 stores send sales files every hour. Where do they land, and what loads them?', o: ['A dashboard and an alert', 'A volume as landing zone, then Auto Loader into Bronze', 'A temp view', 'Terraform'], a: 1, why: 'Volumes hold files; Auto Loader loads new files incrementally (Ch 5, 8).'},
      {q: 'The CRM lives in PostgreSQL. You want to query it without copying the data.', o: ['Lakehouse Federation', 'VACUUM', 'A volume', 'An alert'], a: 0, why: 'Federation queries in place through foreign tables. Lakeflow Connect would copy it instead (Ch 8, 11).'},
      {q: 'Only HR may see the salary column.', o: ['A bigger cluster', 'A Unity Catalog column mask or dynamic view', 'A separate workspace for HR', 'A temp view'], a: 1, why: 'Governance belongs to Unity Catalog (Ch 11).'},
      {q: 'Marketing wants a churn model with tracked experiments.', o: ['MLflow plus the Unity Catalog model registry', 'COPY INTO', 'A materialized view', 'OPTIMIZE'], a: 0, why: 'Ch 13.'},
      {q: 'Finance wants a daily dashboard.', o: ['Gold table, SQL warehouse and an AI/BI dashboard', 'A Bronze table and a notebook', 'An init script', 'A Git folder'], a: 0, why: 'Ch 12.'}],
     explain: `<table><tr><th>Need</th><th>Piece</th></tr>
      <tr><td>Hourly sales files</td><td>Volume + Auto Loader into Bronze</td></tr><tr><td>CRM in PostgreSQL</td><td>Lakeflow Connect (copy) or Lakehouse Federation (query in place)</td></tr>
      <tr><td>Receipt photos</td><td>Volume</td></tr><tr><td>Reliable, correctable tables</td><td>Delta Lake</td></tr>
      <tr><td>Daily dashboard</td><td>Gold table + SQL warehouse + AI/BI dashboard</td></tr><tr><td>Churn model</td><td>MLflow + Unity Catalog models</td></tr>
      <tr><td>Only HR sees salaries</td><td>Column mask or dynamic view</td></tr><tr><td>Runs hourly without humans</td><td>Lakeflow Jobs or a declarative pipeline</td></tr></table>`},

    {type: 'tf', title: 'Traps', hint: 'The architecture mistakes people make.',
     items: [
      {q: 'With classic compute and external storage, your table data is stored inside Databricks.', a: false, why: 'It stays in your cloud account. Only metadata and code live in the control plane.'},
      {q: 'Two workspaces in the same region can see the same tables and permissions because they share one metastore.', a: true, why: 'One Unity Catalog metastore per region, shared by workspaces.'},
      {q: 'A lakehouse gives up warehouse features such as ACID and SQL.', a: false, why: 'It keeps them, on open files.'},
      {q: 'Serverless SQL warehouses run in your own cloud account.', a: false, why: 'Serverless runs in the serverless compute plane, in Databricks\' account.'},
      {q: 'Databricks\' identity is open storage plus one engine for SQL, streaming and AI, plus one governance layer.', a: true, why: 'Compared with Snowflake, BigQuery or Fabric, that is what sets it apart.'}],
     explain: `<p>Your data stays in your storage; metadata and code sit in the control plane. Classic compute runs in your account, serverless in Databricks\'. Workspaces share a regional metastore. A lakehouse keeps ACID, SQL, BI and governance on open files.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'In your Free Edition workspace.',
     tasks: [
      {title: 'Find the metastore pieces', how: 'Open Catalog. Note the catalogs you see (for example workspace, samples, system). Click into one and find its schemas and tables.'},
      {title: 'List catalogs in SQL', how: '<pre><code>SHOW CATALOGS;</code></pre>'},
      {title: 'Find every workspace object type', how: 'Use New in the sidebar. Spot notebook, query, dashboard, alert, job, pipeline and Git folder in the menus. You do not need to create them yet.'},
      {title: 'Write the requirement map yourself', how: 'In your notes, copy the coffee chain table from memory: 8 needs, 8 platform pieces.'}],
     explain: `<p>You have seen the hierarchy live: catalogs and schemas under the metastore, and the objects a workspace can hold.</p>`}
  ],
  summary: `
    <h3>Lake vs warehouse vs lakehouse</h3>
    <p>A <b>data lake</b> is a big store of raw files of any kind in cheap object storage. It is flexible, but has no ACID transactions, so a half-written file can corrupt your numbers, and its SQL and governance are weak.</p>
    <p>A <b>data warehouse</b> is a database built for analytics: fast, reliable SQL and strong governance. It is proprietary and expensive, and made mostly for structured tables, so raw files, images and ML fit poorly.</p>
    <p>A <b>lakehouse</b> combines the two: open files in cheap object storage, plus ACID through Delta Lake and governance through Unity Catalog. One copy of the data serves SQL, BI, streaming and AI. Databricks is a lakehouse platform.</p>
    <h3>Two planes</h3>
    <p>Control plane (Databricks): web UI, notebook code, scheduler, cluster manager, Unity Catalog metadata. Compute plane: classic VMs in your cloud account, or serverless VMs in Databricks' account. Your data stays in your cloud storage.</p>
    <h3>Account, workspace, metastore</h3>
    <p>Account (billing, users, groups, workspaces) → workspaces (often one per team or stage) → one Unity Catalog metastore per region, shared by workspaces → catalog → schema → objects.</p>
    <h3>Workspace objects and doors</h3>
    <p>Notebook, folder, Git folder, workspace file, query, dashboard, alert, job, pipeline, compute, experiment and model. Work through the web UI, CLI, REST API and SDKs, Terraform, Declarative Automation Bundles (formerly Databricks Asset Bundles), JDBC/ODBC and IDE extensions.</p>
    <h3>Habit</h3>
    <p>Map requirements to components. It is how exams and design meetings work.</p>`
});
