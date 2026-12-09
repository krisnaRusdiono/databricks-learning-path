# Chapter 11: Unity Catalog, security, and sharing

> **Level:** Level 2: Associate  
> **Time:** 5 h  
> **Before this:** ch05
>
> **You will be able to:**
> - Use the three-level namespace and grants
> - Apply row filters and column masks
> - Share data with Delta Sharing

## 11.1 What Unity Catalog does

Unity Catalog (UC) is Databricks' single governance layer for data and AI assets. It gives you:

- **Access control:** one place to say who can see or change what.
- **Auditing:** a record of who accessed what and when.
- **Lineage:** automatic tracking of where data came from and where it flows (down to column level).
- **Discovery:** search, descriptions, and tags so people can find trusted data.
- **Sharing:** share data across workspaces, organizations, and platforms.

## 11.2 The object model

```
  METASTORE (one per region)
   +-- Storage credentials, External locations, Connections, Shares, Recipients
   +-- CATALOG  (often one per environment or business domain)
        +-- SCHEMA  (often one per project or team)
             +-- Tables     (managed, external, foreign, streaming)
             +-- Views      (standard, materialized)
             +-- Volumes    (managed, external)
             +-- Functions  (SQL or Python UDFs)
             +-- Models     (registered ML models)
```

## 11.3 Who gets permissions: identities

| Identity | What it is | Use for |
| --- | --- | --- |
| User | A person, identified by email | Interactive work |
| Group | A named set of users (and other groups) | **Granting permissions** (best practice) |
| Service principal | A non-human identity | Automation: jobs, CI/CD, applications |

Identities are managed at the **account level** and then assigned to workspaces. Always grant to groups, not individuals, so access follows team membership.

## 11.4 Privileges you must know

| Privilege | Applies to | Allows |
| --- | --- | --- |
| `USE CATALOG` | Catalog | Enter the catalog (needed to reach anything inside it) |
| `USE SCHEMA` | Schema | Enter the schema |
| `SELECT` | Table, view | Read data |
| `MODIFY` | Table | Insert, update, delete, merge |
| `CREATE TABLE`, `CREATE VOLUME`, `CREATE FUNCTION` | Schema | Create those objects |
| `CREATE SCHEMA` | Catalog | Create schemas |
| `READ VOLUME`, `WRITE VOLUME` | Volume | Read or write files |
| `EXECUTE` | Function, model | Run it |
| `BROWSE` | Catalog and below | See that objects exist (metadata) without reading data |
| `ALL PRIVILEGES` | Any | Every privilege at that level |

**DENY in Unity Catalog.** You cannot `DENY` a privilege on Unity Catalog objects with SQL: the `DENY` statement works only on the legacy `hive_metastore`. In Unity Catalog, access is granted or not granted, and `REVOKE` removes a grant. The exception is **ABAC DENY policies** (Beta): tag-based policies that explicitly deny a privilege and always win over grants. Today they cover only a narrow set of privileges, so check the docs. The 2026 exam guide lists GRANT, REVOKE and DENY; expect DENY questions to test exactly this distinction.

## 11.5 Granting, revoking, inheritance, and ownership

```
GRANT USE CATALOG ON CATALOG sales TO `analysts`;
GRANT USE SCHEMA  ON SCHEMA  sales.reporting TO `analysts`;
GRANT SELECT      ON TABLE   sales.reporting.daily_revenue TO `analysts`;

REVOKE SELECT ON TABLE sales.reporting.daily_revenue FROM `analysts`;
SHOW GRANTS ON TABLE sales.reporting.daily_revenue;
```

**Inheritance:** a privilege granted on a catalog applies to every schema and table inside it, now and in the future. `GRANT SELECT ON SCHEMA sales.reporting TO analysts` gives read access to every table in that schema.

**The three-part rule.** To read a table you need all of:

1. `USE CATALOG` on its catalog
2. `USE SCHEMA` on its schema
3. `SELECT` on the table (or inherited from the schema or catalog)

**Ownership:** every object has an owner who has all privileges on it and can grant them to others. Transfer it with `ALTER TABLE t OWNER TO new_owner`. Prefer groups or service principals as owners, so objects are not stuck when a person leaves.

## 11.6 Fine-grained access control

Sometimes users may see a table but not every row or column. UC offers three tools.

| Tool | How it works | Best for |
| --- | --- | --- |
| Dynamic view | A view with `CASE` logic using functions like `is_account_group_member()` or `current_user()` | Older approach, works everywhere |
| Row filter | A function attached to a table that decides which rows each user sees | Region or department based access |
| Column mask | A function attached to a column that hides or transforms values | Emails, salaries, national IDs |

