// Lesson for 00-start-here/ (modules 01 to 04). Sources:
// 01-welcome-and-ladder.md, 02-choose-your-certification.md,
// 03-eight-week-study-plan.md, 04-study-habits-and-exam-strategy.md
LESSONS.push({
  id: '00-start-here',
  title: 'Start here: plan your climb',
  intro: 'All four Start-here modules as eight missions. Hover or tap an underlined word for its definition. Each mission explains itself when you finish it, and the full module recap unlocks at the end.',
  missions: [
    {type: 'reveal', title: 'Explore the five levels',
     hint: 'Open each level to see what you can do there and what proves you have finished it.',
     cards: [
      {label: 'Level 0', title: 'Foundations', rows: {'You can': 'Write SQL with JOIN and GROUP BY, read basic Python, explain files vs tables.', 'Proof': 'Solve the prerequisites self-check without help.', 'Study': 'Level 0 modules (prerequisites, setup, big picture)', 'Exam': 'None'}},
      {label: 'Level 1', title: 'Explorer', rows: {'You can': 'Use notebooks, compute, tables, views and volumes with confidence.', 'Proof': 'Load a CSV into a governed table and query it from SQL and Python.', 'Study': 'Chapters 1 to 5', 'Exam': 'None'}},
      {label: 'Level 2', title: 'Associate engineer', rows: {'You can': 'Build an incremental Bronze to Gold pipeline, schedule it and secure it.', 'Proof': 'Capstone 1 (Coffee Shop Pipeline) and 51 of 60 on the Chapter 14 question bank.', 'Study': 'Chapters 6 to 13, then the Chapter 14 question bank', 'Exam': 'Data Engineer Associate'}},
      {label: 'Level 3', title: 'Practitioner', rows: {'You can': 'Tune slow jobs, handle concurrency and late data, model a warehouse layer.', 'Proof': 'Capstone 2 (Coffee Chain at Scale).', 'Study': 'Chapters 16 to 19', 'Exam': 'Preparation for Professional'}},
      {label: 'Level 4', title: 'Advanced engineer', rows: {'You can': 'Ship tested code through CI/CD, govern many teams, control cost, design architectures.', 'Proof': 'Capstone 3 (Production Platform) and 24 of 30 on the Chapter 24 practice exam.', 'Study': 'Chapters 20 to 23, then 24 to 26', 'Exam': 'Data Engineer Professional'}}],
     explain: `<p>The course is a ladder, and the certification is a milestone on it, not the finish line. Every level ends with something you <b>do</b> (a lab, a capstone, an exam score), never with "I read it".</p>
      <p>Levels 0 to 2 teach you to <b>use</b> the platform and lead to the Data Engineer Associate. Levels 3 and 4 teach you to <b>run it well in production</b> and lead to the Data Engineer Professional.</p>`},

    {type: 'mcq', title: 'Check the route',
     items: [
      {q: 'After which level do you sit the Data Engineer Associate exam?', o: ['Level 1', 'Level 2', 'Level 3', 'Level 4'], a: 1, why: 'Level 2 ends with Capstone 1 and 51/60 on the question bank. That is the green light for the Associate exam.'},
      {q: 'What proves you have finished Level 1?', o: ['Passing an exam', 'Load a CSV into a governed table, query it in SQL and Python', 'Building a streaming pipeline', 'Reading chapters 1 to 5'], a: 1, why: 'Every level ends with something you do. Reading is not proof.'},
      {q: 'The first 8 weeks cover Levels 0 to 2. How are Levels 3 and 4 paced?', o: ['Another fixed 2 weeks', 'Self-paced, about 6 to 10 more weeks', 'They are optional reading only', 'One weekend each'], a: 1, why: 'The 8-week plan maps to Levels 1 and 2. Levels 3 and 4 are self-paced; the welcome module sketches them as weeks 9 to 16.'},
      {q: 'The guide says a menu name in Databricks does not match what you see. What is the right move?', o: ['The guide is wrong, ignore it', 'Concepts are stable but names and defaults drift: confirm in the official docs', 'Your workspace is broken', 'Use an older Databricks version'], a: 1, why: 'Databricks changes quickly. Trust the concepts; check exact names, defaults and limits in the official documentation when they matter.'}],
     explain: `<p><b>Time plan:</b> about 8 weeks at 6 to 8 hours a week for Levels 0 to 2. Consistency beats speed. Levels 3 and 4 add 6 to 10 self-paced weeks:</p>
      <ul><li>Week 9: Spark UI and tuning (Ch 16): make a skewed join slow, find it, fix it with salting or broadcast.</li>
      <li>Week 10: Delta internals (Ch 17): read _delta_log JSON, trigger a write conflict on purpose.</li>
      <li>Week 11: advanced streaming (Ch 18): stream-stream join with watermarks, idempotent foreachBatch MERGE.</li>
      <li>Week 12: modeling (Ch 19): a star schema in Gold and a hand-written SCD Type 2 MERGE.</li>
      <li>Weeks 13 and 14: production code (Ch 20): Silver logic in a Python module with pytest, then deploy with Asset Bundles to dev and prod.</li>
      <li>Week 15: governance and cost (Ch 21, 22): group-based access for three teams, a cost-per-job query on system tables.</li>
      <li>Week 16: architecture (Ch 23 to 26): a one-page design, then the Chapter 24 exam.</li></ul>`},

    {type: 'order', title: 'Put the study loop in order',
     hint: 'Every chapter goes through the same six steps. Tap them in order; tap a placed step to take it back.',
     steps: ['Read the chapter once, no notes', 'Run every code block, change one thing, predict', 'Work the Level-up block', 'Rewrite takeaways in your own words', 'Self-test with answers covered, log mistakes', 'Teach it back aloud in 2 minutes'],
     doneMsg: 'Perfect order.',
     explain: `<ol><li><b>Read</b> the core sections once, without notes.</li>
      <li><b>Run</b> every code block yourself. Change one thing and <b>predict</b> the result before running again.</li>
      <li><b>Level up:</b> the harder examples, comparisons and traps.</li>
      <li><b>Rewrite</b> the takeaway notes in your own words. If you cannot, re-read that part.</li>
      <li><b>Self-test</b> with answers covered. Under 80% means re-read. Every miss goes into your mistake log.</li>
      <li><b>Teach it back:</b> explain the chapter aloud in two minutes. Gaps show up immediately.</li></ol>
      <p>Steps 2 and 6 are the ones people skip, and they matter most.</p>`},

    {type: 'mcq', title: 'Who takes which exam?', hint: 'Pick the certification that fits each person.',
     options: ['Data Engineer Associate', 'Data Analyst Associate', 'Machine Learning Associate', 'Generative AI Engineer Associate', 'Data Engineer Professional'],
     items: [
      {q: '"I am new. I will build nightly pipelines that turn raw files into clean tables."', a: 0, why: 'Pipelines and ELT for a beginner: Data Engineer Associate. This course targets it.'},
      {q: '"I mostly write SQL and build dashboards for managers."', a: 1, why: 'SQL, Databricks SQL and dashboards: Data Analyst Associate.'},
      {q: '"I train churn models and track experiments in MLflow."', a: 2, why: 'ML workflows, MLflow and Spark ML: Machine Learning Associate.'},
      {q: '"I am building a chatbot that answers from our company documents."', a: 3, why: 'RAG, vector search, model serving and evaluation: Generative AI Engineer Associate.'},
      {q: '"I have two years of pipeline work and want to prove optimization and deployment skills."', a: 4, why: 'Real project experience plus advanced pipelines, optimization, deployment and monitoring: Data Engineer Professional.'}],
     explain: `<ul><li><b>Data Engineer Associate:</b> the default starting point. The 2026 outline: Intelligence Platform 6%, Ingestion and Loading 21%, Transformation and Modeling 22%, Lakeflow Jobs 16%, CI/CD 10% (Git folders, Declarative Automation Bundles, CLI), Troubleshooting, Monitoring and Optimization 10% (Jobs run history, Spark UI, Liquid Clustering), Governance and Security 15%.</li>
      <li><b>Data Analyst Associate:</b> SQL, dashboards, analysis in Databricks SQL.</li>
      <li><b>Machine Learning Associate:</b> ML workflows, MLflow, Spark ML.</li>
      <li><b>Generative AI Engineer Associate:</b> LLM apps with RAG, vector search, model serving, evaluation.</li>
      <li><b>Data Engineer Professional:</b> after the Associate plus project experience: advanced pipelines, optimization, deployment, monitoring.</li></ul>
      <p><b>Mentor tips:</b> ask your employer which exam they pay for and whether they give vouchers, a practice workspace or a Databricks Academy subscription. Associate today: 45 scored multiple-choice questions (plus up to 10 unscored) in 90 minutes, USD 200, valid 2 years, about six months of hands-on experience recommended. Formats change: always confirm on the official exam page and download the Exam Guide.</p>`},

    {type: 'mcq', title: 'Your 8-week map', hint: 'The study plan in one round. Which week teaches what?',
     items: [
      {q: 'Driver and workers, compute types and lazy evaluation are the topics of…', o: ['Week 1', 'Week 3', 'Week 5', 'Week 7'], a: 0, why: 'Week 1: platform and Spark basics.'},
      {q: 'In the shopping-list analogy for lazy evaluation, what is an <b>action</b>?', o: ['Writing items on the list', 'Actually going shopping: count, show, display, write', 'Deciding which shop to go to', 'Throwing the list away'], a: 1, why: 'Transformations (filter, select, join) only add to the list. Actions make Spark do the work.'},
      {q: 'Writing the same query in SQL and in PySpark DataFrame code, and CTAS, belong to…', o: ['Week 2', 'Week 4', 'Week 6', 'Week 8'], a: 0, why: 'Week 2: SQL and Python on Databricks. The exam shows both styles.'},
      {q: 'A Delta table is Parquet files plus…', o: ['A CSV index', 'A transaction log in _delta_log', 'A backup copy', 'A Python script'], a: 1, why: 'Week 3. The log is like a bank ledger: every change is a new line, so you get history, time travel and ACID.'},
      {q: 'Joins, window functions, explode on nested arrays, and built-ins vs UDFs are…', o: ['Week 2', 'Week 4', 'Week 5', 'Week 7'], a: 1, why: 'Week 4: transforming data (ELT). Prefer built-in functions; UDFs are slower.'},
      {q: 'Auto Loader, COPY INTO, checkpoints and the availableNow trigger are…', o: ['Week 3', 'Week 5', 'Week 6', 'Week 8'], a: 1, why: 'Week 5: incremental ingestion. The checkpoint is the mailbox clerk\'s list of letters already opened.'},
      {q: 'Streaming tables, materialized views, expectations and scheduled Jobs are…', o: ['Week 4', 'Week 6', 'Week 7', 'Week 8'], a: 1, why: 'Week 6: declarative pipelines and Jobs.'},
      {q: 'Week 7 says that to read a table you need…', o: ['SELECT only', 'USE CATALOG, USE SCHEMA and SELECT', 'Owner rights on the table', 'Admin rights'], a: 1, why: 'Missing any one of the three means no access. Grant to groups, not individuals.'},
      {q: 'Week 8 says to book the exam when…', o: ['You finish reading the guide', 'Week 8 starts', 'You reliably score well above the pass mark on practice tests', 'Your manager asks'], a: 2, why: 'Review the Exam Guide (green, yellow, red), do practice exams, study every wrong answer, rebuild the capstone from memory, then book.'}],
     explain: `<ul><li><b>Week 1, platform and Spark basics:</b> lakehouse vs data lake vs warehouse; notebooks and magic commands (%sql, %python, %md); compute types (serverless, all-purpose clusters, job clusters, SQL warehouses); one driver and many workers; lazy evaluation (transformations plan, actions run).</li>
      <li><b>Week 2, SQL and Python:</b> Spark SQL, CTAS, temp view vs view vs table, spark.read and read_files(), the DataFrame API as SQL's twin. Lab: the same question on samples.nyctaxi.trips in both languages.</li>
      <li><b>Week 3, Delta Lake:</b> Parquet plus _delta_log, ACID, time travel, schema enforcement vs evolution, UPDATE, DELETE, MERGE, OPTIMIZE, VACUUM (keeps 7 days by default; after it you cannot time travel to versions that needed those files), DESCRIBE HISTORY and DETAIL, shallow vs deep CLONE, managed vs external tables.</li>
      <li><b>Week 4, ELT:</b> joins, aggregations, window functions, deduplication, nulls, casting, dot notation and explode for JSON, FILTER and TRANSFORM on arrays, PIVOT, built-ins over UDFs. Lab: clean a messy CSV into a Silver table.</li>
      <li><b>Week 5, ingestion and streaming:</b> batch vs Structured Streaming, Auto Loader (cloudFiles, scales to huge file counts) vs COPY INTO (simpler SQL), checkpoints, continuous vs availableNow triggers.</li>
      <li><b>Week 6, pipelines, Jobs and CI/CD:</b> declarative pipelines (formerly Delta Live Tables) with streaming tables, materialized views and expectations; learn the old LIVE syntax too. Jobs (formerly Workflows): tasks, dependencies, retries, parameters, if/else and for-each, triggers (scheduled, file arrival, table update). CI/CD: Git folders and Declarative Automation Bundles deploying to dev, test and prod.</li>
      <li><b>Week 7, Unity Catalog:</b> metastore, then catalog, then schema, then tables, views, volumes, functions and models. GRANT and REVOKE to groups; USE CATALOG, USE SCHEMA and SELECT; dropping a managed table deletes data, dropping an external one keeps files; volumes, lineage, audit logs, Delta Sharing.</li>
      <li><b>Week 8, troubleshooting and review:</b> Jobs run history, skew, shuffle and spill in the Spark UI, Liquid Clustering, predictive optimization; then the Exam Guide topic by topic marked green, yellow or red; official sample questions and practice exams; explain every wrong answer; rebuild the capstone from memory; book only when well above the pass mark.</li></ul>`},

    {type: 'mcq', title: 'Keyword radar', hint: 'Exam questions hide a keyword. Spot it, then name the tool.',
     items: [
      {q: 'New CSV files land in cloud storage every hour. Load only the <b>new files</b>, incrementally.', o: ['Auto Loader', 'OPTIMIZE', 'MERGE', 'VACUUM'], a: 0, why: '"Incrementally load new files" means Auto Loader.'},
      {q: 'Analysts may read the sales table but <b>must not see</b> the HR table.', o: ['Jobs', 'Unity Catalog GRANT', 'Time travel', 'Expectations'], a: 1, why: '"Who can access what" means Unity Catalog and GRANT.'},
      {q: 'Someone deleted rows by mistake yesterday. <b>See the table as it was</b> before.', o: ['VACUUM', 'Auto Loader', 'Time travel / RESTORE', 'OPTIMIZE'], a: 2, why: 'Past versions: time travel, RESTORE, DESCRIBE HISTORY.'},
      {q: 'Queries got slow because the table is made of <b>thousands of tiny files</b>.', o: ['MERGE', 'OPTIMIZE', 'GRANT', 'Jobs'], a: 1, why: 'The small-file problem means OPTIMIZE (compaction).'},
      {q: 'The storage bill keeps growing from <b>old files no version uses</b> any more.', o: ['VACUUM', 'RESTORE', 'Auto Loader', 'OPTIMIZE'], a: 0, why: 'Reclaiming storage from old files means VACUUM.'},
      {q: '<b>Update</b> existing customers and <b>insert</b> new ones in one statement.', o: ['COPY INTO', 'INSERT OVERWRITE', 'MERGE', 'CREATE TABLE AS'], a: 2, why: 'Upsert in one step means MERGE.'},
      {q: 'Inside the pipeline, <b>drop rows where price is negative</b> and count them.', o: ['Expectations', 'VACUUM', 'GRANT', 'Time travel'], a: 0, why: 'Data quality rules in a pipeline means expectations.'},
      {q: 'Run ingest, then clean, then report, <b>in order, every night at 2 AM</b>.', o: ['Auto Loader', 'Jobs', 'MERGE', 'Unity Catalog'], a: 1, why: 'Tasks in order on a schedule means Jobs.'},
      {q: 'Deploy the <b>same job code to dev, test and prod</b> with different settings per environment.', o: ['Declarative Automation Bundles', 'Time travel', 'COPY INTO', 'A temp view'], a: 0, why: 'Promoting one codebase across environments means bundles (formerly Databricks Asset Bundles).'},
      {q: 'In the Spark UI, <b>one task runs 10 minutes</b> while the rest of the stage finishes in 30 seconds.', o: ['Too few users', 'Data skew', 'A missing GRANT', 'VACUUM ran'], a: 1, why: 'One oversized partition is skew. Fixes include AQE skew handling and salting the key.'}],
     explain: `<p>Questions test <b>when</b> to use something, so learn the trigger phrase for each tool:</p>
      <ul><li><i>Incrementally load new files</i>: Auto Loader.</li><li><i>Who can access what</i>: Unity Catalog and GRANT.</li>
      <li><i>Undo or inspect past versions</i>: time travel, RESTORE, DESCRIBE HISTORY.</li><li><i>Many small files slowing queries</i>: OPTIMIZE.</li>
      <li><i>Reclaim storage from old files</i>: VACUUM.</li><li><i>Update or insert in one step</i>: MERGE.</li>
      <li><i>Data quality rules in a pipeline</i>: expectations.</li><li><i>Run tasks in order on a schedule</i>: Jobs.</li>
      <li><i>Same code to dev, test and prod</i>: Declarative Automation Bundles.</li><li><i>One task far slower than its stage</i>: data skew in the Spark UI.</li></ul>
      <p>Also know the exact syntax of MERGE, COPY INTO, CREATE TABLE AS and the Auto Loader options: many questions show a snippet and ask what it does or which line completes it.</p>`},

    {type: 'tf', title: 'Trap or truth?', hint: 'Classic beginner mistakes. Is each statement true?',
     items: [
      {q: 'A view stores a copy of the data.', a: false, why: 'A view stores a query. The data stays in the underlying tables.'},
      {q: 'Running df.filter(...) makes Spark read the data immediately.', a: false, why: 'Spark is lazy. filter only adds to the plan; an action (count, show, write) runs it.'},
      {q: 'GRANT SELECT on a table is enough for a user to query it.', a: false, why: 'They also need USE CATALOG and USE SCHEMA on the parents.'},
      {q: 'Auto Loader and COPY INTO are two names for the same thing.', a: false, why: 'Both skip files already loaded, but Auto Loader is a streaming source (cloudFiles) that scales to huge file counts; COPY INTO is a simpler SQL command for smaller cases.'},
      {q: 'After VACUUM you can still time travel to any old version.', a: false, why: 'VACUUM deletes the old files those versions need, so time travel to them fails.'},
      {q: 'Dropping a managed table also deletes its data files.', a: true, why: 'Managed: data goes too. External: only the definition goes; the files stay.'},
      {q: '"Delta Live Tables" in old material and "declarative pipelines" today are the same feature.', a: true, why: 'Renamed, like Workflows to Jobs, Repos to Git folders and Databricks Asset Bundles to Declarative Automation Bundles. Check the date on any course or practice test.'},
      {q: 'An all-purpose cluster you forgot to stop keeps costing money.', a: true, why: 'Set auto-termination and stop compute you are not using.'},
      {q: 'Watching the videos is enough. Typing the code yourself is optional.', a: false, why: 'Only watching and never running code is a top beginner mistake. Type everything yourself.'},
      {q: 'It is fine to skip SQL practice and go straight to the fancy features.', a: false, why: 'SQL is the base of most exam questions. Practise it first.'}],
     explain: `<p>The eight beginner mistakes from module 04:</p>
      <ol><li>Skipping SQL practice for fancy features.</li><li>Only watching videos, never running code.</li>
      <li>Confusing a view, a temp view and a table (a view stores a query, not data).</li><li>Forgetting Spark is lazy.</li>
      <li>Mixing up Auto Loader and COPY INTO.</li><li>Granting SELECT but forgetting USE CATALOG and USE SCHEMA.</li>
      <li>Studying outdated names and being confused by newer exam wording.</li><li>Leaving expensive compute running in a paid workspace.</li></ol>`},

    {type: 'mcq', title: 'Habits and exam day', hint: 'How to study each week, and how to behave in the exam room.',
     items: [
      {q: 'The recommended daily study block (about 1.5 hours) is…', o: ['90 minutes of videos', '15 min flashcards, 60 min hands-on lab, 15 min notes in your own words', '60 min reading, 30 min quiz', 'One long weekend session instead'], a: 1, why: 'Recap, do, then write. Plus a 30-minute review quiz and a cheat-sheet update each week.'},
      {q: 'Every two weeks you should…', o: ['Take the real exam', 'Rebuild a past lab from scratch without looking', 'Skip a week to rest', 'Re-read all chapters'], a: 1, why: 'Rebuilding from memory shows what you really know.'},
      {q: 'What is your real study map for the exam?', o: ['A random practice test', 'The official Exam Guide and its topic percentages', 'The longest chapter', 'Forum posts'], a: 1, why: 'Weight your study time by the Exam Guide percentages.'},
      {q: 'About 2 minutes per question, and one is hard. You…', o: ['Stay until you solve it', 'Flag it and come back later', 'Leave it blank', 'Pick the longest answer'], a: 1, why: 'Bank the easy points first, then return to flagged questions.'},
      {q: 'Unsure on a multiple-choice question? First…', o: ['Guess A', 'Eliminate the clearly wrong options, usually two', 'Skip it for good', 'Pick the option with the most keywords'], a: 1, why: 'Usually two options are clearly wrong, which leaves a coin flip at worst.'},
      {q: 'Before an online proctored exam you should…', o: ['Do nothing special', 'Run the system check early, have your ID ready, use a quiet clear desk', 'Keep notes nearby', 'Use a second monitor'], a: 1, why: 'Technical or room problems on the day can void the attempt.'}],
     explain: `<p><b>Rhythm:</b> daily about 1.5 h (15 min flashcards, 60 min lab, 15 min notes); weekly a 30-minute review quiz and a cheat-sheet update; every two weeks rebuild a past lab from scratch.</p>
      <p><b>Exam strategy:</b> use the official Exam Guide as your checklist and weight study by its percentages. Understand rather than memorize. Use the keyword radar. Read code carefully. About 2 minutes per question: flag and return. Eliminate wrong answers first. Beware old material (Delta Live Tables became declarative pipelines, Workflows became Jobs). On exam day, run the system check early, prepare ID, clear the desk.</p>`}
  ],

  summary: `
    <h3>1. The learning ladder (module 01)</h3>
    <p>Five levels from "never opened Databricks" to "design and run a production lakehouse". The certification is a milestone, not the finish line.</p>
    <ul><li><b>Level 0, Foundations:</b> SQL with JOIN and GROUP BY, basic Python, files vs tables. Proof: the prerequisites self-check.</li>
    <li><b>Level 1, Explorer (Ch 1 to 5):</b> notebooks, compute, tables, views, volumes. Proof: load a CSV into a governed table and query it from SQL and Python.</li>
    <li><b>Level 2, Associate (Ch 6 to 14):</b> incremental Bronze to Gold pipeline, scheduled and secured. Proof: Capstone 1 plus 51/60. Exam: Data Engineer Associate.</li>
    <li><b>Level 3, Practitioner (Ch 16 to 19):</b> tuning, concurrency, late data, modeling. Proof: Capstone 2.</li>
    <li><b>Level 4, Advanced (Ch 20 to 26):</b> CI/CD, governance at scale, cost, architecture. Proof: Capstone 3 plus 24/30. Exam: Data Engineer Professional.</li></ul>
    <p>About 8 weeks at 6 to 8 h/week for Levels 0 to 2; Levels 3 and 4 are self-paced (6 to 10 weeks, sketched as weeks 9 to 16). Study loop per chapter: read, run and predict, level up, rewrite notes, self-test with a mistake log (under 80% means re-read), teach it back. Databricks changes fast: concepts are stable, but confirm names, defaults and limits in the official docs.</p>
    <h3>2. Choose your certification (module 02)</h3>
    <p>Data Engineer Associate (pipelines, the default start), Data Analyst Associate (SQL and dashboards), Machine Learning Associate (MLflow, Spark ML), Generative AI Engineer Associate (RAG, vector search, serving, evaluation), Data Engineer Professional (after Associate plus experience). Ask your employer about vouchers, a workspace or Academy access. Confirm the format on the official page and download the Exam Guide: its topic percentages are your study map.</p>
    <h3>3. The 8-week plan (module 03)</h3>
    <p>W1 platform and Spark basics · W2 SQL and Python side by side · W3 Delta Lake · W4 ELT transformations · W5 incremental ingestion and streaming · W6 declarative pipelines and Jobs · W7 Unity Catalog · W8 review and mock exams. Each week has a lab: do it, do not just read it. Full details are in the "Your 8-week map" explanation above.</p>
    <h3>4. Habits, mistakes and exam strategy (module 04)</h3>
    <p>Daily 1.5 h rhythm, weekly quiz and cheat sheet, rebuild a lab every two weeks. Avoid the eight beginner mistakes (see "Trap or truth?"). On the exam: Exam Guide as checklist, understand over memorize, keyword radar, read code carefully, about 2 min per question with flagging, eliminate wrong answers, beware renamed products (Delta Live Tables to declarative pipelines, Workflows to Jobs, Repos to Git folders, Asset Bundles to Declarative Automation Bundles), prepare the room and ID.</p>
    <h3>What to do next</h3>
    <p>Tick the four Start-here modules in PROGRESS.md, then go to Level 0: Prerequisites. With strong SQL and no Python yet, Python is your first gap to close.</p>`
});
