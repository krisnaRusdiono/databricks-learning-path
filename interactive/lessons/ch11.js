// Lesson for level-2-associate/ch11-unity-catalog-and-security.md.
// Exam: Section 7, Governance and Security (15%).
LESSONS.push({
  id: 'ch11',
  title: 'Ch 11: Unity Catalog and security',
  intro: 'Governance: the object model, identities, privileges and inheritance, the DENY question, row filters and column masks, storage access, lineage and audit, sharing, federation and workspace permissions.',
  missions: [
    {type: 'reveal', title: 'What Unity Catalog gives you', hint: 'Five jobs, one layer. Open each.',
     cards: [
      {label: '1', title: 'Access control', rows: {'What': 'One place to say who can see or change what, across workspaces.'}},
      {label: '2', title: 'Auditing', rows: {'What': 'A record of who accessed what and when: system.access.audit, or JSON audit logs delivered to your bucket.'}},
      {label: '3', title: 'Lineage', rows: {'What': 'Automatic, down to the column. Impact analysis: what breaks if I change this column?'}},
      {label: '4', title: 'Discovery', rows: {'What': 'Catalog Explorer, search, comments on tables and columns, tags such as pii = true.'}},
      {label: '5', title: 'Sharing', rows: {'What': 'Delta Sharing across workspaces, organisations and platforms; Lakehouse Federation to query others in place.'}}],
     explain: `<pre><code>METASTORE (one per region)
 +-- storage credentials, external locations, connections, shares, recipients
 +-- CATALOG (per environment or domain)
      +-- SCHEMA (per project or team)
           +-- tables, views, volumes, functions, models</code></pre>
      <p>Identities: <b>users</b> (people), <b>groups</b> (grant to these), <b>service principals</b> (automation). Managed at the account level, assigned to workspaces.</p>`},

    {type: 'mcq', title: 'Privileges and the three-part rule', hint: 'The most tested governance idea.',
     items: [
      {q: 'An analyst has SELECT on sales.gold.orders but gets "permission denied". Most likely missing?', o: ['MODIFY', 'USE CATALOG on sales or USE SCHEMA on sales.gold', 'BROWSE', 'Ownership'], a: 1, why: 'Reading needs USE CATALOG + USE SCHEMA + SELECT.'},
      {q: 'Every current AND future Gold table must be readable by analysts. Where do you grant SELECT?', o: ['On each table', 'On the schema sales.gold', 'On the metastore', 'On the workspace'], a: 1, why: 'Privileges inherit downward to existing and future objects.'},
      {q: 'Insert, update, delete and merge into a table.', o: ['SELECT', 'MODIFY', 'EXECUTE', 'WRITE VOLUME'], a: 1, why: 'EXECUTE runs functions and models; READ/WRITE VOLUME handle files.'},
      {q: 'Let people see that tables exist (metadata) without reading data.', o: ['BROWSE', 'SELECT', 'USE SCHEMA', 'ALL PRIVILEGES'], a: 0, why: 'Helps discovery without exposing data.'},
      {q: 'Best practice: grant privileges to…', o: ['Individual users', 'Groups (and service principals for automation)', 'Everyone', 'Owners only'], a: 1, why: 'Access follows team membership.'},
      {q: 'The owner of a key table leaves the company. Prevention?', o: ['Nothing', 'Make a group or service principal the owner (ALTER TABLE t OWNER TO ...)', 'VACUUM', 'Recreate the table'], a: 1, why: 'Owners have all privileges and can grant them.'}],
     explain: `<pre><code>GRANT USE CATALOG ON CATALOG sales TO \`analysts\`;
GRANT USE SCHEMA  ON SCHEMA  sales.gold TO \`analysts\`;
GRANT SELECT      ON SCHEMA  sales.gold TO \`analysts\`;   -- all current and future tables
REVOKE SELECT ON TABLE sales.gold.salaries FROM \`analysts\`;
SHOW GRANTS ON SCHEMA sales.gold;</code></pre>
      <p>Privileges: USE CATALOG, USE SCHEMA, SELECT, MODIFY, CREATE TABLE/VOLUME/FUNCTION, CREATE SCHEMA, READ/WRITE VOLUME, EXECUTE, BROWSE, ALL PRIVILEGES.</p>`},

    {type: 'mcq', title: 'The DENY question', hint: 'The 2026 exam guide lists GRANT, REVOKE and DENY. Here is how they really work.',
     items: [
      {q: 'Can you run <code>DENY SELECT ON TABLE sales.gold.orders TO interns</code> on a Unity Catalog table?', o: ['Yes', 'No: the SQL DENY statement works only on the legacy hive_metastore', 'Only as an admin', 'Only on views'], a: 1, why: 'In Unity Catalog you simply do not grant, or you REVOKE.'},
      {q: 'Interns inherit SELECT from a catalog grant to a bigger group, and you must stop it for one table. Realistic fix?', o: ['DENY on the table', 'Restructure grants: grant to narrower groups or move the table, since UC grants cannot be overridden by SQL DENY', 'VACUUM', 'A temp view'], a: 1, why: 'Design grants top-down with groups.'},
      {q: 'What is an ABAC DENY policy?', o: ['A Beta, tag-based Unity Catalog policy that explicitly denies a privilege and always wins over grants', 'The same as REVOKE', 'A hive_metastore feature', 'A cluster setting'], a: 0, why: 'Narrow in scope today; check the docs.'},
      {q: 'Only finance_team may see full credit card numbers; everyone else sees a masked value. Best answer?', o: ['A separate table per group', 'A column mask function using is_account_group_member(\'finance_team\')', 'DENY on the column', 'IAM roles on the column'], a: 1, why: 'This mirrors an official sample question: DENY is the trap answer.'}],
     explain: `<p><b>DENY in practice:</b> SQL DENY exists only for hive_metastore. Unity Catalog access is granted or not granted; REVOKE removes a grant. ABAC DENY policies (Beta) are the only UC deny mechanism. To hide data from some users, use column masks, row filters or dynamic views, not DENY.</p>`},

    {type: 'mcq', title: 'Rows and columns', hint: 'Fine-grained access control.',
     items: [
      {q: 'Hide emails from everyone except the support group, on the table itself.', o: ['Row filter', 'Column mask', 'Dynamic view', 'Separate table'], a: 1, why: 'ALTER TABLE ... ALTER COLUMN email SET MASK fn.'},
      {q: 'Members of region_EU see only EU rows; admins see all.', o: ['Row filter', 'Column mask', 'GRANT SELECT', 'BROWSE'], a: 0, why: 'ALTER TABLE ... SET ROW FILTER fn ON (region).'},
      {q: 'Which function checks group membership inside a filter or mask?', o: ['current_group()', 'is_account_group_member()', 'has_role()', 'user_in()'], a: 1, why: 'current_user() returns the user.'},
      {q: 'A new table is read directly by many tools. Row filter or dynamic view?', o: ['Dynamic view', 'Row filter: it applies wherever the table is read', 'Neither', 'A temp view'], a: 1, why: 'A dynamic view protects only readers who go through the view (and they must not have base-table access).'},
      {q: 'Mask every column tagged pii across hundreds of tables without attaching functions one by one.', o: ['ABAC policies (attribute-based, by tags)', 'One dynamic view per table', 'DENY', 'VACUUM'], a: 0, why: 'On the 2026 outline: understand UC ABAC policies for central row filtering and column masking.'}],
     explain: `<pre><code>CREATE FUNCTION sales.gold.mask_email(email STRING)
RETURN CASE WHEN is_account_group_member('support') THEN email
            ELSE concat('***@', split(email, '@')[1]) END;
ALTER TABLE sales.gold.customers ALTER COLUMN email SET MASK sales.gold.mask_email;

CREATE FUNCTION sales.gold.region_filter(region STRING)
RETURN is_account_group_member('admins') OR is_account_group_member(concat('region_', region));
ALTER TABLE sales.gold.orders SET ROW FILTER sales.gold.region_filter ON (region);</code></pre>`},

    {type: 'mcq', title: 'Storage, lineage, audit', hint: 'Reaching your bucket and proving who did what.',
     items: [
      {q: 'Which two objects connect Unity Catalog to your cloud bucket?', o: ['A storage credential and an external location', 'A widget and a volume', 'A cluster and a policy', 'A share and a recipient'], a: 0, why: 'Credential (IAM role, managed identity, service account) + path = external location. External tables and volumes live inside one.'},
      {q: 'Managed storage can be set at metastore, catalog and schema. Which wins?', o: ['Metastore', 'Catalog', 'The most specific: schema', 'Random'], a: 2, why: 'Schema, then catalog, then metastore.'},
      {q: 'Turn an external Delta table into a managed one.', o: ['ALTER TABLE t SET MANAGED', 'DROP TABLE', 'VACUUM', 'CONVERT TO DELTA'], a: 0, why: 'Check docs for requirements. Managed to external: create an external copy (CTAS with LOCATION or deep clone) and switch readers.'},
      {q: 'Audit logs delivered to your own bucket arrive as…', o: ['Parquet, weekly', 'JSON files, typically within about 15 minutes, and files can be overwritten', 'CSV, real time', 'Delta tables only'], a: 1, why: 'Mirrors an official sample question. Ingest them with Auto Loader and a checkpoint.'},
      {q: 'Billing usage, audit events, job runs and lineage, queryable with SQL, live in…', o: ['The system catalog (system tables)', 'hive_metastore', 'Workspace files', 'A volume'], a: 0, why: 'information_schema lists tables, columns and privileges per catalog.'}],
     explain: `<pre><code>Storage credential (role) + path 's3://bucket/raw/' = EXTERNAL LOCATION
GRANT READ FILES ON EXTERNAL LOCATION raw_data TO \`engineers\`;</code></pre>
      <p>Lineage is captured automatically from queries and jobs, down to columns. Comments and tags make data discoverable.</p>`},

    {type: 'mcq', title: 'Sharing and workspace permissions', hint: 'Out, in, and the non-data objects.',
     items: [
      {q: 'Share live tables with a partner on another Databricks account, without copying.', o: ['Delta Sharing (Databricks-to-Databricks)', 'Lakehouse Federation', 'DEEP CLONE', 'Email a CSV'], a: 0, why: 'Provider creates a share and a recipient. Open sharing serves non-Databricks clients with a credential file.'},
      {q: 'Query a MySQL database in place from Databricks.', o: ['Delta Sharing', 'Lakehouse Federation: a connection plus a foreign catalog', 'Auto Loader', 'Clean rooms'], a: 1, why: 'Sharing goes out; federation reaches in.'},
      {q: 'Combine data with a partner without either side seeing the other\'s raw rows.', o: ['Clean rooms', 'Open sharing', 'A view', 'Federation'], a: 0, why: 'Privacy-focused collaboration.'},
      {q: 'Analysts have SELECT on Gold but cannot run any query. What else do they need?', o: ['MODIFY', 'Can use on a SQL warehouse (a workspace permission)', 'Ownership', 'BROWSE'], a: 1, why: 'Workspace permissions are separate from Unity Catalog data permissions.'},
      {q: 'Highest permission level on a notebook?', o: ['Can read', 'Can run', 'Can edit', 'Can manage'], a: 3, why: 'Clusters: Can attach to, Can restart, Can manage. Warehouses: Can use, Can monitor, Can manage.'}],
     explain: `<p>Delta Sharing (D2D and open), Lakehouse Federation (connection + foreign catalog), clean rooms. Workspace permissions for notebooks, clusters, jobs, warehouses and secret scopes are separate from UC. Company controls: SSO, SCIM provisioning, IP access lists, private networking.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Governance in Free Edition (you are the admin, so test masks against your own user).',
     tasks: [
      {title: 'Look at grants', how: '<pre><code>%sql\nSHOW GRANTS ON SCHEMA workspace.default;\nSELECT current_user(), is_account_group_member(\'admins\');</code></pre>'},
      {title: 'Add a column mask', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.crm AS\nSELECT * FROM VALUES (\'ana@mail.com\', \'APAC\'), (\'ben@mail.com\', \'EU\') AS t(email, region);\nCREATE OR REPLACE FUNCTION workspace.default.mask_email(email STRING)\nRETURN CASE WHEN is_account_group_member(\'support\') THEN email ELSE concat(\'***@\', split(email, \'@\')[1]) END;\nALTER TABLE workspace.default.crm ALTER COLUMN email SET MASK workspace.default.mask_email;\nSELECT * FROM workspace.default.crm;</code></pre>You are not in support, so you see masked emails.'},
      {title: 'Add a row filter', how: '<pre><code>%sql\nCREATE OR REPLACE FUNCTION workspace.default.apac_only(region STRING)\nRETURN is_account_group_member(\'global_staff\') OR region = \'APAC\';\nALTER TABLE workspace.default.crm SET ROW FILTER workspace.default.apac_only ON (region);\nSELECT * FROM workspace.default.crm;</code></pre>Only the APAC row remains.'},
      {title: 'Remove them', how: '<pre><code>%sql\nALTER TABLE workspace.default.crm DROP ROW FILTER;\nALTER TABLE workspace.default.crm ALTER COLUMN email DROP MASK;</code></pre>'},
      {title: 'Explore lineage and system tables', how: 'Open the people table from Chapter 5 in Catalog → Lineage. Then try <code>SELECT * FROM system.information_schema.tables LIMIT 20</code>.'},
      {title: 'Tag and comment', how: '<pre><code>%sql\nCOMMENT ON TABLE workspace.default.crm IS \'Demo CRM for masking\';\nALTER TABLE workspace.default.crm ALTER COLUMN email SET TAGS (\'pii\' = \'true\');</code></pre>'}],
     explain: `<p>You applied a column mask and a row filter on a real table, inspected grants, lineage and metadata, and tagged PII.</p>`}
  ],
  summary: `
    <h3>What and how</h3>
    <p>Unity Catalog: access control, audit, lineage, discovery, sharing. Metastore (per region) → catalog → schema → tables, views, volumes, functions, models; plus credentials, external locations, connections, shares, recipients. Users, groups (grant to these), service principals (automation).</p>
    <h3>Privileges</h3>
    <p>USE CATALOG + USE SCHEMA + SELECT to read. MODIFY, CREATE …, READ/WRITE VOLUME, EXECUTE, BROWSE, ALL PRIVILEGES. Inheritance downward to current and future objects. Owners have everything; prefer group or service-principal owners. SQL DENY only on hive_metastore; UC uses REVOKE; ABAC DENY policies (Beta) are the exception.</p>
    <h3>Fine-grained</h3>
    <p>Dynamic views (older), row filters and column masks on the table (most new work), ABAC policies by tags at scale. is_account_group_member() and current_user().</p>
    <h3>Storage, audit, sharing</h3>
    <p>Storage credential + external location; managed storage at schema/catalog/metastore (most specific wins); ALTER TABLE SET MANAGED to convert external to managed. Lineage to the column, system tables, information_schema, audit logs as JSON (about 15 min, may be overwritten). Delta Sharing (D2D, open), Lakehouse Federation, clean rooms. Workspace permissions are separate: notebooks, clusters, jobs, warehouses, secret scopes.</p>`
});
