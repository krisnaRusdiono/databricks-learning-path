# Chapter 7: SQL and data transformation toolkit

> **Level:** Level 2: Associate  
> **Time:** 6 h  
> **Before this:** ch06
>
> **You will be able to:**
> - Use window functions, CTEs and QUALIFY
> - Handle nested and semi-structured data
> - Write higher-order functions

## 7.1 Data types

| Family | Types | Notes |
| --- | --- | --- |
| Whole numbers | `TINYINT`, `SMALLINT`, `INT`, `BIGINT` | 1, 2, 4, and 8 bytes |
| Decimals | `FLOAT`, `DOUBLE`, `DECIMAL(p,s)` | Use `DECIMAL` for money, floats are approximate |
| Text | `STRING` | No length limit needed |
| Boolean | `BOOLEAN` | true, false, null |
| Date and time | `DATE`, `TIMESTAMP`, `TIMESTAMP_NTZ` | NTZ means no time zone |
| Binary | `BINARY` | Raw bytes |
| Complex | `ARRAY<T>`, `STRUCT<...>`, `MAP<K,V>` | Nested data inside one column |
| Semi-structured | `VARIANT` | Flexible JSON-like data without a fixed schema |

## 7.2 Every join type

Use these two small tables for all examples.

```
 customers: (1, Ana) (2, Budi) (3, Citra)
 orders:    (order 100, customer 1) (order 101, customer 1) (order 102, customer 4)
```

| Join | What it returns | Result for the example |
| --- | --- | --- |
| `INNER JOIN` | Only matching rows | Ana with order 100, Ana with order 101 |
| `LEFT JOIN` | All left rows, matching right rows or nulls | Ana (two rows), Budi (null order), Citra (null order) |
| `RIGHT JOIN` | All right rows, matching left rows or nulls | Ana (two rows), order 102 with null customer |
| `FULL OUTER JOIN` | All rows from both sides | The union of the left and right results |
| `CROSS JOIN` | Every left row paired with every right row | 3 x 3 = 9 rows |
| `LEFT SEMI JOIN` | Left rows that **have** a match, left columns only | Ana (once) |
| `LEFT ANTI JOIN` | Left rows that have **no** match | Budi, Citra |

```
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id;

-- Customers who never ordered:
SELECT * FROM customers c LEFT ANTI JOIN orders o ON c.id = o.customer_id;
```

## 7.3 Set operations

| Operator | Result |
| --- | --- |
| `UNION` | Rows from both queries, **duplicates removed** |
| `UNION ALL` | Rows from both queries, duplicates **kept** (faster) |
| `INTERSECT` | Only rows in both queries |
| `EXCEPT` | Rows in the first query but not the second |

Both queries need the same number of columns with compatible types. In PySpark, `union` keeps duplicates like `UNION ALL`, and `unionByName` matches columns by name.

## 7.4 Aggregations

- `WHERE` filters rows **before** grouping. `HAVING` filters groups **after** aggregation.
- `COUNT(*)` counts all rows. `COUNT(col)` skips nulls. `COUNT(DISTINCT col)` counts unique values.
- `collect_list(col)` gathers values into an array (duplicates kept). `collect_set(col)` removes duplicates.
- `approx_count_distinct(col)` is a fast approximate unique count for huge data.

**Multi-level totals:**

| Clause | Produces |
| --- | --- |
| `GROUP BY ROLLUP (a, b)` | Subtotals from detailed to grand total: (a,b), (a), () |
| `GROUP BY CUBE (a, b)` | Every combination: (a,b), (a), (b), () |
| `GROUP BY GROUPING SETS ((a), (b))` | Only the groupings you list |

```
SELECT product, city, SUM(sales) AS total
FROM sales
GROUP BY ROLLUP (product, city);
```

## 7.5 Window functions

A window function calculates across related rows **without collapsing them** like GROUP BY does.

```
function() OVER (PARTITION BY group_col ORDER BY sort_col [frame])
```

| Family | Functions | Purpose |
| --- | --- | --- |
| Ranking | `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE(n)` | Order rows within a group |
| Value | `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE` | Look at neighbor rows |
| Aggregate | `SUM`, `AVG`, `MIN`, `MAX`, `COUNT` over a window | Running totals, moving averages |

**Ranking with ties.** Scores 100, 90, 90, 80:

| Score | ROW\_NUMBER | RANK | DENSE\_RANK |
| --- | --- | --- | --- |
| 100 | 1 | 1 | 1 |
| 90 | 2 | 2 | 2 |
| 90 | 3 | 2 | 2 |
| 80 | 4 | 4 | 3 |

`ROW_NUMBER` never ties. `RANK` leaves gaps after ties. `DENSE_RANK` leaves no gaps.

```
-- Running total per customer
SELECT customer_id, order_date, amount,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_total,
       LAG(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS previous_amount
FROM orders;
```