```
-- Column mask: only admins see real emails
CREATE FUNCTION main.security.mask_email(email STRING)
RETURN CASE WHEN is_account_group_member('admins') THEN email ELSE '*****' END;

ALTER TABLE sales.crm.customers ALTER COLUMN email SET MASK main.security.mask_email;

-- Row filter: global staff see all rows, others only their region
CREATE FUNCTION main.security.region_filter(region STRING)
RETURN is_account_group_member('global_staff') OR region = 'APAC';

ALTER TABLE sales.crm.orders SET ROW FILTER main.security.region_filter ON (region);
```

## 11.7 Reaching your own cloud storage safely

To use files or tables in your own cloud bucket, Unity Catalog needs two objects:

| Object | What it is |
| --- | --- |
| Storage credential | A cloud identity (an IAM role, managed identity, or service account) that UC uses to access storage |
| External location | A storage path **plus** the credential that opens it. You grant privileges on the location |

```
  Storage credential (role)  +  path 's3://bucket/raw/'  =  EXTERNAL LOCATION
        |
        +--> GRANT READ FILES ON EXTERNAL LOCATION raw_data TO `engineers`
```

External tables and external volumes must sit inside an external location.

**Converting between managed and external** (a 2026 exam objective): `ALTER TABLE t SET MANAGED` converts an external Delta table into a managed one (check the docs for current status and requirements). To go the other way, create an external table at a location from the managed one, for example with `CREATE TABLE ... LOCATION ... AS SELECT` or a deep clone, then switch readers over.

**Managed storage locations** can be set at three levels, and the most specific wins: schema, then catalog, then metastore.

## 11.8 Lineage, audit, and system tables

- **Lineage** is captured automatically from queries and jobs, down to the column. Use it for impact analysis (what breaks if I change this column?) and compliance.
- **System tables** live in the `system` catalog and expose audit logs, billing usage, compute activity, lineage, and job runs, all queryable with SQL.
- **`information_schema`** in each catalog lists its tables, columns, and privileges.
- **Audit log delivery:** besides the `system.access.audit` table, audit logs can be delivered to your own storage bucket as **JSON** files, typically within about 15 minutes. Files can be overwritten by later deliveries, so ingest them with Auto Loader and a checkpoint rather than assuming immutability.

## 11.9 Discovery and documentation

- **Catalog Explorer** (the Catalog tab) to browse, search, preview data, and see lineage.
- **Comments** on tables and columns, and **tags** for classification (for example `pii = true`).
- Good descriptions are governance, not decoration.

## 11.10 Sharing and federation

| Feature | What it does | Notes |
| --- | --- | --- |
| Delta Sharing | Open protocol to share live data with others without copying | Provider creates a **share** and a **recipient** |
| Databricks-to-Databricks sharing | Delta Sharing between Unity Catalog workspaces | Easiest, no tokens |
| Open sharing | Share with any platform that speaks the protocol (Python, Power BI, Spark...) | Recipient uses a credential file or token |
| Lakehouse Federation | Query external databases (PostgreSQL, MySQL, Snowflake, SQL Server...) in place | Creates a **foreign catalog** through a **connection** |
| Clean rooms | Collaborate on combined data with partners without exposing raw data | Privacy-focused |

## 11.11 Workspace-level permissions (separate from UC)

Objects that are not data (notebooks, clusters, jobs) use their own permission levels.

| Object | Permission levels (low to high) |
| --- | --- |
| Notebook | Can read, Can run, Can edit, Can manage |
| Cluster | Can attach to, Can restart, Can manage |
| Job | Can view, Can manage run, Is owner, Can manage |
| SQL warehouse | Can use, Can monitor, Can manage |
| Secret scope | Read, Write, Manage |

Company-level controls include single sign-on, SCIM user provisioning, IP access lists, and private networking.

## 11.12 Level up: examples, comparisons, and traps

**Worked example: onboarding an analyst team.** The `analysts` group must read all Gold tables in `sales`, but nothing in Bronze or Silver, and must not see customer emails.

