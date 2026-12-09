// Lesson for level-0-foundations/01-prerequisites.md, expanded with a Python
// crash course taught through SQL (the learner knows SQL, not Python).
LESSONS.push({
  id: '0-prerequisites',
  title: 'Prerequisites: SQL, Python, data, cloud',
  intro: 'Four things make the rest of the course easy: SQL, enough Python to read PySpark, data basics and cloud basics. You already know SQL, so every Python idea here is explained by its SQL twin.',
  missions: [
    {type: 'reveal', title: 'The four prerequisites',
     hint: 'Nothing is officially required, but these four make everything easier. Open each one.',
     cards: [
      {label: 'Most important', title: 'SQL basics', rows: {'What': 'SELECT, WHERE, GROUP BY, ORDER BY, JOIN.', 'Why': 'A large part of the exam is SQL, and the exam shows code in SQL whenever it can.', 'You': 'Already comfortable. This lesson checks the corners people forget.'}},
      {label: 'Read, not write', title: 'Python basics', rows: {'What': 'Variables, functions, lists, dictionaries, loops.', 'Why': 'You need enough to read PySpark code. The exam uses Python where SQL cannot express something.', 'You': 'Your gap. Missions 4 to 6 build it from zero.'}},
      {label: 'Vocabulary', title: 'Data basics', rows: {'What': 'Table, row, column. CSV, JSON and Parquet files. ETL (Extract, Transform, Load).', 'Why': 'Every ingestion and transformation question assumes them.'}},
      {label: 'Where data lives', title: 'Cloud basics', rows: {'What': 'Cloud providers (AWS, Azure, Google Cloud) and object storage (S3, ADLS, GCS): a giant online folder for files.', 'Why': 'Databricks keeps table data as files in object storage and runs compute next to it.'}}],
     explain: `<p>Order of importance: <b>SQL first</b> (the best investment you can make), then enough Python to <b>read</b> PySpark, then the data and cloud vocabulary. You do not need to be a Python developer for the Associate exam; you need to recognise what a block of PySpark does.</p>`},

    {type: 'order', title: 'How SQL really runs',
     hint: 'You write SELECT first, but the engine runs the clauses in a different order. Put them in execution order.',
     steps: ['FROM and JOIN', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY', 'LIMIT'],
     doneMsg: 'Exactly. Rows are picked, filtered, grouped, filtered again, shaped, sorted, then cut.',
     explain: `<p>Logical order: <b>FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT</b>. This explains two classic surprises:</p>
      <ul><li><b>WHERE cannot filter on an aggregate</b> like COUNT(*): groups do not exist yet when WHERE runs. Use HAVING.</li>
      <li><b>ORDER BY can use a SELECT alias</b> (ORDER BY customers), because it runs after SELECT. In standard SQL WHERE cannot, because it runs before.</li></ul>
      <p>PySpark code is usually written in this same execution order, which makes it easier to read than SQL once you see it.</p>`},

    {type: 'mcq', title: 'SQL self-check', hint: 'The corners of SQL the exam likes. Answer before you peek.',
     items: [
      {q: 'What does this return?<pre><code>SELECT city, COUNT(*) AS customers\nFROM customers\nWHERE active = true\nGROUP BY city\nORDER BY customers DESC;</code></pre>', o: ['Every customer, sorted by city', 'The number of active customers per city, biggest city first', 'The number of cities', 'Active customers with duplicates removed'], a: 1, why: 'WHERE keeps active rows, GROUP BY makes one row per city, COUNT counts them, ORDER BY DESC puts the biggest first.'},
      {q: 'Keep only cities with <b>more than 100</b> active customers. Which clause do you add?', o: ['WHERE COUNT(*) > 100', 'HAVING COUNT(*) > 100', 'LIMIT 100', 'ORDER BY 100'], a: 1, why: 'HAVING filters groups after GROUP BY. WHERE runs before groups exist.'},
      {q: 'A table has 10 rows. The email column is NULL in 2 of them. What do <code>COUNT(*)</code> and <code>COUNT(email)</code> return?', o: ['10 and 10', '10 and 8', '8 and 8', '8 and 10'], a: 1, why: 'COUNT(*) counts rows. COUNT(column) skips NULLs.'},
      {q: '<code>customers LEFT JOIN orders</code>: what happens to a customer with no orders?', o: ['They disappear', 'They appear once, with NULL in the order columns', 'The query fails', 'They appear once per order in the table'], a: 1, why: 'LEFT JOIN keeps every row from the left table. INNER JOIN would drop them.'},
      {q: 'Two tables both contain the row (1, \'Ana\'). What is the difference between UNION and UNION ALL?', o: ['None', 'UNION removes duplicate rows; UNION ALL keeps them', 'UNION ALL removes duplicates; UNION keeps them', 'UNION works only on one column'], a: 1, why: 'UNION ALL is faster because it skips the duplicate check. Both are on the 2026 exam outline.'}],
     explain: `<p>WHERE filters rows, HAVING filters groups. COUNT(*) counts rows, COUNT(col) skips NULLs. LEFT JOIN keeps unmatched left rows with NULLs; INNER JOIN drops them. UNION deduplicates; UNION ALL keeps everything and is cheaper. If any of these surprised you, add it to your mistake log.</p>`},

    {type: 'reveal', title: 'Python in eight cards',
     hint: 'Each card is one Python idea with its SQL twin. Open all eight, and read the code out loud.',
     cards: [
      {label: 'Card 1', title: 'Values and variables', rows: {'Python': '<pre><code>city = "Jakarta"     # text (str)\ncount = 3            # whole number (int)\nprice = 9.5          # decimal (float)\nactive = True        # True or False (bool)\nemail = None         # no value</code></pre>', 'SQL twin': 'STRING, INT, DOUBLE, BOOLEAN columns. <code>None</code> is Python\'s NULL. <code>=</code> means "store this value", not "compare".', 'Note': 'Text after # is a comment. Python ignores it.'}},
      {label: 'Card 2', title: 'Printing and f-strings', rows: {'Python': '<pre><code>print("Hello")\nprint(f"{city} has {count} stores")\n# Jakarta has 3 stores</code></pre>', 'SQL twin': 'Like <code>concat(city, \' has \', count, \' stores\')</code>.', 'Note': 'An f before the quote lets you put variables inside {braces}.'}},
      {label: 'Card 3', title: 'Lists', rows: {'Python': '<pre><code>cities = ["Jakarta", "Bandung", "Surabaya"]\ncities[0]          # "Jakarta"  (counting starts at 0)\nlen(cities)        # 3\ncities.append("Medan")</code></pre>', 'SQL twin': 'Like one column of values, or an ARRAY column in Databricks SQL.', 'Note': 'Square brackets make a list. The first item is number 0.'}},
      {label: 'Card 4', title: 'Dictionaries', rows: {'Python': '<pre><code>row = {"id": 1, "city": "Jakarta"}\nrow["city"]        # "Jakarta"\nrow["active"] = True</code></pre>', 'SQL twin': 'Like one row: column names (keys) mapped to values. Also how JSON looks.', 'Note': 'Curly braces make a dictionary. Look values up by key, not by position.'}},
      {label: 'Card 5', title: 'if / else and indentation', rows: {'Python': '<pre><code>if count > 2:\n    print("big city")\nelse:\n    print("small city")</code></pre>', 'SQL twin': '<code>CASE WHEN count > 2 THEN \'big city\' ELSE \'small city\' END</code>', 'Note': 'The colon and the 4-space indent mark the block. Indentation is part of the syntax in Python. <code>==</code> compares; <code>=</code> assigns.'}},
      {label: 'Card 6', title: 'for loops', rows: {'Python': '<pre><code>for c in cities:\n    print(c)</code></pre>', 'SQL twin': 'SQL works on all rows at once, so it has no loop.', 'Note': 'In Spark you almost never loop over rows in Python. DataFrame operations do it for you, in parallel on many machines.'}},
      {label: 'Card 7', title: 'Functions', rows: {'Python': '<pre><code>def add_fee(price, fee=5):\n    return price + fee\n\nadd_fee(20)        # 25  (fee uses its default)\nadd_fee(20, 10)    # 30</code></pre>', 'SQL twin': 'Like a SQL function: <code>upper(name)</code>. Your own function used on Spark data is a UDF, which is slower than built-ins.', 'Note': 'def defines it, return sends back the result, fee=5 is a default value.'}},
      {label: 'Card 8', title: 'Imports and method chains', rows: {'Python': '<pre><code>from pyspark.sql import functions as F\n\nresult = (spark.table("customers")\n    .filter(F.col("active") == True)\n    .groupBy("city")\n    .count())</code></pre>', 'SQL twin': '<code>SELECT city, COUNT(*) FROM customers WHERE active = true GROUP BY city</code>', 'Note': 'import loads a library; F is a nickname. Each .method() is one step, read top to bottom like SQL clauses in execution order. The outer brackets let the chain span lines.'}}],
     explain: `<p>That is all the Python you need to <b>read</b> PySpark: values and None, f-strings, lists (start at 0), dictionaries (key lookup), if/else with indentation, loops (rare in Spark), functions with defaults, and method chains. The big mindset shift from SQL: <code>=</code> stores a value, <code>==</code> compares.</p>`},

    {type: 'mcq', title: 'Predict the output', hint: 'Read each snippet and predict what it prints. This is exactly how the exam tests code.',
     items: [
      {q: '<pre><code>cities = ["Jakarta", "Bandung", "Surabaya"]\nprint(cities[1])</code></pre>', o: ['Jakarta', 'Bandung', 'Surabaya', 'An error'], a: 1, why: 'Counting starts at 0, so index 1 is the second item.'},
      {q: '<pre><code>row = {"id": 7, "city": "Bandung"}\nprint(row["id"])</code></pre>', o: ['id', '7', 'Bandung', '{"id": 7}'], a: 1, why: 'A dictionary returns the value stored under the key.'},
      {q: '<pre><code>total = 0\nfor n in [2, 4, 6]:\n    total = total + n\nprint(total)</code></pre>', o: ['6', '12', '[2, 4, 6]', '0'], a: 1, why: 'The loop adds 2, then 4, then 6: 0 + 2 + 4 + 6 = 12.'},
      {q: '<pre><code>def add_fee(price, fee=5):\n    return price + fee\n\nprint(add_fee(20, 10))</code></pre>', o: ['25', '30', '15', 'An error'], a: 1, why: 'Passing 10 replaces the default fee of 5, so 20 + 10 = 30.'},
      {q: '<pre><code>name = "ana"\nprint(f"Hello {name.upper()}!")</code></pre>', o: ['Hello ana!', 'Hello ANA!', 'Hello {name.upper()}!', 'HELLO ANA!'], a: 1, why: 'Code inside the braces runs: .upper() makes the text capitals.'},
      {q: '<pre><code>nums = [3, 8, 1]\nnums.append(5)\nprint(nums)</code></pre>', o: ['[3, 8, 1]', '[5, 3, 8, 1]', '[3, 8, 1, 5]', '[1, 3, 5, 8]'], a: 2, why: '.append adds to the end and keeps the order.'},
      {q: '<pre><code>x = 15\nif x > 10:\n    print("big")\nelse:\n    print("small")</code></pre>', o: ['big', 'small', 'big and small', 'Nothing'], a: 0, why: '15 > 10 is True, so only the indented block under if runs.'},
      {q: 'A SQL trap in Python form. What does this print?<pre><code>print(None == None)</code></pre>', o: ['True', 'False', 'None', 'An error'], a: 0, why: 'In Python, None equals None. In SQL, NULL = NULL is NULL (unknown), which is why SQL needs IS NULL. Do not carry one habit into the other.'}],
     explain: `<p>The patterns to remember: index from 0; dictionaries by key; loops build totals step by step; arguments override defaults; code inside f-string braces runs; append adds at the end; only the matching indented block runs; Python's None == None is True while SQL's NULL = NULL is unknown.</p>`},

    {type: 'mcq', title: 'From SQL to PySpark', hint: 'Translate between the language you know and the one you are learning. The exam shows both.',
     items: [
      {q: 'Which PySpark matches <code>SELECT * FROM customers WHERE city = \'Jakarta\'</code>?', o: ['<code>spark.table("customers").filter(F.col("city") == "Jakarta")</code>', '<code>spark.table("customers").filter(F.col("city") = "Jakarta")</code>', '<code>spark.table("customers").select("Jakarta")</code>', '<code>spark.table("customers").groupBy("city")</code>'], a: 0, why: 'filter is WHERE, and comparison needs ==. A single = is a Python syntax error there.'},
      {q: 'Which SQL matches this?<pre><code>(df.groupBy("city")\n   .agg(F.count("*").alias("customers"))\n   .orderBy(F.desc("customers")))</code></pre>', o: ['SELECT city FROM df ORDER BY city', 'SELECT city, COUNT(*) AS customers FROM df GROUP BY city ORDER BY customers DESC', 'SELECT COUNT(*) FROM df', 'SELECT DISTINCT city FROM df'], a: 1, why: 'groupBy is GROUP BY, agg holds the aggregates, alias is AS, orderBy with desc is ORDER BY ... DESC.'},
      {q: 'What does <code>df.select("id", "name")</code> do?', o: ['Filters rows where id equals name', 'Keeps only the id and name columns, like SELECT id, name', 'Sorts by id then name', 'Renames id to name'], a: 1, why: 'select picks columns, exactly like the SELECT list.'},
      {q: 'What does this do?<pre><code>df.withColumn("total", F.col("price") * F.col("qty"))</code></pre>', o: ['Replaces the table with one column', 'Keeps all columns and adds total = price × qty, like SELECT *, price * qty AS total', 'Filters rows where total exists', 'Deletes price and qty'], a: 1, why: 'withColumn adds (or replaces) one column and keeps the rest.'},
      {q: 'Which is <code>WHERE active AND city = \'Bandung\'</code> in PySpark?', o: ['<code>df.filter(F.col("active") and F.col("city") == "Bandung")</code>', '<code>df.filter(F.col("active") &amp; F.col("city") == "Bandung")</code>', '<code>df.filter((F.col("active")) &amp; (F.col("city") == "Bandung"))</code>', '<code>df.filter(active AND city = Bandung)</code>'], a: 2, why: 'Column conditions combine with & (and), | (or), ~ (not), and each condition needs its own brackets. Without them, & is applied before == and the condition is wrong.'},
      {q: '<pre><code>df2 = df.filter(F.col("active") == True)\nn = df2.count()</code></pre>Which line makes Spark actually read the data?', o: ['Line 1', 'Line 2', 'Both lines equally', 'Neither'], a: 1, why: 'filter is a lazy transformation; count is an action. You met this in Start here: it shows up all the time.'}],
     explain: `<p>Your translation table:</p><ul><li>SELECT a, b → <code>.select("a", "b")</code>; add a column → <code>.withColumn()</code></li><li>WHERE → <code>.filter()</code> with <code>==</code>, combined with <code>&amp;</code> <code>|</code> <code>~</code> and brackets</li><li>GROUP BY + aggregates → <code>.groupBy().agg()</code>; AS → <code>.alias()</code></li><li>ORDER BY x DESC → <code>.orderBy(F.desc("x"))</code>; LIMIT → <code>.limit()</code></li></ul><p>Nothing runs until an action such as count, show, display or write.</p>`},

    {type: 'mcq', title: 'Data basics', hint: 'Files, formats and the word ETL.',
     items: [
      {q: 'Which format is <b>columnar</b>, compressed and stores its own schema, so it is what Delta uses underneath?', o: ['CSV', 'JSON', 'Parquet', 'TXT'], a: 2, why: 'Parquet stores data column by column with types. Delta = Parquet files plus a transaction log.'},
      {q: 'A query needs 2 columns from a 50-column table. Why is a columnar format faster?', o: ['It compresses the query', 'It reads only those 2 columns from disk instead of whole rows', 'It caches every column in memory', 'It is not faster'], a: 1, why: 'Row formats (CSV) must read every row in full. Columnar formats skip unused columns.'},
      {q: 'What is the main weakness of CSV?', o: ['It cannot hold numbers', 'It stores no types or schema; everything is text, and commas inside values need quoting', 'It is binary', 'It cannot be opened in Excel'], a: 1, why: 'That is why CSV ingestion needs schema inference or an explicit schema.'},
      {q: 'This JSON order has an items array with 2 entries. How many rows do you get after <code>explode(items)</code>?<pre><code>{"order": 1, "items": [{"sku": "A"}, {"sku": "B"}]}</code></pre>', o: ['1', '2', '3', '0'], a: 1, why: 'explode makes one row per array element. JSON is semi-structured: nested, flexible fields.'},
      {q: 'ETL transforms before loading. What does a lakehouse usually do?', o: ['ETL only', 'ELT: load raw data first (Bronze), then transform inside the platform', 'No transformation', 'Transform on the laptop first'], a: 1, why: 'Keeping the raw copy means you can always re-run transformations later.'},
      {q: 'What makes a <b>table</b> more than a folder of files?', o: ['Nothing', 'A name, a schema and permissions registered in a catalog, on top of the files', 'It is stored on a different disk', 'Tables cannot be queried'], a: 1, why: 'In Databricks, Unity Catalog registers tables and controls who can use them.'}],
     explain: `<ul><li><b>CSV:</b> plain text rows, no types. <b>JSON:</b> semi-structured, nested, flexible. <b>Parquet:</b> columnar, compressed, typed. Delta is Parquet plus a log.</li><li>Columnar formats read only the columns a query needs.</li><li><b>ETL</b> = Extract, Transform, Load. Lakehouses usually do <b>ELT</b>: land raw data, then transform in place.</li><li>A table = files + schema + name + permissions in a catalog.</li></ul>`},

    {type: 'tf', title: 'Cloud basics', hint: 'Where your data and machines live.',
     items: [
      {q: 'Object storage (S3, ADLS, GCS) is like a giant online folder for files, and Databricks keeps table data there.', a: true, why: 'Tables are files in object storage plus metadata.'},
      {q: 'Databricks only runs on AWS.', a: false, why: 'It runs on AWS, Azure and Google Cloud.'},
      {q: 'S3 is AWS object storage, ADLS is Azure\'s, and GCS is Google\'s.', a: true, why: 'Same idea, three names. Exam questions write them as ADLS/S3/GCS.'},
      {q: 'In a lakehouse, storage and compute are separate: you can stop all compute and the data is still there.', a: true, why: 'That separation is why you can scale machines up and down, or turn them off, without losing data.'},
      {q: 'Object storage is a database you can run SQL on directly.', a: false, why: 'It only stores files. Spark or a SQL warehouse does the querying.'}],
     explain: `<p>A cloud provider (AWS, Azure, Google Cloud) rents you machines and storage. <b>Object storage</b> (S3, ADLS, GCS) holds files cheaply. Databricks keeps your table data as files there and starts <b>compute</b> separately to process it. Storage persists; compute comes and goes.</p>`}
  ],

  summary: `
    <h3>SQL (you are strong here)</h3>
    <p>Execution order: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. WHERE filters rows, HAVING filters groups. COUNT(*) counts rows; COUNT(col) skips NULLs. LEFT JOIN keeps unmatched left rows with NULLs. UNION deduplicates, UNION ALL does not.</p>
    <h3>Python, enough to read PySpark</h3>
    <ul><li>Values: str, int, float, bool, None (Python's NULL). <code>=</code> assigns, <code>==</code> compares.</li>
    <li>f-strings: <code>f"{city} has {count}"</code>. Lists: <code>[...]</code>, index from 0, <code>len()</code>, <code>.append()</code>. Dictionaries: <code>{"key": value}</code>, look up by key.</li>
    <li>if/else with a colon and a 4-space indent. for loops (rare in Spark). Functions with <code>def</code>, <code>return</code> and default arguments.</li>
    <li>Imports (<code>from pyspark.sql import functions as F</code>) and method chains read top to bottom.</li></ul>
    <h3>SQL to PySpark</h3>
    <p>select = SELECT, withColumn = add a column, filter = WHERE (with ==, &amp;, |, ~ and brackets), groupBy().agg() = GROUP BY, alias = AS, orderBy(F.desc()) = ORDER BY DESC, limit = LIMIT. Transformations are lazy; actions (count, show, display, write) run them.</p>
    <h3>Data and cloud</h3>
    <p>CSV (text, no types), JSON (nested, semi-structured), Parquet (columnar, typed, what Delta uses). Lakehouses do ELT: land raw, then transform. A table is files plus a registered schema and permissions. Object storage (S3, ADLS, GCS) holds the files; compute is separate and can be turned off.</p>
    <h3>Next</h3>
    <p>Set up your free workspace and run real code. If the Python missions were hard, redo them tomorrow before moving on: they come back in every chapter.</p>`
});
