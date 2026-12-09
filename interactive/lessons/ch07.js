// Lesson for level-2-associate/ch07-sql-transformations.md.
// Exam: Section 3, Data Transformation and Modeling (22%).
LESSONS.push({
  id: 'ch07',
  title: 'Ch 7: SQL transformations',
  intro: 'Your strongest area, taken to exam depth: types, every join, set operations, multi-level aggregates, window functions, dedupe patterns, nested data and JSON, higher-order functions, PIVOT, nulls, functions and UDFs, each with its PySpark twin.',
  missions: [
    {type: 'mcq', title: 'Every join', hint: 'customers: (1 Ana) (2 Budi) (3 Citra). orders: (100 → customer 1) (101 → customer 1) (102 → customer 4).',
     items: [
      {q: 'How many rows does <code>customers INNER JOIN orders ON id = customer_id</code> return?', o: ['1', '2', '3', '5'], a: 1, why: 'Ana with 100 and Ana with 101.'},
      {q: 'How many rows does the LEFT JOIN return?', o: ['2', '3', '4', '5'], a: 2, why: 'Ana twice, Budi with NULL, Citra with NULL.'},
      {q: 'Which join returns <b>Budi and Citra</b>: customers who never ordered?', o: ['LEFT SEMI JOIN', 'LEFT ANTI JOIN', 'CROSS JOIN', 'RIGHT JOIN'], a: 1, why: 'Anti = left rows with no match. In PySpark: df1.join(df2, "id", "left_anti").'},
      {q: 'Which join returns <b>Ana once</b>, with only customer columns?', o: ['INNER JOIN', 'LEFT SEMI JOIN', 'FULL OUTER JOIN', 'LEFT JOIN'], a: 1, why: 'Semi = left rows that have a match, no duplication, left columns only.'},
      {q: 'How many rows does the CROSS JOIN return?', o: ['3', '6', '9', '0'], a: 2, why: '3 × 3 = 9: every pair.'},
      {q: 'RIGHT JOIN includes order 102 with…', o: ['It is dropped', 'A NULL customer', 'Customer 4 created automatically', 'An error'], a: 1, why: 'All right rows are kept.'}],
     explain: `<p>INNER (matches only), LEFT and RIGHT (keep one side, NULLs for the other), FULL OUTER (both), CROSS (every pair), LEFT SEMI (left rows that match, once), LEFT ANTI (left rows that do not match). Also on the exam: broadcast joins and joins on multiple keys (ON a.x = b.x AND a.y = b.y).</p>`},

    {type: 'mcq', title: 'Sets and aggregates', hint: 'Combining results and multi-level totals.',
     items: [
      {q: 'Rows in the first query but not in the second.', o: ['UNION', 'INTERSECT', 'EXCEPT', 'UNION ALL'], a: 2, why: 'INTERSECT = in both. UNION dedupes, UNION ALL keeps duplicates.'},
      {q: 'PySpark <code>df1.union(df2)</code> behaves like…', o: ['UNION (dedupe)', 'UNION ALL, matching columns by position', 'INTERSECT', 'A join'], a: 1, why: 'Use unionByName when column order may differ.'},
      {q: 'Fast approximate unique count over billions of rows.', o: ['COUNT(*)', 'COUNT(DISTINCT x)', 'approx_count_distinct(x)', 'collect_set(x)'], a: 2, why: 'Named in the 2026 exam outline.'},
      {q: 'Gather values into an array without duplicates.', o: ['collect_list', 'collect_set', 'explode', 'array_contains'], a: 1, why: 'collect_list keeps duplicates.'},
      {q: '<code>GROUP BY ROLLUP (product, city)</code> produces which groupings?', o: ['(product, city) only', '(product, city), (product), () grand total', 'Every combination including (city)', 'Only ()'], a: 1, why: 'CUBE gives every combination: (product, city), (product), (city), (). GROUPING SETS gives only what you list.'}],
     explain: `<p>UNION, UNION ALL, INTERSECT, EXCEPT need the same number of compatible columns, matched by position. Aggregates: COUNT(*) vs COUNT(col) vs COUNT(DISTINCT), collect_list vs collect_set, approx_count_distinct. ROLLUP (hierarchy of subtotals), CUBE (all combinations), GROUPING SETS (your list).</p>`},

    {type: 'mcq', title: 'Window functions', hint: 'Calculations across related rows that keep every row.',
     items: [
      {q: 'Scores 100, 90, 90, 80. What does RANK give?', o: ['1, 2, 3, 4', '1, 2, 2, 4', '1, 2, 2, 3', '1, 1, 2, 3'], a: 1, why: 'RANK leaves a gap after ties.'},
      {q: 'Same scores with DENSE_RANK?', o: ['1, 2, 3, 4', '1, 2, 2, 4', '1, 2, 2, 3', '1, 2, 3, 3'], a: 2, why: 'No gaps.'},
      {q: 'Latest order per customer when timestamps may tie. You need exactly one row.', o: ['RANK', 'DENSE_RANK', 'ROW_NUMBER', 'NTILE'], a: 2, why: 'ROW_NUMBER never ties.'},
      {q: 'Previous order amount for each row of a customer.', o: ['LEAD', 'LAG', 'FIRST_VALUE', 'SUM'], a: 1, why: 'LAG looks back, LEAD looks forward.'},
      {q: '<code>LAST_VALUE(price) OVER (PARTITION BY id ORDER BY day)</code> returns each row\'s own price. Why?', o: ['A bug', 'The default frame ends at the current row', 'LAST_VALUE needs GROUP BY', 'Prices are NULL'], a: 1, why: 'Add ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING.'},
      {q: 'Keep only rows where a window function equals 1, without a subquery.', o: ['HAVING', 'WHERE', 'QUALIFY', 'FILTER'], a: 2, why: 'QUALIFY filters on window results.'},
      {q: 'Top 3 products per city, and tied products should all appear.', o: ['ROW_NUMBER() &lt;= 3', 'DENSE_RANK() &lt;= 3', 'LIMIT 3', 'GROUP BY city LIMIT 3'], a: 1, why: 'ROW_NUMBER would give exactly 3 rows.'}],
     explain: `<pre><code>SELECT customer_id, order_date, amount,
  SUM(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_total,
  LAG(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS previous_amount
FROM orders;</code></pre>
      <p>Ranking: ROW_NUMBER, RANK, DENSE_RANK, NTILE. Value: LAG, LEAD, FIRST_VALUE, LAST_VALUE. Aggregates over a window: running totals and moving averages. GROUP BY collapses to one row per group; windows keep every row; QUALIFY filters them.</p>`},

    {type: 'mcq', title: 'Dedupe and nulls', hint: 'Cleaning Bronze into Silver.',
     items: [
      {q: 'Keep the newest row per event_id.', o: ['SELECT DISTINCT *', 'QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY updated_at DESC) = 1', 'GROUP BY event_id', 'df.dropDuplicates()'], a: 1, why: 'You choose which row survives. dropDuplicates(["id"]) keeps an arbitrary one.'},
      {q: '<code>WHERE status &lt;&gt; \'cancelled\'</code> returned fewer rows than expected. Why?', o: ['A bug', 'Rows with NULL status are dropped too', 'Case sensitivity', 'Duplicates'], a: 1, why: 'NULL &lt;&gt; x is unknown, so the row is filtered out. Add OR status IS NULL.'},
      {q: 'First non-null value among phone, mobile, \'unknown\'.', o: ['NULLIF', 'COALESCE(phone, mobile, \'unknown\')', 'IFNULL only', 'CASE NULL'], a: 1, why: 'NULLIF(a, b) returns NULL when a = b, handy to avoid divide by zero.'},
      {q: 'Cast "12a" to INT without failing the whole query.', o: ['CAST(x AS INT)', 'try_cast(x AS INT), which returns NULL', 'x::INT', 'INT(x)'], a: 1, why: 'CAST raises an error in ANSI mode; try_cast returns NULL.'},
      {q: 'Does SUM ignore NULLs?', o: ['Yes', 'No, the result becomes NULL', 'Only in PySpark', 'Only with COALESCE'], a: 0, why: 'Aggregates skip NULLs (but a SUM of only NULLs is NULL).'}],
     explain: `<p>Dedupe: DISTINCT (identical rows), dropDuplicates (arbitrary row per key), ROW_NUMBER or QUALIFY (you pick the row). Nulls: IS NULL (never = NULL), COALESCE, NULLIF, IFNULL/NVL, df.na.drop() and df.na.fill(). Casting: CAST, ::, try_cast.</p>`},

    {type: 'mcq', title: 'Nested data and JSON', hint: 'Structs, arrays, maps and JSON strings.',
     items: [
      {q: 'Read the city inside a struct column customer.address.', o: ['customer["address"]["city"] only', 'customer.address.city (dot notation)', 'explode(customer)', 'customer:city'], a: 1, why: 'Dot notation reaches into structs.'},
      {q: 'An order has items = [] (empty). After <code>explode(items)</code>, the order…', o: ['Appears once with NULL', 'Disappears', 'Appears twice', 'Errors'], a: 1, why: 'explode drops null or empty arrays; explode_outer keeps them.'},
      {q: '<code>arr[0]</code> vs <code>element_at(arr, 1)</code>?', o: ['Different elements', 'The same first element: [ ] starts at 0, element_at at 1', 'Both start at 1', 'Both start at 0'], a: 1, why: 'A classic off-by-one trap.'},
      {q: 'raw is a JSON STRING column. Read the customer name.', o: ['raw.customer.name', 'raw:customer.name::STRING', 'from_json only', 'explode(raw)'], a: 1, why: 'The colon reaches inside JSON strings. from_json(raw, schema) converts to a real struct; schema_of_json suggests the schema.'},
      {q: 'Flexible JSON-like data stored without a fixed schema, as a column type.', o: ['STRUCT', 'MAP', 'VARIANT', 'BINARY'], a: 2, why: 'VARIANT holds semi-structured data efficiently.'},
      {q: 'Money columns should use…', o: ['FLOAT', 'DOUBLE', 'DECIMAL(p,s)', 'STRING'], a: 2, why: 'Floats are approximate.'}],
     explain: `<p>Types: TINYINT…BIGINT, FLOAT, DOUBLE, DECIMAL (money), STRING, BOOLEAN, DATE, TIMESTAMP, TIMESTAMP_NTZ, BINARY, ARRAY, STRUCT, MAP, VARIANT. Arrays: explode, explode_outer, posexplode, size, array_contains, [0] vs element_at(…, 1). Maps: m['key'], map_keys, map_values. JSON strings: raw:a.b, from_json, schema_of_json, to_json.</p>`},

    {type: 'mcq', title: 'Higher-order functions and PIVOT', hint: 'For arr = [10, 20, 30], predict the result.',
     items: [
      {q: '<code>TRANSFORM(arr, x -> x + 1)</code>', o: ['[10, 20, 30]', '[11, 21, 31]', '61', 'true'], a: 1, why: 'Applies the lambda to every element.'},
      {q: '<code>FILTER(arr, x -> x > 15)</code>', o: ['[10]', '[20, 30]', '[10, 20, 30]', '2'], a: 1, why: 'Keeps elements where the lambda is true.'},
      {q: '<code>EXISTS(arr, x -> x > 25)</code>', o: ['true', 'false', '[30]', '1'], a: 0, why: 'At least one element matches. FORALL checks every element.'},
      {q: '<code>AGGREGATE(arr, 0, (acc, x) -> acc + x)</code>', o: ['30', '60', '[10, 30, 60]', '0'], a: 1, why: 'A reduce: 0 + 10 + 20 + 30.'},
      {q: 'Turn product names (Latte, Mocha) from rows into columns, one row per month.', o: ['UNPIVOT', 'PIVOT (SUM(sales) FOR product IN (\'Latte\', \'Mocha\'))', 'explode', 'CUBE'], a: 1, why: 'UNPIVOT is the reverse.'}],
     explain: `<p>Higher-order functions run a lambda over arrays without exploding: TRANSFORM, FILTER, EXISTS, FORALL, AGGREGATE. PIVOT turns row values into columns; UNPIVOT turns columns into rows.</p>`},

    {type: 'mcq', title: 'SQL ⇄ PySpark and UDFs', hint: 'The exam shows both. Prefer built-ins.',
     items: [
      {q: 'PySpark for <code>CASE WHEN x > 5 THEN \'hi\' ELSE \'lo\' END</code>?', o: ['F.if(x > 5, "hi", "lo")', 'F.when(F.col("x") > 5, "hi").otherwise("lo")', 'F.case("x", 5)', 'F.col("x").hi()'], a: 1, why: 'when / otherwise.'},
      {q: 'PySpark for <code>ROW_NUMBER() OVER (PARTITION BY a ORDER BY b)</code>?', o: ['F.row_number().over(Window.partitionBy("a").orderBy("b"))', 'df.rank("a", "b")', 'F.over("a")', 'df.window(a, b)'], a: 0, why: 'from pyspark.sql import Window.'},
      {q: 'Fastest way to apply logic?', o: ['Python UDF', 'Pandas UDF', 'SQL UDF', 'A built-in function'], a: 3, why: 'Always try built-ins first.'},
      {q: 'Why are plain Python UDFs slow?', o: ['They use Photon', 'They run row by row and move data between the JVM and Python, outside the optimizer', 'They cache everything', 'They are not slow'], a: 1, why: 'Pandas (vectorised) UDFs process batches and are faster.'},
      {q: 'Reusable logic, governed in Unity Catalog, written in SQL.', o: ['CREATE FUNCTION f(x INT) RETURNS INT RETURN x * 2', '@udf', '@pandas_udf', 'A temp view'], a: 0, why: 'SQL UDFs are fast and governed.'}],
     explain: `<table><tr><th>SQL</th><th>PySpark</th></tr><tr><td>SELECT a, b</td><td>df.select("a", "b")</td></tr><tr><td>WHERE x > 5</td><td>.filter(F.col("x") > 5)</td></tr><tr><td>GROUP BY a + SUM(b)</td><td>.groupBy("a").agg(F.sum("b"))</td></tr><tr><td>CASE WHEN</td><td>F.when(...).otherwise(...)</td></tr><tr><td>ROW_NUMBER() OVER</td><td>F.row_number().over(Window...)</td></tr><tr><td>LEFT ANTI JOIN</td><td>df1.join(df2, "id", "left_anti")</td></tr><tr><td>explode(items)</td><td>F.explode("items")</td></tr></table>
      <p>UDF speed: built-in > SQL UDF > Pandas UDF > Python UDF.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'SQL drills in Free Edition. Write each query yourself before checking against the lesson.',
     tasks: [
      {title: 'Build the join playground', how: '<pre><code>%sql\nCREATE OR REPLACE TEMP VIEW customers AS SELECT * FROM VALUES (1,\'Ana\'),(2,\'Budi\'),(3,\'Citra\') AS c(id, name);\nCREATE OR REPLACE TEMP VIEW orders AS SELECT * FROM VALUES (100,1),(101,1),(102,4) AS o(order_id, customer_id);</code></pre>Run all seven joins and check the row counts against mission 1.'},
      {title: 'Ranking with ties', how: '<pre><code>%sql\nSELECT score, ROW_NUMBER() OVER (ORDER BY score DESC) rn, RANK() OVER (ORDER BY score DESC) rk,\n       DENSE_RANK() OVER (ORDER BY score DESC) drk\nFROM VALUES (100),(90),(90),(80) AS t(score)</code></pre>'},
      {title: 'Top 3 trips per pickup zip', how: 'On samples.nyctaxi.trips, keep the 3 most expensive trips per pickup_zip with QUALIFY.'},
      {title: 'Nested data', how: '<pre><code>%sql\nSELECT raw:customer.name::STRING AS name, raw:items[0].sku AS first_sku,\n       size(from_json(raw:items, \'ARRAY&lt;STRUCT&lt;sku STRING&gt;&gt;\')) AS n_items\nFROM VALUES (\'{"customer":{"name":"Ana"},"items":[{"sku":"A"},{"sku":"B"}]}\') AS t(raw)</code></pre>'},
      {title: 'Higher-order functions', how: '<pre><code>%sql\nSELECT TRANSFORM(a, x -> x + 1), FILTER(a, x -> x > 15), EXISTS(a, x -> x > 25),\n       AGGREGATE(a, 0, (acc, x) -> acc + x)\nFROM VALUES (array(10, 20, 30)) AS t(a)</code></pre>'},
      {title: 'Same query in PySpark', how: 'Rewrite the top-3 query with Window and F.row_number(). Compare the results.'}],
     explain: `<p>You ran every join, saw ranking ties, wrote QUALIFY, read JSON with the colon syntax, and used higher-order functions, in both languages.</p>`}
  ],
  summary: `
    <h3>Joins and sets</h3>
    <p>INNER, LEFT, RIGHT, FULL OUTER, CROSS, LEFT SEMI (left rows that match), LEFT ANTI (left rows that do not). UNION (dedupe), UNION ALL (keep, faster), INTERSECT, EXCEPT; positional matching; unionByName in PySpark.</p>
    <h3>Aggregates</h3>
    <p>WHERE before grouping, HAVING after. COUNT(*), COUNT(col), COUNT(DISTINCT), approx_count_distinct, collect_list vs collect_set. ROLLUP, CUBE, GROUPING SETS.</p>
    <h3>Windows</h3>
    <p>ROW_NUMBER (no ties), RANK (gaps), DENSE_RANK (no gaps), NTILE, LAG, LEAD, FIRST_VALUE, LAST_VALUE (watch the default frame), running totals. QUALIFY filters on them. Patterns: top N per group, sessions (gaps and islands), month-over-month with NULLIF.</p>
    <h3>Cleaning</h3>
    <p>Dedupe with DISTINCT, dropDuplicates or ROW_NUMBER/QUALIFY. Nulls: IS NULL, COALESCE, NULLIF, IFNULL/NVL, na.drop/na.fill; &lt;&gt; drops NULLs. CAST, ::, try_cast. String and date functions.</p>
    <h3>Nested and semi-structured</h3>
    <p>Struct dot notation; explode vs explode_outer vs posexplode; [0] vs element_at(…,1); maps; JSON colon syntax, from_json, schema_of_json, to_json; VARIANT. Higher-order: TRANSFORM, FILTER, EXISTS, FORALL, AGGREGATE. PIVOT/UNPIVOT.</p>
    <h3>Functions</h3>
    <p>Built-in > SQL UDF > Pandas UDF > Python UDF.</p>`
});