```
-- 1. Let them reach the catalog and the gold schema
GRANT USE CATALOG ON CATALOG sales TO `analysts`;
GRANT USE SCHEMA  ON SCHEMA  sales.gold TO `analysts`;

-- 2. Read every current and future table in gold (inheritance)
GRANT SELECT ON SCHEMA sales.gold TO `analysts`;

-- 3. Mask emails for everyone outside the support group
CREATE OR REPLACE FUNCTION sales.gold.mask_email(email STRING)
RETURN CASE WHEN is_account_group_member('support') THEN email
            ELSE concat('***@', split(email, '@')[1]) END;

ALTER TABLE sales.gold.customers ALTER COLUMN email SET MASK sales.gold.mask_email;

-- 4. Let them run queries on a warehouse (workspace-level permission, set in the UI)
--    SQL warehouse -> Permissions -> analysts: Can use

-- 5. Check
SHOW GRANTS ON SCHEMA sales.gold;
```

Notice: no grants on `sales.bronze` or `sales.silver`, so they are invisible to analysts. Every grant goes to a **group**, never to a person.

**Worked example: a row filter by region.**

```
CREATE OR REPLACE FUNCTION sales.gold.region_filter(region STRING)
RETURN is_account_group_member('admins') OR is_account_group_member(concat('region_', region));

ALTER TABLE sales.gold.orders SET ROW FILTER sales.gold.region_filter ON (region);
```

A member of `region_EU` now sees only EU rows; admins see everything.

**Comparison: three ways to restrict data.**

| | Dynamic view | Row filter and column mask | Separate tables per audience |
| --- | --- | --- | --- |
| Where the rule lives | In a view definition | On the table itself | In the pipeline that splits the data |
| Users query | The view (must not get access to the base table) | The table directly | Their own table |
| Applies everywhere the table is read | No, only through the view | Yes | Yes |
| Maintenance | One view per audience | One function, reusable | More pipelines and storage |
| Best for | Older setups, complex reshaping | Most new work | Hard isolation or legal separation |

At scale, **ABAC** (attribute-based access control) applies policies by **tags** (for example, mask every column tagged `pii`) instead of attaching functions table by table. Treat it as the direction of travel and check its current status in the docs.

**Common traps:**

- `SELECT` on a table is useless without `USE CATALOG` and `USE SCHEMA` on its parents.
- `ALL PRIVILEGES` does not include `MANAGE` or ownership-style rights to grant to others; read the docs before relying on it.
- Owners can always read and change their objects. A table owned by a person becomes a problem when they leave; transfer ownership to a group.
- Granting `SELECT` on a catalog applies to **all current and future** tables in it. Great for convenience, risky for sensitive catalogs.
- Workspace permissions (who can use a warehouse or edit a job) are separate from data permissions in Unity Catalog. Users often need both.

**Drill questions:**

1. *An analyst has `SELECT` on `sales.gold.orders` but gets "permission denied". Most likely missing?* `USE CATALOG` on `sales` or `USE SCHEMA` on `sales.gold`.
2. *You want every new Gold table readable by analysts automatically. Where do you grant `SELECT`?* On the schema `sales.gold`.
3. *Which function checks group membership inside a mask or filter?* `is_account_group_member()`.
4. *Row filter or dynamic view, for a new table that many tools read directly?* Row filter, because it applies wherever the table is read.

## Takeaway notes: Chapter 11

- UC = access control + audit + lineage + discovery + sharing, for the whole account.
- Hierarchy: metastore, catalog, schema, objects. Names are `catalog.schema.object`.
- Reading a table needs `USE CATALOG` + `USE SCHEMA` + `SELECT`.
- Privileges inherit downward. SQL DENY works only on `hive_metastore`; in UC you REVOKE, and ABAC DENY policies (Beta) are the only deny mechanism.
- Grant to groups. Use service principals for automation.
- Row filters and column masks give row and column level security. Dynamic views are the older equivalent.
- External access: storage credential + external location.
- Delta Sharing shares out. Federation queries external systems in. Workspace objects have separate permission levels.

## Self-test: Chapter 11

1. *A user has SELECT on a table but gets a permission error. Why?* Likely missing `USE CATALOG` or `USE SCHEMA`.
2. *You grant SELECT on a schema. Which tables are readable?* All tables in it, including ones created later.
3. *How do you hide email addresses from most users but not admins?* A column mask function.
4. *What two objects connect UC to a cloud bucket?* A storage credential and an external location.
5. *Which feature lets you query a PostgreSQL database without copying data?* Lakehouse Federation.

---

← Previous: [Chapter 10: Jobs, orchestration, and deployment](ch10-jobs-and-deployment.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 12: Databricks SQL, dashboards, performance, and cost](ch12-sql-dashboards-performance-cost.md) →
