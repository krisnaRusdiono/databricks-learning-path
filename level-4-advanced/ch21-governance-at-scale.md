# Chapter 21: Governance at scale

> **Level:** Level 4: Advanced / Professional  
> **Time:** 6 h  
> **Before this:** ch20
>
> **You will be able to:**
> - Design catalogs and grants for many teams
> - Use ABAC tags and policies
> - Audit access and lineage with system tables

## 21.1 Designing the catalog structure

| Layout | Example | Good for |
| --- | --- | --- |
| By environment | `dev`, `staging`, `prod` → schemas `bronze`, `silver`, `gold` | Small teams with one domain |
| By domain | `sales`, `finance`, `marketing` → schemas per layer | Data mesh, clear ownership |
| By environment and domain | `prod_sales`, `dev_sales`, ... | Larger companies (most common) |
| By layer | `bronze`, `silver`, `gold` → schemas per domain | Central platform teams |

**Rules that age well:** one owner group per catalog, names that say what is inside, and a separate catalog for anything sensitive (for example `prod_hr`).

## 21.2 A group model

```
Account groups (synced from the identity provider, for example Entra ID or Okta via SCIM)
  data-platform-admins     -> metastore and catalog admin rights
  sales-engineers          -> USE, SELECT, MODIFY, CREATE TABLE on prod_sales.* via jobs
  sales-analysts           -> USE + SELECT on prod_sales.gold
  finance-analysts         -> USE + SELECT on prod_finance.gold
  pii-readers              -> unmasked access to tagged PII columns
Service principals
  sp-sales-prod            -> runs prod jobs; owns prod_sales tables
```

- Humans in prod get **read** access. Writes happen through jobs running as service principals.
- Grant to **groups**, manage membership in the identity provider.
- Make a **group** (not a person) the owner of catalogs and schemas.

## 21.3 Privileges for delegation

| Privilege | Lets the holder |
| --- | --- |
| `MANAGE` | Manage grants on an object (and drop or rename it) without owning it |
| `BROWSE` | See that an object exists and its metadata, without reading data. Good for discovery |
| `CREATE CATALOG`, `CREATE SCHEMA`, `CREATE TABLE` | Create child objects |
| `EXTERNAL USE SCHEMA` | Let external engines access tables through Unity Catalog's APIs (credential vending) |

`MANAGE` lets a team lead administer their own schema without being a metastore admin.

## 21.4 Tags, classification, and ABAC

1. **Tag** sensitive data: `ALTER TABLE t ALTER COLUMN email SET TAGS ('pii' = 'email')`. Data classification features can suggest tags automatically.
2. **Write one policy** per rule: "for columns tagged `pii`, apply mask function X, except for group `pii-readers`".
3. **New tables are covered** as soon as their columns are tagged.

| | Per-table masks and filters | Tag-based policies (ABAC) |
| --- | --- | --- |
| Setup per new table | Attach functions to each table | Tag the columns |
| Consistency | Easy to forget a table | Policy applies wherever the tag is |
| Best for | A few tables | Hundreds of tables, many teams |

## 21.5 Isolation

| Tool | What it isolates |
| --- | --- |
| **Workspace-catalog binding** | A catalog is usable only from chosen workspaces (for example prod catalog only in prod workspace) |
| **Separate storage per catalog** | Each catalog's managed data lives in its own storage location (and cloud account if needed) |
| **Storage credentials and external locations** | Only specific groups may read or write specific cloud paths |
| **Compute access modes** | Standard mode enforces fine-grained controls for shared users |

## 21.6 Auditing and lineage queries

```
-- Who read the salaries table in the last 7 days?
SELECT event_time, user_identity.email, action_name, request_params
FROM system.access.audit
WHERE event_date >= current_date() - 7
  AND request_params.full_name_arg = 'prod_hr.gold.salaries'
ORDER BY event_time DESC;

-- What feeds the revenue dashboard table? (upstream lineage)
SELECT DISTINCT source_table_full_name, entity_type
FROM system.access.table_lineage
WHERE target_table_full_name = 'prod_sales.gold.daily_revenue'
  AND event_date >= current_date() - 30;

-- Who will break if I change this table? (downstream lineage)
SELECT DISTINCT target_table_full_name
FROM system.access.table_lineage
WHERE source_table_full_name = 'prod_sales.silver.orders';
```

