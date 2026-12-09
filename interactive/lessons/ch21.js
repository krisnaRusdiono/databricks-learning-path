// Lesson for level-4-advanced/ch21-governance-at-scale.md.
LESSONS.push({
  id: 'ch21',
  title: 'Ch 21: Governance at scale',
  intro: 'Governing many teams at once: catalog layouts, a group model where humans read and service principals write, MANAGE and BROWSE for delegation, tags and ABAC policies, workspace-catalog binding, audit and lineage queries, and sharing.',
  missions: [
    {type: 'mcq', title: 'Pick the catalog layout', hint: 'Which layout fits the company?',
     options: ['By environment (dev, staging, prod)', 'By domain (sales, finance, marketing)', 'By environment and domain (prod_sales, dev_sales…)', 'By layer (bronze, silver, gold)'],
     items: [
      {q: 'A small team with one domain wants dev and prod kept apart.', a: 0, why: 'Schemas bronze, silver, gold inside each.'},
      {q: 'Data mesh: every domain team owns its data end to end.', a: 1, why: 'Clear ownership per catalog.'},
      {q: 'A large company with many domains and strict prod isolation. The most common choice.', a: 2, why: 'One owner group per catalog; prod catalogs can be bound to the prod workspace.'},
      {q: 'A central platform team runs all ingestion and refinement for everyone.', a: 3, why: 'Schemas per domain inside each layer catalog.'}],
     explain: `<p><b>Rules that age well:</b> one owner group per catalog, names that say what is inside, and a separate catalog for anything sensitive (for example <code>prod_hr</code>).</p>`},

    {type: 'tf', title: 'The group model', hint: 'Who gets what?',
     items: [
      {q: 'In prod, humans get read access; writes happen through jobs running as service principals.', a: true, why: 'Nobody edits prod tables by hand.'},
      {q: 'Granting to individual users is fine as long as you document it.', a: false, why: 'Grant to groups; manage membership in the identity provider (synced with SCIM).'},
      {q: 'A person should own each catalog so someone is accountable.', a: false, why: 'Make a group the owner; people leave, groups stay.'},
      {q: 'Account groups are usually synced from Entra ID or Okta via SCIM.', a: true, why: 'One source of truth for membership.'},
      {q: 'The service principal that runs prod jobs can own the prod tables it writes.', a: true, why: 'For example sp-sales-prod owns prod_sales tables.'}],
     explain: `<pre><code>data-platform-admins  -&gt; metastore and catalog admin rights
sales-engineers       -&gt; USE, SELECT, MODIFY, CREATE TABLE on prod_sales.* via jobs
sales-analysts        -&gt; USE + SELECT on prod_sales.gold
finance-analysts      -&gt; USE + SELECT on prod_finance.gold
pii-readers           -&gt; unmasked access to tagged PII columns
sp-sales-prod         -&gt; runs prod jobs; owns prod_sales tables</code></pre>`},

    {type: 'mcq', title: 'Delegation privileges', hint: 'Which privilege?',
     options: ['MANAGE', 'BROWSE', 'CREATE SCHEMA', 'EXTERNAL USE SCHEMA'],
     items: [
      {q: 'A team lead must grant and revoke access on their schema without owning it or becoming metastore admin.', a: 0, why: 'MANAGE also allows drop and rename.'},
      {q: 'Everyone should find datasets in Catalog Explorer and request access, without reading data.', a: 1, why: 'Metadata only: discovery.'},
      {q: 'An external engine must read tables through Unity Catalog\'s APIs with credential vending.', a: 3, why: 'For engines outside Databricks.'},
      {q: 'A team may add new schemas inside its catalog.', a: 2, why: 'CREATE privileges create child objects.'}],
     explain: `<p><code>MANAGE</code> delegates administration; <code>BROWSE</code> enables discovery without data access.</p>`},

    {type: 'mcq', title: 'Tags and ABAC', hint: 'Scaling protection to hundreds of tables.',
     items: [
      {q: 'You protect 500 tables with email columns. Why tag-based policies instead of per-table masks?', o: ['They are faster', 'One policy covers every tagged column, including tables created later', 'Masks do not work on email', 'Required by Delta'], a: 1, why: 'Per-table masks are easy to forget on table 501.'},
      {q: 'Tag a column as PII.', o: ['COMMENT ON COLUMN', "ALTER TABLE t ALTER COLUMN email SET TAGS ('pii' = 'email')", 'GRANT PII', 'A row filter'], a: 1, why: 'Data classification can suggest tags automatically.'},
      {q: 'A new table appears with a tagged email column. What do you have to do?', o: ['Attach a mask to it', 'Nothing: the policy applies wherever the tag is', 'Re-create the policy', 'Restart the warehouse'], a: 1, why: 'That is the point of ABAC.'},
      {q: 'Per-table masks and filters are still fine when…', o: ['Never', 'There are only a few tables', 'Tables are external', 'Tables are streaming'], a: 1, why: 'Simple for a handful; ABAC for scale.'}],
     explain: `<ol><li>Tag sensitive data.</li><li>Write one policy per rule: "for columns tagged pii, apply mask X, except for group pii-readers".</li><li>New tables are covered as soon as their columns are tagged.</li></ol>`},

    {type: 'mcq', title: 'Isolation, audit and lineage', hint: 'Which tool or system table?',
     items: [
      {q: 'prod_finance must be unusable from the dev workspace, even for users with grants.', o: ['A DENY grant', 'Workspace-catalog binding', 'A row filter', 'A cluster policy'], a: 1, why: 'The catalog is usable only from chosen workspaces.'},
      {q: 'HR managed data must sit in its own storage account.', o: ['Separate storage location per catalog', 'A volume', 'A view', 'Time travel'], a: 0, why: 'Managed storage can be set per catalog.'},
      {q: 'Who read prod_hr.gold.salaries in the last 7 days?', o: ['system.billing.usage', 'system.access.audit', 'system.access.table_lineage', 'DESCRIBE HISTORY'], a: 1, why: 'Filter on request_params.full_name_arg.'},
      {q: 'Which tables break if you drop a column from prod_sales.silver.orders?', o: ['system.access.audit', 'Downstream rows in system.access.table_lineage', 'SHOW GRANTS', 'The event log'], a: 1, why: 'Filter source_table_full_name to find targets.'},
      {q: 'Before relying on a system-table query, you should…', o: ['Nothing', 'Run DESCRIBE on the table: column names change from time to time', 'VACUUM it', 'Grant MODIFY'], a: 1, why: 'System table schemas evolve.'}],
     explain: `<pre><code>-- Who will break if I change this table?
SELECT DISTINCT target_table_full_name
FROM system.access.table_lineage
WHERE source_table_full_name = 'prod_sales.silver.orders';</code></pre>`},

    {type: 'mcq', title: 'Sharing at scale', hint: 'Which sharing tool?',
     options: ['Delta Sharing (Databricks-to-Databricks)', 'Delta Sharing (open sharing)', 'Share a view', 'Clean rooms', 'Marketplace'],
     items: [
      {q: 'A partner on another Databricks account needs your Gold table.', a: 0, why: 'Native sharing between accounts.'},
      {q: 'A partner without Databricks needs the data.', a: 1, why: 'Token or OIDC based.'},
      {q: 'Share only some rows and columns.', a: 2, why: 'Or partition-filtered tables.'},
      {q: 'Two companies analyse joint customers without exposing raw data.', a: 3, why: 'Neither side sees the other\'s raw rows.'},
      {q: 'Publish a data product for anyone to discover.', a: 4, why: 'Public or private listings.'}]},

    {type: 'mcq', title: 'Governed tags and PII techniques', hint: 'Which technique or feature?',
     options: ['Governed tags', 'Hashing with a secret salt', 'Tokenization', 'Generalization', 'DELETE then VACUUM'],
     items: [
      {q: 'Only allowed tag keys and values (pii = email, phone…) may be assigned, so policies never miss a typo.', a: 0, why: 'Account-level definitions that ABAC policies match on.'},
      {q: 'Analysts must join customers across tables by email without ever seeing the email. No way back.', a: 1, why: 'sha2(concat(email, salt), 256): same input, same digest, so joins still work.'},
      {q: 'Support staff must occasionally recover the real value through a locked-down mapping table.', a: 2, why: 'Reversible only for whoever can read the map.'},
      {q: 'Publish age bands (30-39) instead of exact ages.', a: 3, why: 'Less precise, harder to re-identify.'},
      {q: 'A customer asks to be forgotten; the data must physically disappear.', a: 4, why: 'DELETE removes it from the current version; VACUUM after retention removes old files (Ch 17.7).'}],
     explain: `<p>Hashing and tokenization are <b>pseudonymization</b>: still personal data if it can be linked back. Masks and ABAC hide values at query time without changing the data.</p>`},

    {type: 'check', title: 'Design it: the governance exercise', hint: 'Sales, finance and HR; dev and prod; analysts see only their region; salaries only for HR managers. Write your answer, then compare.',
     tasks: [
      {title: 'Catalogs', how: 'Write your list first. One good answer: <code>dev_sales</code>, <code>prod_sales</code>, <code>dev_finance</code>, <code>prod_finance</code>, <code>prod_hr</code> (no dev copy of real HR data).'},
      {title: 'Workspaces and writes', how: 'dev and prod workspaces; prod_* catalogs bound to prod only. Writes in prod only by service principals via jobs.'},
      {title: 'Region rule', how: 'Row filter on prod_sales.gold.* using <code>is_account_group_member(concat(\'region_\', region))</code>.'},
      {title: 'Salaries', how: 'Column mask (or tag-based policy) allowing only <code>hr-managers</code>.'},
      {title: 'Discovery and audit', how: 'BROWSE on all prod catalogs for everyone. A weekly query on system.access.audit for prod_hr access.'},
      {title: 'Try tags in Free Edition', how: '<pre><code>%sql\nCREATE OR REPLACE TABLE workspace.default.people AS\nSELECT \'Ana\' AS name, \'ana@example.com\' AS email;\nALTER TABLE workspace.default.people ALTER COLUMN email SET TAGS (\'pii\' = \'email\');\nSELECT * FROM workspace.information_schema.column_tags WHERE table_name = \'people\';</code></pre>Find the tag in the result (or in Catalog Explorer).'}],
     explain: `<p>Every decision maps to one tool: catalogs by environment and domain, binding, service-principal writes, row filters, masks or ABAC, BROWSE, audit queries.</p>`}
  ],
  summary: `
    <h3>Layout and groups</h3>
    <p>Catalogs by environment and domain (prod_sales…), a separate catalog for sensitive data, group owners. Humans read in prod; service principals write. Grant to groups synced via SCIM.</p>
    <h3>Delegation</h3>
    <p>MANAGE administers grants without ownership; BROWSE shows metadata for discovery; CREATE privileges for child objects; EXTERNAL USE SCHEMA for external engines.</p>
    <h3>Tags and ABAC</h3>
    <p>Tag sensitive columns; one tag-based policy covers every tagged column, including new tables. Per-table masks and filters only for a few tables.</p>
    <h3>Isolation and audit</h3>
    <p>Workspace-catalog binding, per-catalog storage, storage credentials and external locations, standard access mode. system.access.audit for who did what; system.access.table_lineage for upstream and downstream impact. DESCRIBE system tables first.</p>
    <h3>Sharing</h3>
    <p>Delta Sharing (Databricks-to-Databricks or open), share views for subsets, clean rooms for joint analysis, Marketplace for data products.</p>`
});