## 7.6 Removing duplicates (four ways)

| Method | When |
| --- | --- |
| `SELECT DISTINCT *` | Rows are identical across all columns |
| `df.dropDuplicates()` or `dropDuplicates(['id'])` | PySpark. Keeps an arbitrary row per key |
| `ROW_NUMBER()` filtered to 1 | You choose *which* row to keep (for example the latest) |
| `QUALIFY` clause | Same as above, written in one step |

```
SELECT * FROM events
QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY updated_at DESC) = 1;
```

## 7.7 Nested data: structs, arrays, maps, JSON

**Struct (a record inside a column):** use dot notation.

```
SELECT customer.name, customer.address.city FROM orders_raw;
```

**Array (a list inside a column):**

| Function | Does |
| --- | --- |
| `explode(arr)` | One row per element. Drops rows with null or empty arrays |
| `explode_outer(arr)` | Same, but keeps rows with null or empty arrays |
| `posexplode(arr)` | Adds the position of each element |
| `size(arr)` | Number of elements |
| `array_contains(arr, x)` | True if x is present |
| `arr[0]` or `element_at(arr, 1)` | Get an element (`[ ]` starts at 0, `element_at` at 1) |

**Map (key-value pairs):** read with `m['key']`, list with `map_keys(m)` and `map_values(m)`.

**JSON stored as a string.** Databricks lets you reach inside with a colon.

```
SELECT raw:customer.name::STRING AS name,
       raw:items[0].sku          AS first_sku
FROM bronze_orders;

-- Convert a JSON string into a real struct:
SELECT from_json(raw, 'customer STRUCT<name STRING>, total DOUBLE') AS parsed FROM bronze_orders;
```

- `schema_of_json(sample)` suggests the schema string. `to_json(struct)` converts back to text.

**Higher-order functions** apply a small function (lambda) to each array element:

| Function | Example | Result for `[10, 20, 30]` |
| --- | --- | --- |
| `TRANSFORM` | `TRANSFORM(arr, x -> x + 1)` | `[11, 21, 31]` |
| `FILTER` | `FILTER(arr, x -> x > 15)` | `[20, 30]` |
| `EXISTS` | `EXISTS(arr, x -> x > 25)` | `true` |
| `FORALL` | `FORALL(arr, x -> x > 5)` | `true` |
| `AGGREGATE` (reduce) | `AGGREGATE(arr, 0, (acc, x) -> acc + x)` | `60` |

## 7.8 PIVOT and UNPIVOT

PIVOT turns row values into columns. UNPIVOT does the reverse.

```
SELECT * FROM (SELECT month, product, sales FROM coffee_sales)
PIVOT (SUM(sales) FOR product IN ('Latte', 'Mocha'));

-- Result: one row per month, with columns Latte and Mocha
```

## 7.9 Handling nulls

| Tool | Use |
| --- | --- |
| `col IS NULL`, `IS NOT NULL` | Test for null (never `= NULL`) |
| `COALESCE(a, b, c)` | First non-null value |
| `NULLIF(a, b)` | Returns null if a equals b (avoid divide by zero) |
| `IFNULL(a, b)` or `NVL(a, b)` | Replace null with a default |
| `df.na.drop()` and `df.na.fill(0)` | PySpark equivalents |

**Remember:** `NULL = NULL` is not true in SQL. Aggregates like `SUM` and `AVG` ignore nulls.

## 7.10 Common string and date functions

| Area | Functions |
| --- | --- |
| Text | `concat`, `substring`, `upper`, `lower`, `trim`, `replace`, `split`, `regexp_extract`, `regexp_replace`, `length` |
| Dates | `current_date`, `current_timestamp`, `to_date`, `to_timestamp`, `date_format`, `date_add`, `date_sub`, `datediff`, `date_trunc`, `year`, `month`, `dayofweek` |
| Casting | `CAST(x AS INT)`, `x::INT`, `try_cast(x AS INT)` (returns null instead of failing) |
| Conditions | `CASE WHEN ... THEN ... ELSE ... END`, `IF(cond, a, b)` |

## 7.11 User-defined functions (UDFs)

| Type | Speed | How you write it | Use when |
| --- | --- | --- | --- |
| Built-in function | Fastest | Already exists | **Always try first** |
| SQL UDF | Fast | `CREATE FUNCTION f(x INT) RETURNS INT RETURN x * 2` | Reusable SQL logic, governed in Unity Catalog |
| Python UDF | Slow (row by row, data moves between JVM and Python) | `@udf` decorator | Logic SQL cannot express |
| Pandas (vectorized) UDF | Faster than Python UDF (processes batches) | `@pandas_udf` | Python logic on large data |

## 7.12 Level up: examples, comparisons, and traps