Column names in system tables change from time to time. Run `DESCRIBE system.access.audit` before relying on a query.

## 21.7 Sharing at scale

| Need | Tool |
| --- | --- |
| Share with another Databricks account | Delta Sharing (Databricks-to-Databricks) |
| Share with a non-Databricks partner | Delta Sharing (open sharing with a token or OIDC) |
| Share only some rows or columns | Share a view, or partition-filtered tables |
| Joint analysis without exposing raw data | Clean rooms |
| Publish data products | Marketplace |

## 21.8 Level up: a governance design exercise

**Situation:** a company has sales, finance, and HR teams; dev and prod; analysts in two regions who may only see their region; HR salaries visible only to HR managers.

**One good design:**

| Decision | Choice |
| --- | --- |
| Catalogs | `dev_sales`, `prod_sales`, `dev_finance`, `prod_finance`, `prod_hr` (no dev copy of real HR data) |
| Workspaces | `dev` and `prod`; `prod_*` catalogs bound to the prod workspace only |
| Writes in prod | Only service principals via jobs |
| Region rule | Row filter on `prod_sales.gold.*` using `is_account_group_member(concat('region_', region))` |
| Salaries | Column mask (or tag-based policy) allowing only `hr-managers` |
| Discovery | `BROWSE` on all prod catalogs for everyone, so people can find data and request access |
| Audit | Weekly query on `system.access.audit` for `prod_hr` access |

## 21.9 Level up: governed tags and protecting PII

**Governed tags** are account-level tag definitions: an admin fixes the allowed **keys and values** (for example `pii` with values `email`, `phone`, `national_id`) and who may assign them. ABAC policies (21.4) match on governed tags, so a typo like `PII=Email` cannot silently escape a policy. Tags and comments are inherited for discovery, and privileges granted on a catalog flow down to its schemas and tables.

**Ways to protect personal data:**

| Technique | What it does | Reversible? | Example |
| --- | --- | --- | --- |
| Hashing (with a secret salt) | Replaces a value with a fixed-length digest; joins still work | No | `sha2(concat(email, '<salt from a secret>'), 256)` |
| Tokenization | Replaces a value with a random token; a locked-down table maps tokens back | Yes, for whoever can read the map | `cust_8f3a…` |
| Generalization | Makes values less precise | No | Age 37 → `30-39`; postcode `40115` → `401**` |
| Masking | Hides the value at query time for some users | Data unchanged | Column mask or ABAC policy |

Hashing and tokenization are **pseudonymization**: the data is still personal data if it can be linked back. For deletion requests, `DELETE` the rows, then `VACUUM` after the retention period so the old files are really gone (see Ch 17.7).

## Takeaway notes: Chapter 21

- Choose a catalog layout by environment and domain, with group owners.
- Humans read in prod; service principals write.
- `MANAGE` delegates administration; `BROWSE` enables discovery without data access.
- Tag sensitive columns and apply tag-based policies to scale protection.
- Bind prod catalogs to prod workspaces and give catalogs their own storage when needed.
- Use `system.access.audit` for who-did-what and `system.access.table_lineage` for impact analysis.

## Self-test: Chapter 21

1. Which privilege lets a team lead manage grants on their schema without owning it? *(`MANAGE`.)*
2. How do you stop the prod catalog being used from the dev workspace? *(Workspace-catalog binding.)*
3. Users should find datasets in Catalog Explorer without reading data. Which privilege? *(`BROWSE`.)*
4. Which system table answers "who queried this table?" *(`system.access.audit`.)*
5. Why tag-based policies instead of per-table masks for 500 tables? *(One policy covers all tagged columns, including new tables.)*

---

← Previous: [Chapter 20: Production engineering: code, tests, and CI/CD](ch20-production-engineering.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 22: Cost management and platform operations](ch22-cost-and-operations.md) →