**Worked example 1: top N per group.** "The 3 best-selling products in each city."

```
SELECT city, product, revenue
FROM (SELECT city, product, SUM(amount) AS revenue FROM sales GROUP BY city, product)
QUALIFY DENSE_RANK() OVER (PARTITION BY city ORDER BY revenue DESC) <= 3;
```

Use `DENSE_RANK` if ties should all appear, `ROW_NUMBER` if you want exactly 3 rows.

**Worked example 2: sessions (gaps and islands).** A new session starts when a user is inactive for more than 30 minutes.

```
WITH marked AS (
  SELECT user_id, event_time,
         CASE WHEN event_time - LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time)
                   > INTERVAL 30 MINUTES
                OR LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time) IS NULL
              THEN 1 ELSE 0 END AS new_session
  FROM clicks
)
SELECT user_id, event_time,
       SUM(new_session) OVER (PARTITION BY user_id ORDER BY event_time) AS session_no
FROM marked;
```

The trick: mark the first row of each island with 1, then a running sum numbers the islands.

**Worked example 3: month-over-month growth.**

```
SELECT month, revenue,
       ROUND(100 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 1) AS growth_pct
FROM monthly_revenue;
```

`NULLIF` avoids dividing by zero.

**Comparison: GROUP BY vs window function vs QUALIFY.**

| Need | Tool | Rows returned |
| --- | --- | --- |
| One row per group (a total) | `GROUP BY` | One per group |
| A value per row computed over a group (running total, rank) | Window function | Every row |
| Keep only some rows based on a window value | `QUALIFY` | Filtered rows |

**Comparison: the same transformation in SQL and PySpark.**

| SQL | PySpark |
| --- | --- |
| `SELECT a, b FROM t` | `df.select('a', 'b')` |
| `WHERE x > 5` | `.filter(F.col('x') > 5)` |
| `GROUP BY a` + `SUM(b)` | `.groupBy('a').agg(F.sum('b'))` |
| `CASE WHEN x > 5 THEN 'hi' ELSE 'lo' END` | `F.when(F.col('x') > 5, 'hi').otherwise('lo')` |
| `ROW_NUMBER() OVER (PARTITION BY a ORDER BY b)` | `F.row_number().over(Window.partitionBy('a').orderBy('b'))` |
| `LEFT ANTI JOIN` | `df1.join(df2, 'id', 'left_anti')` |
| `explode(items)` | `F.explode('items')` |

**Common traps:**

- In a window with `ORDER BY`, the default frame ends at the **current row**, so `LAST_VALUE` returns the current row's value. Add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` to get the true last value.
- `COUNT(col)` and `COUNT(*)` differ whenever `col` has nulls.
- `UNION` matches columns by **position**, not by name. Use `unionByName` in PySpark if column order may differ.
- `WHERE col <> 'x'` silently drops rows where `col` is null.

**Drill questions:**

1. *You need the latest order per customer but rows may tie on timestamp. ROW_NUMBER or RANK?* `ROW_NUMBER`, which guarantees exactly one row.
2. *`LAST_VALUE(price) OVER (PARTITION BY id ORDER BY day)` returns each row's own price. Why?* The default frame ends at the current row.
3. *Which clause filters on a window function result without a subquery?* `QUALIFY`.
4. *`WHERE status <> 'cancelled'` returned fewer rows than expected. Why?* Rows with null status are excluded too.

## Takeaway notes: Chapter 7

- Know all seven join types. Semi returns left rows that match, anti returns left rows that do not.
- `UNION` removes duplicates, `UNION ALL` does not.
- `WHERE` before grouping, `HAVING` after.
- Window functions keep every row. `ROW_NUMBER` + `QUALIFY` is the standard dedupe pattern.
- `explode` drops empty arrays, `explode_outer` keeps them.
- Colon syntax (`raw:a.b`) reads JSON strings. `from_json` converts them to structs.
- Higher-order functions: TRANSFORM, FILTER, EXISTS, FORALL, AGGREGATE.
- Prefer built-in functions over UDFs. Pandas UDFs beat plain Python UDFs.

## Self-test: Chapter 7

1. *Find customers with no orders.* `LEFT ANTI JOIN`.
2. *Ranks for scores 100, 90, 90, 80 using RANK?* 1, 2, 2, 4.
3. *Keep the newest row per id.* `ROW_NUMBER() OVER (PARTITION BY id ORDER BY updated_at DESC) = 1`, or `QUALIFY`.
4. *Which function keeps a row whose array is empty?* `explode_outer`.
5. *Why avoid Python UDFs?* They run row by row outside Spark's optimizer and are slow.

---

← Previous: [Chapter 6: Delta Lake deep dive](ch06-delta-lake.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 8: Data ingestion and Structured Streaming](ch08-ingestion-and-streaming.md) →
