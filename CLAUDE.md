\# CLAUDE.md

\# Finance Command Center  
\#\# Claude Code Implementation Playbook

Version: 1.0

Status: Production Engineering Guide

Authoritative Specification

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#
\#
\# START HERE — ORIENTATION SNAPSHOT
\#
\# Last updated: 2026-12-30 15:04 IST (Wednesday)
\#
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\*\*If you are returning to this project after a gap, read THIS SECTION FIRST and nothing else until you have finished it.\*\* The rest of the document is ~4,000 lines of frozen architecture spec plus a stack of dated "Verified status as of" sections. Those sections are append-only and each supersedes the ones above it; reconstructing current truth from them takes a long time and is easy to get wrong. This section is the short answer. \*\*Where this section and anything below it disagree, verify against the live system before believing either.\*\*

\#\#\# Reading order for a cold start

1\. This section — and within it, \*\*"PENDING DECISIONS"\*\* before you act on anything that looks like a bug.
2\. \*\*\`\#\# Verified status as of 2026-12-30, 15:05 IST\`\*\* (the 3115 duplicate — its cause is unfixed and will recur), then \*\*\`\#\# Verified status as of 2026-12-30, 14:49 IST — END OF DAY, decisions register\`\*\* — the newest section and the right second read. It is the day's DECISIONS and sequence, and it deliberately does not restate detail.
3\. Only if you need the detail behind it: the \*\*three\*\* dated \`2026-12-30\` sections above it, in file order, last one wins. (The \`2026-12-19\` sections below those are history now — the VPS cutover and the error-visibility/Inbox-scope work.)
4\. \`docs/sessions/SESSION\_HANDOVER\_2026-12-19.md\` — \*\*written BEFORE the VPS deployment happened.\*\* Its "deploy on Monday" framing is stale; the deployment is done. Background only.
5\. Only then the frozen spec (Parts 1–6 below), and only the part you need.

\#\#\# What this project is, in one paragraph

A \*\*single-user\*\* personal financial intelligence platform for one person's finances. It is \*\*not\*\* a SaaS product and has no multi-tenancy. Bank and credit-card emails arrive in Gmail; n8n pollers hand each message to a worker; the worker extracts the transaction (or parses the statement PDF via a FastAPI microservice), categorises it with merchant memory plus Gemini, and writes to Supabase. A React 19 + Vite dashboard on Netlify reads Supabase through SQL views. \*\*The architecture is FROZEN\*\* — extend it, never redesign it.

\#\#\# Where everything actually runs, as of 2026-12-19

\| Thing \| Where \| Notes \|
\| --- \| --- \| --- \|
\| \*\*n8n pipeline\*\* \| \*\*VPS \`157.10.98.32\`\*\*, \`https://fincommand.duckdns.org\` \| VyomCloud GPC.MICRO01, Ubuntu 24.04, 2 vCPU, \*\*1919 MB\*\* usable. Stack at \`/opt/fcc\`. SSH \*\*key-only\*\*, \`~/.ssh/fcc\_vps\_ed25519\`. \|
\| \*\*cc-parser-api\*\* \| same VPS, container \`cc-parser-api\` \| Image was \*\*shipped\*\*, never built on the box. \|
\| \*\*Database\*\* \| Supabase \`nhgsypzwikchvavermzm\` \| \*\*The old \`cnxfrli…\` project still exists under an old login and serves STALE data — do not use it.\*\* \|
\| \*\*Frontend\*\* \| Netlify, site \`91dced68-4d76-42ea-b73c-4a9829ea8031\` \| \*\*NOT GitHub-linked.\*\* A push deploys nothing; deploys go through the Netlify MCP/CLI from a clean clone. \|
\| \*\*Laptop n8n\*\* \| \`fcc-local-n8n\` \| \*\*Dormant rollback. All 4 workflows deactivated.\*\* Never run both — they poll the same Inbox. \|

\*\*Live n8n workflow ids (VPS — the laptop's ids in older sections are historical):\*\* C worker \`HJUFFVywBNV2fF38\` (34 nodes), C poller \`AmNnYXa6ZOguecpc\` (7), D worker \`2jEkUNmnMc2MZg7b\` (54), D poller \`96CEfgi5iqOIGbpJ\` (7), error handler \`FCCErrHandler01\` (2, intentionally inactive). \*\*Workflow E was never deployed and has never run end to end.\*\*

\#\#\# Live data shape, re-measured 2026-12-30 14:49 IST

\`accounts\` \*\*29\*\* (dashboard shows \*\*29\*\* — \*\*the held-out-account gap is CLOSED\*\*, see the 15:05 section) · \`transactions\` \*\*72\*\* · \`statements\` \*\*368\*\* · \`statement\_transactions\` \*\*3,908\*\* · \`merchant\_memory\` \*\*1,200\*\* · \`categories\` \*\*26\*\* · \`clients\` \*\*4\*\* · \`card\_payments\` \*\*0\*\*. Schema: \*\*13 tables, 27 views, 5 RPCs\*\*.

\*\*Three figures had DRIFTED from what this document claimed\*\* and were corrected by measurement, not assumption: \`clients\` 3 → \*\*4\*\*, \`merchant\_memory\` 1,168 → \*\*1,200\*\*, and \`statement\_transactions.owner\_type\` set-count 275 → \*\*277\*\*. The merchant growth is the pipeline doing its job; the other two are manual. \*\*Re-measure before quoting any of these\*\* rather than trusting the line above.

\*\*\`metadata->>'business\_personal'\` is still populated on exactly \*\*270\*\* rows\*\* — the same September-only set. \*\*This is the live proof that the B/P source fix remains UNPROVEN\*\*: no statement has arrived since it was applied. The number moving above 270 is the signal that it works.

\*\*\`transactions\` and \`statement\_transactions\` are SEPARATE LEDGERS and are never summed together.\*\* \`transactions\` is email alerts; \`statement\_transactions\` is statement line items. The low \`transactions\` count is expected, not a bug.

\#\#\# Decisions that are SETTLED — do not reopen without asking

\- \*\*Architecture frozen.\*\* No project-wide refactors, no folder moves, no new abstractions used by only one module.
\- \*\*Workflows C and D stay separate, and E stays separate from D.\*\* Do not merge them.
\- \*\*n8n changes are plan-doc-first.\*\* Write the plan to \`docs/workflows/\` (gitignored), get approval, then apply. No direct JSON edits.
\- \*\*Auto-created accounts are written \`include\_in\_dashboard: false\`\*\* because \`Bank Detection\` cannot tell Savings/Current/OD apart. A human confirms the type, then promotes. The frontend has \*\*zero\*\* references to this column — it is enforced purely in SQL.
\- \*\*Never invent, guess, derive or pattern-match a statement password.\*\* The source of record is \`Card Registry - Prakash Singh.xlsx\` in the cc-parser repo. This rule was broken once and must not be again.
\- \*\*The CSB One statement is excluded by design\*\*, not by fault — \`statement@getonecard.app\` fails D's allow-list. Owner-confirmed.
\- \*\*Settings module was replaced by Credentials.\*\* Do not rebuild Settings.
\- \*\*The client repo has an UNRELATED git history\*\* (no common ancestor with the dev repo) and deliberately carries no \`CLAUDE.md\` and no \`docs/\`. Pushing to it needs \`gh auth switch --user fincommand1-ux\`.

\#\#\# PENDING DECISIONS — parked ON PURPOSE, to settle later

\*\*These are not forgotten and they are not bugs to go fix. Each is a decision the owner has deliberately deferred\*\*, in the same spirit as the git-history password exposure that was explicitly RISK ACCEPTED. \*\*Do not quietly act on any of them\*\*, and do not re-raise them as new findings — raise them as \*decisions due\*. Each row says what happens \*while\* it stays parked, because that is the part that gets forgotten.

\| \# \| Decision due \| Parked because \| Cost while parked \| What would settle it \|
\| --- \| --- \| --- \| --- \| --- \|
\| P1 \| \*\*Workflow C cannot identify RBL\*\* — \`Bank Detection\` returns \`UNKNOWN\` for RBL alerts, so account resolution misses and the auto-create path fires \| Owner, 2026-12-30: settle later \| \*\*The duplicate RECURS.\*\* Every RBL card alert recreates an \`UNKNOWN Credit Card <last4>\` account. Money is \*\*not\*\* lost — the transaction still saves and the row is held out of the dashboard — but accounts silently accumulate and \`AMBIGUOUS_ACCOUNT\` returns \| Read the \`Bank Detection\` node, confirm whether RBL is absent from its list or present but not matching, then a plan doc + approval (n8n is plan-doc-first) \|
\| P2 \| \*\*No working alerting\*\* — \`FCCErrHandler01\` sends via Gmail, the exact credential that fails, and an Error Trigger is blind to a dead trigger anyway \| Owner paused 2026-12-28 with the system healthy \| \*\*A silent outage is invisible again.\*\* The 26-28 Dec one ran 2.5 days unnoticed \| Pick the channel. Gmail App Password is \*\*unavailable\*\* (MFA blocks the page); \`ntfy.sh\` email is capped ~5/day and would drop alerts; \*\*\`ntfy.sh\` PUSH is the recommendation\*\*. Design: \`docs/workflows/WORKFLOW_WATCHDOG_PLAN.md\` \|
\| P3 \| \*\*B/P source fix is unproven\*\* \| Owner declined a reprocess, 2026-12-30: "no not right now" \| Unknown whether the fix works. \*\*Test:\*\* \`metadata->>'business_personal'\` is populated on exactly \*\*270\*\* rows; the count rising above 270 is the proof \| Either the next statement arriving naturally, or an owner-approved reprocess of one known statement \|
\| P4 \| \*\*DuckDNS token not regenerated\*\* (exposed in a screenshot) and \*\*nothing auto-updates the DuckDNS record\*\* \| Owner declined regeneration \| Latent only — the VPS IP is static. If it ever changes, the hostname goes stale with no cron to fix it \| Regenerate the token, then add the cron that consumes \`DUCKDNS_*\` from \`secrets.env\` \|
\| P5 \| \*\*VPS root password not rotated\*\* — it was pasted into a chat transcript \| Never actioned \| SSH password auth is off, \*\*but a provider web/VNC console would still accept it\*\* \| Rotate it in the VyomCloud panel \|
\| P6 \| \*\*Workflow E (bank-account statements) has never run end to end\*\* and is not deployed \| Never scheduled \| Bank-account statements are simply not processed \| Deploy and prove it on one real statement \|
\| P7 \| \*\*\`parasventurez@gmail.com\` stays on D's allow-list\*\* \| Waiting on auto-forwarding going live \| Slightly wider allow-list than needed \| Once Swati's auto-forward is confirmed working — \*\*Gmail auto-forward preserves the original \`From:\`\*\*, so the entry becomes unnecessary and can be removed \|
\| P8 \| \*\*The security set\*\* — RLS off on \`application\_settings\`/\`audit\_logs\`/\`notifications\`; statement passwords returned to the browser in plaintext; 5 RPCs with mutable \`search\_path\`; service-role JWT rotation never confirmed; the anon policy grants full read AND write to anyone holding the site URL \| Long-standing, never scheduled \| Real exposure, bounded by the URL not being public \| Each needs its own reasoning — \*\*do not blanket-apply one RLS policy to all three tables\*\*; present the SQL before applying \|

\*\*Already SETTLED, listed here only so it is not mistaken for pending:\*\* the \*\*nine statement passwords recoverable from the client repo's git history\*\* were \*\*RISK ACCEPTED by the owner on 2026-12-30\*\*, the repo being private judged sufficient. Detail under "What is actually OPEN". \*\*Do not re-open it.\*\*

\#\#\# Claims that were WITHDRAWN — do not go hunting for these bugs

\- \*\*\`FCC Needs Review\` "label does not stick"\*\* — no such defect. The owner had removed the label by hand. The retry sweep works as designed.
\- \*\*ICICI "zero transactions" parse defect\*\* — no such defect. That statement period genuinely contained one line (a BBPS payment) and no spends, so \`total\_debits: 0\` was correct and the quality gate was right to pass it.
\- \*\*HTTP-200-on-failure as DATA LOSS\*\* — overstated. A failed run never archives the email, so the poller retries it. It was a \*monitoring\* gap, now closed with an error workflow.

\#\#\# What is actually OPEN

\*\*Read this with "PENDING DECISIONS" above.\*\* Several items below are \*\*not\*\* awaiting work — they are awaiting a \*decision\* the owner has deliberately parked, and the register is where the cost-of-waiting and the settling condition are recorded. \*\*Alerting is P2, DuckDNS P4, the root password P5, Workflow E P6, the security set P8.\*\* The detail stays here; the decision status lives there.

\- \*\*NEW, found 2026-12-30 — REAL STATEMENT PASSWORDS ARE RECOVERABLE FROM THE CLIENT REPO'S GIT HISTORY.\*\* Commit \`c700ea6\` ("feat(deploy): add VPS deployment package") committed \*\*9 cc-parser test config files\*\* — \`local_{axis,bob,hdfc,icici,idfc,indusind,kotak,rbl,yes_bank}_test_config.py\` — each carrying a live statement password. Commit \`86834c7\` ("chore(security): drop committed statement passwords") \*\*deleted the files but did not rewrite history\*\*, so every one of those passwords is still recoverable with \`git log -S\` or \`git show c700ea6\`. \*\*Both commits are on \`origin/main\` — the CLIENT repo \`fincommand1-ux/finance-command-center-demo\`, not the personal dev repo.\*\* The repo is private, which bounds exposure, but \*\*a scrub that only removes a secret from the tip is not a scrub\*\*, and this one was recorded as finished. \*\*DECISION, owner, 2026-12-30: RISK ACCEPTED, no remediation.\*\* The repo is private and that was judged sufficient. Remediation, if ever revisited, means a history rewrite (\`git filter-repo\`) plus a force-push \*\*and\*\* rotating the affected statement passwords with each bank — a rewrite alone does not un-expose a secret that has already been pushed. \*\*Do not quietly re-open this\*\*; it was decided with the exposure understood. Do not assume any previously "redacted" secret is gone without checking \`git log --all -S\`.



\- \*\*Security, unremediated:\*\* \`application\_settings\`, \`audit\_logs\`, \`notifications\` have \*\*RLS disabled\*\*; the Credentials module returns statement passwords to the browser \*\*in plaintext\*\*; all 5 RPCs have a mutable \`search\_path\`; a service-role JWT was once found hardcoded in a decoy n8n workflow and \*\*rotation was never confirmed\*\*.
\- \*\*THERE IS NO WORKING ALERTING. This is the biggest open gap.\*\* \`FCCErrHandler01\` is wired to both workers but \*\*sends via Gmail — the exact credential that fails\*\*, so it could never have reported the 26-28 Dec outage. The pollers are not subscribed to it either, and the failure was in the pollers. \*\*Worse: an Error Trigger cannot see the 28 Dec failure shape at all\*\* — a dead trigger produces zero executions and therefore zero errors. Design, options and rejected alternatives: \`docs/workflows/WORKFLOW_WATCHDOG_PLAN.md\`. Owner paused this 2026-12-28 with the system healthy; revisit.
\- \*\*Workflow E (bank-account statements) has never run end to end\*\* and is not deployed.
\- \*\*Nothing auto-updates the DuckDNS record.\*\* \`DUCKDNS_\*\` vars exist in \`secrets.env\` but no service consumes them. The VPS IP is static, so this is latent.
\- \*\*The owner declined DuckDNS token regeneration\*\*, and the VPS root password was pasted into a chat transcript and \*\*was not rotated\*\* — SSH password auth is off, but a provider web/VNC console would still accept it.
\- \*\*Frontend: everything built on 2026-12-30 IS DEPLOYED AND VERIFIED LIVE\*\* — final deploy \`6b34cbd283197bc87f0531ab\` at 14:45 IST. Working branch \`feature/premium-fintech-redesign\`, HEAD \`5dbde21\`. Netlify is still \*\*not\*\* GitHub-linked, so a push deploys nothing — deploy via the stage procedure in "DEPLOYING SAFELY". Modules 5–11 are substantially built but their contracts in Part 5 were never fully scoped.

\#\#\# Standing rules that will bite you

1\. \*\*HTTP 200 and an n8n \`success\` status NEVER mean a row was saved.\*\* Always confirm against the database.
2\. \*\*\`n8n import:workflow\` DEACTIVATES the workflow it overwrites AND nulls its \`activeVersionId\`.\*\* Setting \`active=true\` in the database is \*\*NOT ENOUGH\*\* in n8n 2.29.3 — the workflow will read \`active=t\` with \`triggerCount=1\` and still never fire, because the loader only picks up workflows that have an \`activeVersionId\`. The tell is n8n's startup log: the workflow is simply \*\*absent\*\* from the \`Start Active Workflows:\` list. Correct fix: \`n8n publish:workflow --id=<id>\` then restart. Verify with \`select name,active,"activeVersionId" from workflow_entity;\` — a NULL there on an active workflow means it is dead. (Found 2026-12-28; the 19 Dec DB-only \`active=true\` fix was incomplete.)
3\. \*\*A DB change to \`active\` needs an n8n restart\*\* — a running instance ignores it.
4\. \*\*\`exit=0\` is not the health signal\*\* for the container egress check; a \`401\` makes \`wget\` exit \`1\` while proving the endpoint answered. Read the HTTP code.
5\. \*\*Re-export workflows from LIVE before building any deploy package.\*\* A stale export once nearly double-counted a full financial year.
6\. \*\*FRONTEND: never use Tailwind's named \`max-w-sm/md/lg/xl\`.\*\* This app's \`--spacing-*\` tokens \*\*shadow\*\* that scale, so \`max-w-md\` silently resolves to \*\*16px\*\* and \`max-w-lg\` to \*\*24px\*\* — confirmed in the built CSS. An element gets crushed to a sliver with no error and a green build. Use the \*\*numbered\*\* scale: \`max-w-96\` (24rem), \`max-w-112\` (28rem), \`max-w-128\` (32rem). Seven components already carry warning comments about this; it still caught a new page on 30 Dec and shipped a broken layout to production. \*\*Screenshot a new page before deploying it\*\* — \`innerText\` looks perfectly fine when the layout is destroyed.
7\. \*\*Match HTTP nodes by type and URL, never by name\*\* — name-matching once injected a bogus \`timeout\` into Code and IF nodes.

\---

\# PURPOSE

This document is the permanent engineering guide for Claude Code.

It defines:

\- Project architecture  
\- Coding standards  
\- Design standards  
\- Backend architecture  
\- Frontend architecture  
\- Database architecture  
\- Development workflow  
\- Module implementation contracts  
\- Rules that must never be violated

Whenever there is ambiguity, this document takes precedence over assumptions.

If requirements conflict with implementation, stop and ask for clarification.

Never redesign approved architecture.

\---

\# PROJECT PHASE: FEATURE DEVELOPMENT MODE

Status as of 2026-08-03: ARCHITECTURE FROZEN.

The architecture, shared components, domain layer, and project foundation are now considered complete.

\- Application Shell — done  
\- Dashboard — UI done, data layer live (Supabase repositories; the earlier "still mock" note was stale — corrected 2026-11-23)  
\- Domain layer (\`src/domain/\*\`) — done, shared, do not fork  
\- Repository/service/hook layering — done, do not redesign  
\- Shared components (\`PageContainer\`, \`QueryBoundary\`, \`EmptyState\`, \`ConfirmDialog\`, \`Pagination\`, \`FloatingActionButton\`, shadcn/ui primitives) — done, reuse only

The project has transitioned from architecture-first to feature delivery.

\---

\#\# Verified status as of 2026-11-22 (project recovery audit)

This section reconciles the module table below with what is actually in the repository and the live Supabase project, confirmed by direct inspection (not assumption). Where this section and the rest of Part 1 disagree, this section is correct — update the rest of the document to match it as each module is next touched, per "Update CLAUDE.md only after the new architecture is verified."

\- Modules 5–9 (Categories, Merchants, Clients, Accounts, Credit Cards) are substantially built already, ahead of where the original module table assumed. \`src/pages/CreditCards.tsx\`, \`src/pages/StatementExplorer.tsx\`, and their supporting repositories/hooks/services exist and are wired to Supabase. \`src/pages/Accounts.tsx\` and its components are present but orphaned (not reachable from navigation) — confirm before building Module 8 whether to wire it in or delete it.
\- Module 11 (Settings) was replaced with a different, approved feature: \`src/pages/Settings.tsx\` was deliberately removed in favor of a new Credentials module (\`src/pages/Credentials.tsx\`, \`src/domain/Credential.ts\`, \`src/hooks/useCredentials.ts\`, \`src/components/credentials/\`) — see \`src/lib/navigation.ts\` comment dated 2026-09-17 ("roadmap correction"). Credentials stores/edits bank and credit-card statement passwords, currently as **plaintext visible to the browser** — this is an open security gap, see "DATABASE SECURITY" and the Credentials note under "n8n INTEGRATION" below. Do not remove the Credentials feature; secure it instead.
\- Module 12A (Supabase Integration) is **substantially already done**, not upcoming: 9 of 10 \`*.service.ts\` files resolve to a \`Supabase\*Repository\`, not a mock. **Correction 2026-11-23:** the dashboard also reads live repositories (verified in the browser against live data) — there is no remaining mock service; Module 12A is done.
\- Live Supabase schema (project \`fincommand\`, id \`cnxfrlirhycbqnwfxvpm\`) confirmed via direct inspection: **11 tables**, **27 views** (all 27 are \`SECURITY DEFINER\` — confirmed by the Postgres linter; whether each one independently re-filters by \`auth.uid()\` has NOT yet been verified per-view and remains an open security item), **4 RPC functions**: \`lookup_merchant\`, \`upsert_merchant_memory\`, \`fn_resolve_merchant_default_category\`, \`set_updated_at\`. These are the real RPC names — ignore the illustrative \`rpc_*\` names in the "RPC FUNCTIONS" section below, which describe the intended pattern, not actual function names.
\- **Critical, unresolved security findings** (do not treat as fixed by this audit): (1) \`application_settings\`, \`audit_logs\`, \`notifications\` have RLS disabled — fully exposed to the anon key; (2) a live Supabase service-role JWT was found hardcoded in plaintext in an n8n workflow node (a decoy workflow called "Workflow C - Production Ready", not one of the canonical C/D/E) — rotate this key and never assume redacting a file is sufficient; (3) Credentials module exposes statement passwords in plaintext to the browser. See \`docs/security/SECURITY_REMEDIATION_REPORT.md\` once written.
\- n8n workflow naming: the three real backend automations are **Workflow C, D, E** (see the corrected "n8n INTEGRATION" section below), not "Workflow A/B/C" as originally described in "EXISTING BACKEND (CRITICAL)". That section is kept below for historical reference to the original architecture intent, but the concrete current workflow identities, canonical versions, and status live in \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\`.
\- CC Parser is a separate FastAPI microservice (\`cc-parser-api\`, Dockerized, port 8000) already handling **both** credit-card and bank-account statement parsing — Statements support for both account types already exists there, it is not new work. Its repo also holds \`Card Registry - Prakash Singh.xlsx\`, which is the source of record for bank/card statement passwords (do not invent credentials — resolve Workflow D/E's missing password configurations from this file, with the user's involvement, not by fabrication).

\---

\#\# Verified status as of 2026-11-23 (D worker 500-fix, node cleanup, workflow archive reorg, deployment prep)

This section updates "Verified status as of 2026-11-22" above — where they disagree, this is correct.

\- \*\*New table, not previously documented here:\*\* \`public.api\_keys\` (migration \`add\_api\_keys\_table\`, 2026-11-23) — write-only third-party API key storage (currently holds \`gemini\_api\_key\`). RLS enabled. Authenticated users can set a key but never read its value back; n8n reads it with the service-role key via the \`Load API Keys\` node. Live schema is now \*\*12 tables\*\*, not 11 — see the corrected list in "EXISTING DATABASE" below.
\- \*\*New RPC, not previously documented here:\*\* \`start\_statement\` (migration \`add\_start\_statement\_function\`, 2026-11-23), used by Workflow D's worker to begin a statement-processing run. Live RPC count is now \*\*5\*\*, not 4 — see "RPC FUNCTIONS" below.
\- \*\*Workflow D "already processed" duplicate path returned HTTP 500 — fixed.\*\* Root cause: the \`Ingest Webhook\` node used \`responseMode: lastNode\`, so whichever node happened to execute last on a given run determined the HTTP response; on the duplicate-statement short-circuit path, that was not a node producing a clean JSON body. Fix: switched to \`responseMode: responseNode\` and added an explicit \`Respond OK\` (\`respondToWebhook\`) node wired from every true terminal node. Verified live: the previously-500ing duplicate message now returns \`HTTP 200 {"status":"ok"}\`.
\- \*\*Dead node branch deleted from D worker.\*\* While tracing the 500 fix, found \`Code in JavaScript1 → Merge Statement + PDF → Split Out\` was an unreachable/dead-end branch (3 nodes) left over from an earlier refactor. Confirmed harmless (not on the real save path) and deleted. D worker is now \*\*54 nodes\*\* (was 56 as of 2026-11-22, briefly 57 mid-fix, now 54 after the 500-fix net node and the 3-node deletion). C worker unchanged at 29 nodes.
\- \*\*\`workflows/active/\` reorganized.\*\* Fresh, timestamped, redacted exports of the current live C (29 nodes) and D (54 nodes) workers were saved as \`Workflow {C,D} - Worker (live 2026-11-23\_2218).json\`. The 3 canonical frozen files and the superseded same-day worker exports were moved to \`workflows/archive/\`. \`workflows/active/\` now holds exactly 4 files: the C and D pollers (unchanged) plus the 2 newly-timestamped workers — this is the current deployable set. \`workflows/canonical/\` is untouched, still the frozen rollback copies.
\- \*\*Cloud VM / hosting split decided and documented, not yet executed.\*\* Plan: n8n + \`cc-parser-api\` move to a small self-hosted VM (Docker Compose, see the \`n8n-self-hosting\` skill); frontend moves to Netlify's free tier (static Vite SPA, no server code — confirmed sufficient, needs a \`netlify.toml\` with an SPA redirect rule plus \`VITE\_SUPABASE\_URL\`/\`VITE\_SUPABASE\_ANON\_KEY\` set in the Netlify dashboard, since \`.env.local\` is gitignored); Supabase database moves to a new Supabase account/login (new org), full runbook drafted covering schema replay, \`pg\_dump\`/\`pg\_restore\` data migration, frontend/n8n re-pointing, and rollback. VM sizing floor identified: \*\*2 vCPU / 4GB RAM / 50GB SSD\*\*, lowest-cost well-established option researched was Hetzner CX22/CX23 (~€4.50-5/mo, no India datacenter); cheaper India-hosted alternatives (WebeyeSoft, Webyne, URLStart, ~₹400-750/mo) were flagged for independent reliability/SLA verification before use, given this runs unattended financial-data infrastructure. See \`docs/workflows/CLOUD\_VM\_DEPLOYMENT\_CHECKLIST.md\` for the VM/n8n/CC-parser side; the Supabase migration runbook has not yet been saved to a file (exists only in chat as of this writing) pending the user providing the new Supabase account's credentials.

\---

\#\# Verified status as of 2026-12-17 (frontend fixes deployed, labels wired, pipeline re-verified)

This section updates every "Verified status as of" section above — where they disagree, this is correct. Next session's starting point is \`docs/sessions/SESSION_HANDOVER_2026-12-18.md\`, which carries the open items in priority order; read it before the VPS deployment.

\- \*\*Three frontend fixes shipped and verified live in the browser\*\* (not inferred from the build):
  \- \*\*Account Intelligence staleness filter\*\* (commit \`53845b5\`). Credit Card Payments treated every card's latest statement as a live obligation however old it was — an IndusInd statement 327 days overdue led Upcoming Payments. \`creditCardTilesWithStatement\` in \`src/services/account-statements.service.ts\` now drops any card whose latest statement is over \`STALE_STATEMENT_DAYS = 60\` old, which cuts all four current-position surfaces at once (payment summary, upcoming payments, due insight, spend insight). Verified live: Total Amount Due ₹8,06,360 → \*\*₹5,64,969\*\*, worst overdue 327d → 23d, and the account list still shows \*\*26 of 26\*\*. Overdue is deliberately not the same as stale — a card from last cycle stays in however late the payment is.
  \- \*\*Financial Pulse \`all_time\` period\*\* — a credit card with no statement at all previously returned \`available: false\` and its activity was hidden outright. OneCard now reads "All time | Spend ₹1,201 | 3 transactions".
  \- \*\*Consolidated spend/inflow drawers\*\* — the \`dateFrom!\` assertions are gone; the drawer's 8 transactions sum to exactly the ₹15,552 headline.
\- \*\*Both ledgers stay separate, per explicit instruction.\*\* \`vw_dashboard_summary\` was rebuilt (migration \`dashboard_summary_from_transactions_only\`) to derive money figures from \`transactions\` only. An earlier same-day attempt that derived them from \`statements\` was wrong and was replaced. \`cards_due_this_week\` still reads \`statements\` because due dates exist only there, but it is never summed into a money figure. Note the view is read by nothing in the frontend — grep found zero references.
\- \*\*Gmail labels wired (not yet observed on a real email).\*\* \`Label_4\` = \`FCC/C Processed\` (green) on C's \`Mark Processed\` node, \`Label_5\` = \`FCC/D Processed\` (blue) on D's. Both are added \*alongside\* the pre-existing shared \`Label_2501108741879432547\` ("Processed Statement", 410 messages), so nothing depending on the old label broke. Confirmed in the live n8n database; the Inbox was empty, so no real email has carried one yet.
\- \*\*New defect, open: a failed execution can still answer HTTP 200.\*\* When a node fails before any respond node is reached, the webhook returns 200 regardless. Observed on execution 2831, where \`Load API Keys\` failed and nothing was saved while the caller saw 200. Same family as the \`responseMode: lastNode\` defect fixed on 2026-11-23. \*\*Treat HTTP 200 as "n8n answered", never as "the row was saved"\*\* — confirm against the database. A proper fix needs an error-output path wired to a \`Respond Error\` node on both workers.
\- \*\*Network fault, resolved.\*\* The ISP's IPv6 route to \`\*.supabase.co\` died mid-session; \`supabase.com\` and Cloudflare generally stayed fine, and forcing IPv4 connected in 2.9s. The n8n container could not reach Supabase even by raw IPv4 during this window. After a Docker restart, egress is confirmed working (REST root answers \`HTTP 401\`) and the previously-failed replay re-ran \`success\`. All 4 workflows (\`ENozedcdFPTZ5YYK\` C worker, \`yNA3QOoRIrmRNZnR\` C poller, \`NOCqNHsKpzwI8pB9\` D worker, \`Xx2GzLpczYyEAfbm\` D poller) are \`active\`; \`cc-parser-api\` \`/health\` returns 200.
\- \*\*Poller Inbox scope is still the top open risk.\*\* Both pollers filter \`labelIds: ["INBOX"]\`, so archived mail is invisible to them — the root cause of three HDFC UPI alerts silently dropped on 2026-12-17 (fixed for those three by creating the missing HDFC Savings 6872 account, id \`73af3e3d-d8ee-4f3f-ba26-d83c87603609\`, with last4 taken verbatim from the alert bodies, not inferred). Moving to a label-exclusion query would close the gap but sweeps 14 days of mail on first run. Dedupe is proven safe (0 duplicates across 4 replays) — \*\*confirm with the user before changing it.\*\*
\- \*\*Deployment mechanism.\*\* Netlify is \*\*not\*\* GitHub-linked (\`deploy_source: "api"\`, \`commit_ref: null\`) — pushing to GitHub deploys nothing. Deploys go through \`npx -y @netlify/mcp@latest --site-id 91dced68-4d76-42ea-b73c-4a9829ea8031 --proxy-path "&lt;token>"\` from a clean clone of the client repo \`fincommand1-ux/finance-command-center-demo\`.
\- \*\*VPS package is current but the VM is not purchased.\*\* \`deploy/fcc-vps-deploy.tar.gz\` (225 KB, 121 files) was rebuilt from live exports. The previously packaged D poller was stale and lacked the Gmail exclusions; deploying it would have reprocessed the HDFC year-end and IndusInd annual statements and double-counted a full financial year. Re-export from live before any rebuild.

\---

\#\# Verified status as of 2026-12-19 (Workflow C auto-creates accounts, pipeline recovered, VPS sized and ordered)

This section updates every "Verified status as of" section above — where they disagree, this is correct. \*\*Next session's starting point is \`docs/sessions/SESSION\_HANDOVER\_2026-12-19.md\`\*\* (which supersedes the 2026-12-18 handover referenced in the section above) — read it before the VPS deployment.

\- \*\*Workflow C now auto-creates unknown accounts instead of dropping the alert (APPLIED, verified live).\*\* C previously blocked any alert whose account was absent from \`accounts\`, which silently discarded real money twice (3 HDFC UPI alerts 17 Dec; an Axis INR 1,000 credit 19 Dec, found only by going looking). Three nodes were added to the live C worker \`ENozedcdFPTZ5YYK\` (31 → \*\*34 nodes\*\*, above the sub-20 target — correctness was preferred, revisit under the node-reduction plan): \`Can Auto-Create Account?\` (IF gate), \`Auto-Create Account\` (Supabase insert), \`Attach New Account Id\` (Code). Full rationale, wiring and verification: \`docs/workflows/WORKFLOW\_C\_AUTO\_CREATE\_ACCOUNTS\_PLAN.md\`.
  \- \*\*Only \`account\_not\_found\` is auto-created.\*\* \`ambiguous\` (two accounts already match) and \`insufficient\_info\` (no last4 at all) still route to \`Blocked: Account Not Resolved\` — creating a row in either case makes the data worse. A failed insert also falls through to that path via \`onError: continueErrorOutput\`.
  \- The insert uses the \*\*existing managed \`supabaseApi\` credential\*\* (id \`2oocqTilFsVnA0FJ\`), deliberately \*\*not\*\* another hardcoded service-role JWT.
  \- \*\*Auto-created accounts are written \`include\_in\_dashboard: false\`\*\* (owner's decision, 19 Dec), because \`Bank Detection\` only distinguishes CREDIT\_CARD\_ALERT vs BANK\_ACCOUNT\_ALERT and \*\*cannot tell Savings/Current/OD apart\*\* — so \`account\_type\` is a guess for every bank account (certain only for cards, from \`card\_last4\`). The transaction still saves and links, so nothing is dropped, but an unverified account stays out of all money figures until a human confirms its type, then is promoted manually.
  \- \*\*The \`include\_in\_dashboard\` filter was proven before being relied on\*\*: the frontend has \*\*zero\*\* references to the column (it is enforced purely in SQL). Flipping the flag moves \`vw\_dashboard\_accounts\` 27 → 26 → 27 while \`vw\_accounts\` holds 27 throughout. Unconfirmed accounts are therefore invisible to the dashboard but still listed for review.
\- \*\*New account, created 19 Dec:\*\* \`Axis Bank Savings 5798\` (\`0718b2ab-888b-4622-a755-fdfcd22bba71\`), owner-confirmed as Savings and promoted into the dashboard. Live table is now \*\*27 accounts\*\* (25 credit cards, 2 savings). \`account\_last4\` was taken verbatim from the Axis alert body, never inferred.
\- \*\*Pipeline was down and was recovered.\*\* Docker was not running at session start, so both pollers, both workers and \`cc-parser-api\` were stopped. Restarting drained a backlog of \*\*5 transactions\*\* (Every Step 480, MR AMIR KHAN 1,500, Zepto 280, SANTOSH SINGH ADHIRAK 500, CRED Club 130), all confirmed in the database. Note \`exit=0\` is \*\*not\*\* the healthy signal for the container egress check in the handover — a \`401\` makes \`wget\` exit \`1\` while still proving the endpoint answered. Read the HTTP code, not the exit code.
\- \*\*\`FCC/C Processed\` (\`Label\_4\`) is verified end to end\*\* — 8 messages across 3 threads, email → label → database row. \*\*\`FCC/D Processed\` (\`Label\_5\`) has still never landed on a real email\*\* (0 messages); no qualifying statement has arrived since it was wired. Unverified, not broken.
\- \*\*The CSB One statement is excluded by design, not by fault.\*\* D's poller allow-list is \`from:(prakashmadansingh@gmail.com OR bank.in)\` plus \`has:attachment filename:pdf\`; \`statement@getonecard.app\` fails both. Confirmed with the owner. Both warned-about exclusions (\`-subject:"Year End Statement Summary"\`, \`-subject:"to 31-Mar"\`) \*\*are present in the live D poller\*\* — the live copy is the good one.
\- \*\*\`FCC Needs Review\` labelling works correctly — NOT a defect.\*\* During the 19 Dec session the Axis message was observed carrying no \`Label\_1\` shortly after execution 2968 had applied it, and this was briefly written up here as an unexplained defect. \*\*That was wrong\*\*: the owner had removed the label manually by mistake. The retry sweep behaves as designed — 3 attempts, then \`give\_up\` tags \`FCC Needs Review\`, confirmed in the Gmail API response inside execution 2968. Do not go looking for this bug; it does not exist. One genuine nuance worth keeping: the attempts counter clears only when a message stops matching the poller query (the \`if (!seen.has(id)) delete sd.attempts[id]\` line), so the documented reprocess procedure — remove the label, return the mail to the Inbox — works provided at least one poll cycle (2 min) elapses with the label still applied. Removing it within the same cycle would leave the counter at 3 and the message would simply be re-tagged.
\- \*\*VPS sized by measurement, ordered, not yet provisioned.\*\* \*\*VyomCloud GPC.MICRO01\*\* — 2 vCore / 2 GB RAM / 40 GB / 1 TB traffic, Ubuntu 24.04, ~INR 755/mo inc. GST. Order is held at KYC ("Under review"). VyomCloud sits in the India-hosted budget tier earlier flagged for independent reliability verification before trusting unattended financial infrastructure.
  \- \*\*Measured, not estimated\*\* (cgroup v2 \`memory.peak\`, 24 real statements parsed back-to-back): \`cc-parser\` idles at 102 MB, settles ~330 MB, \*\*peaks at 389 MB\*\*, and \*\*plateaus\*\* rather than leaking. n8n 401 MB at rest, Postgres 51 MB. Full stack idles ~0.9 GB of 2 GB. Slowest parse 25 s (BOB 3215).
  \- \*\*The 2 GB re-tune is DONE and committed to the client repo\*\* (\`a66ff02\`, \`deploy/vps/docker-compose.yml\`). The file had been written for a 4 GB box and its container limits summed to \*\*3.5 GB — a 75% overcommit\*\* of the host, so the first statement parse would likely have been an OOM kill (which, given the HTTP-200-on-failure defect, would have looked like success while nothing saved). Limits now total \*\*1664 MB\*\*, leaving ~384 MB for OS and dockerd: postgres 768M→\*\*256M\*\*, n8n 2G→\*\*896M\*\*, cc-parser 768M→\*\*512M\*\*. \`caddy\` remains unlimited (~30-50 MB, accepted).
\- \*\*n8n heap is 640, not 768\*\* — superseding the figure first written here. 768 was right as a standalone heap number, but once a container limit exists it must exceed heap \*plus non-heap RSS\*, or Node is OOM-killed before V8 reaches its own ceiling. \*\*640 heap inside an 896 MB limit\*\* is the pair that fits. \`N8N\_DEFAULT\_BINARY\_DATA\_MODE=filesystem\` was absent and is now set. \`scripts/install.sh\` already provisions 2 GB swap, now serving as the OOM safety net rather than build headroom.
  \- \*\*The cc-parser image is STAGED and verified:\*\* \`deploy/cc-parser-api-2026-12-19.tar.gz\`, 110 MB gzipped from 451 MB, sha256 \`85483515de980f4fe55e302b121f20c6e7eda505e2821bc694ea5404d47debc5\`, containing tags \`cc-parser-api:local\` + \`:kotakfix\` — byte-identical to the image the healthy local container runs. Transfer, verify the sha256, \`docker load\`. The compose \`build:\` block is now commented out (it had co-existed with \`image:\`, so Compose would have rebuilt and silently bypassed the staged image).
\- \*\*Do not build \`cc-parser\` on the VPS.\*\* The deploy package ships a Dockerfile, not an image, and pins \*\*Python 3.14\*\* with \`cc-parser\` from a git commit; packages lacking 3.14 wheels would need a compiler the \`-slim\` base does not have, so the build can fail outright regardless of RAM. Ship the already-built \`cc-parser-api:local\` (451 MB) via \`docker save\`/\`docker load\` and switch \`docker-compose.yml\` from \`build:\` to \`image:\`.
  \- \*\*Raise the \`CC Parser API\` node timeout from 60 s.\*\* BOB 3215 took 25 s on a 9.7 GB laptop; 2 shared vCores will be materially slower and could trip 60 s intermittently. 120 s suggested.
  \- 40 GB disk is adequate (images ~3.4 GB + OS ~3 GB); no need to tighten execution retention for space.
\- \*\*Client repo has an unrelated git history — it is not a mirror.\*\* \`origin\` = \`fincommand1-ux/finance-command-center-demo\` (private, curated customer-facing snapshot, root \`220f0ad\`); \`personal\` = \`agrawalpurvak94-max/finance-command-center\` (dev, root \`9442f60\`). They share \*\*no common ancestor\*\*, so the branches can never simply be pushed between each other. The client repo deliberately carries \*\*no \`CLAUDE.md\` and no \`docs/\`\*\*. As of 19 Dec the two differ in \`src/\` only by Prettier whitespace — \*\*no functional drift\*\*. Pushing to the client repo requires the \`fincommand1-ux\` gh account (\`gh auth switch\`); the \`agrawalpurvak94-max\` account cannot even see it.
\- \*\*Nothing frontend shipped this session.\*\* The last commit touching \`src/\` remains \`53845b5\`, already live on Netlify (deploy published 17 Dec 21:02 IST, two minutes after that commit). All work this session was n8n, database and documentation.

\---

\#\# Verified status as of 2026-12-19 (VPS DEPLOYED AND CUT OVER — pipeline now runs on the VPS, not the laptop)

This section supersedes every "Verified status as of" section above, including the 2026-12-19 section immediately preceding it. \*\*The n8n pipeline no longer runs on the laptop.\*\*

\- \*\*The VPS is live and the cutover is complete.\*\* \`157.10.98.32\` (\`host2688.vps.vyomcloud.com\`, VyomCloud GPC.MICRO01, Ubuntu 24.04.4, 2 vCPU, \*\*1919 MB usable RAM\*\* — not a clean 2048 — 40 GB disk). Stack at \`/opt/fcc\`: Caddy + n8n + Postgres + \`cc-parser-api\`, Docker 29.10.2 / Compose v5.8.1.
\- \*\*URL: \`https://fincommand.duckdns.org\`\*\* — Let's Encrypt certificate obtained via tls-alpn-01, ACME account \`fin.command1@gmail.com\`. n8n owner account is \`fin.command1@gmail.com\`.
\- \*\*n8n on the VPS is 2.29.3 — the same version as the laptop\*\*, so no cross-version migration was involved.
\- \*\*Live workflow IDs changed.\*\* The VPS instance assigned new ids; the laptop ids in the sections above are now historical. VPS: C worker \`HJUFFVywBNV2fF38\` (34 nodes), C poller \`AmNnYXa6ZOguecpc\` (7), D worker \`2jEkUNmnMc2MZg7b\` (54), D poller \`96CEfgi5iqOIGbpJ\` (7). Node counts match the documented live state exactly.
\- \*\*All four laptop workflows are deactivated\*\* (\`ENozedcdFPTZ5YYK\`, \`yNA3QOoRIrmRNZnR\`, \`NOCqNHsKpzwI8pB9\`, \`Xx2GzLpczYyEAfbm\`) and the local n8n was \*\*restarted\*\* so the deactivation actually took effect — the n8n CLI warns that DB changes do not apply to a running instance, and it is right. Local DB now reports 0 active. The laptop stack is left in place as a rollback, deliberately dormant. \*\*Never run both: they poll the same Inbox.\*\*
\- \*\*Credentials were transferred, not rebuilt.\*\* \`n8n export:credentials --decrypted\` on the laptop piped into \`n8n import:credentials\` on the VPS, re-encrypted under the new \`N8N_ENCRYPTION_KEY\`. All 3 kept their original ids, so the imported workflows resolved them with no rewiring: \`supabaseApi\` \`2oocqTilFsVnA0FJ\`, \`httpHeaderAuth\` \`qj3zbbf626KFA4xv\`, \`gmailOAuth2\` \`29FXmLaqZxEp0OQ6\`.
\- \*\*No Gmail re-OAuth was needed.\*\* The refresh token is instance-independent and was verified directly against \`oauth2.googleapis.com/token\` before cutover: HTTP 200, access token issued, scopes include \`gmail.modify\` and \`https://mail.google.com/\`. \*\*Still add \`https://fincommand.duckdns.org/rest/oauth2-credential/callback\` to the Google Cloud OAuth client\*\* — not needed now, needed the day the token is ever revoked and re-authorisation is required from the VPS.
\- \*\*Poller → worker URLs are \`http://localhost:5678/webhook/fcc-{c,d}-ingest\` and are CORRECT unchanged\*\* — poller and worker share one n8n container, so \`localhost\` is n8n itself. Do not "fix" these to the public hostname.
\- \*\*\`CC Parser API\` node timeout raised 60 s → 120 s\*\* (Workflow D worker only, exactly one node). A first attempt at this over-matched on node name and injected a bogus \`options.timeout\` into Code and IF nodes; that was discarded and the import rebuilt from source, matching on \`type == httpRequest\` AND url containing \`cc-parser-api:8000\`. \*\*Match HTTP nodes by type and URL, never by name.\*\*
\- \*\*END-TO-END PROOF ON THE VPS (owner-authorised destructive test, 19 Dec).\*\* One completed transaction and one completed statement were deleted from Supabase, their emails returned to the Inbox unread with processed labels stripped, and the VPS pipeline reprocessed both unattended:
  \- Transaction (HDFC 1581, msg \`1a28cf53bfff7e09\`) — reprocessed to \*\*byte-identical\*\* values: ₹755.20 DEBIT, \`BHARATDC* SHOPPING CAR\`, category Shopping, \`transaction_time\` 11:49:52, same \`account_id\`.
  \- Statement (RBL Platinum Maxima Plus 14-03-2026, msg \`1a27eb67e8f642ff\`) — reprocessed to \*\*7 \`statement_transactions\` summing to exactly ₹2,542.00\*\*, identical to the pre-delete snapshot; \`total_debits\` 2542, \`total_credits\` 0, same account.
  \- \*\*Zero duplicates\*\* — exactly 1 row per \`source_message_id\` afterwards. Dedupe survives the instance move.
  \- Verified against the \*\*database\*\*, not against n8n's \`success\` status, per the standing rule.
\- \*\*\`FCC/D Processed\` (\`Label_5\`) has now landed on a real email for the first time\*\* — the last unverified piece of the pipeline. \`Label_4\` (\`FCC/C Processed\`) re-confirmed. Both messages were moved out of the Inbox on success, as designed.
\- \*\*Measured resource use on the real box, under a real statement parse:\*\* 997 MB used of 1919, 922 MB available, \*\*2 MB swap touched\*\*. Containers: n8n 333/768 MB, cc-parser 158/512 MB, postgres 43/192 MB, caddy 33 MB. Comfortable; the 2 GB box is sufficient.
\- \*\*Container limits were re-tuned a second time and the client repo now matches the box\*\* (commit \`64c70a6\`): postgres 256M→\*\*192M\*\*, n8n 896M→\*\*768M\*\* with heap 640→\*\*512\*\*, cc-parser unchanged \*\*512M\*\* — total \*\*1472 MB\*\*, leaving ~447 MB for OS and dockerd. The earlier 1664 MB figure assumed a clean 2048 MB host that does not exist. \*\*The heap figure has now moved 768 → 640 → 512; 512 is the measured-correct one.\*\*
\- \*\*The cc-parser image was shipped, not built\*\*, exactly as planned: \`docker save\`/\`docker load\`, sha256 verified identical on arrival, \`build:\` left commented out so Compose cannot silently rebuild past the staged image.
\- \*\*SSH is key-only.\*\* \`~/.ssh/fcc_vps_ed25519\` (outside the repo). \`PasswordAuthentication no\` set in \`/etc/ssh/sshd_config.d/\*\*00\*\*-fcc-hardening.conf\` — the \`00-\` prefix matters: cloud-init's \`50-cloud-init.conf\` sets \`yes\`, and in sshd \*\*the first value wins\*\*, so a \`99-\` file is silently ignored. Independently verified: password login now returns \`Permission denied (publickey)\`. 4 GB swap added, \`vm.swappiness=10\`.
\- \*\*Outstanding, owner action:\*\* (1) \*\*regenerate the DuckDNS token\*\* — it was exposed in a screenshot; (2) \*\*rotate the VPS root password\*\* — it was pasted into a chat transcript, and no \`.gitignore\` can undo that; (3) add the OAuth redirect URI above.
\- \*\*Outstanding, engineering:\*\* (1) \*\*nothing keeps the DuckDNS record updated\*\* — \`DUCKDNS_SUBDOMAIN\`/\`DUCKDNS_TOKEN\` exist in \`secrets.env\` but no service or cron consumes them; the VPS IP is static so this is latent, not live, but a cron would close it (and must be re-pointed after the token is regenerated); (2) the \*\*HTTP-200-on-failure defect is unfixed\*\* and came across with the workflows — a node failing before a respond node still answers 200; (3) the \*\*poller Inbox-scope gap is unfixed\*\* — archived mail is invisible to both pollers; (4) \*\*WITHDRAWN — there is no ICICI parse defect; do not chase it.\*\* The 19 Dec ICICI statement was written up earlier the same day as a defect because it recorded \`total_debits: 0\` with \`fallback_reason: ['zero_transactions','reconciliation_failed']\` yet \`parse_quality_status: 'pass'\`. \*\*That was wrong\*\*, confirmed by the owner and then by the data: the statement period 2026-11-19 to 2026-12-18 genuinely contains \*\*one\*\* line — \`BBPS Payment received\` ₹32,159.18 on 2026-12-06 — and \*\*no spends at all\*\*. \`total_debits: 0\` and \`total_credits: 32159.18\` are both correct, and the quality gate was right to pass it. The \`statement_total_amount_due: 2000\` that looked inconsistent is a carried/minimum-due figure, not this cycle's spend. The CC Parser returning zero rows with the Gemini fallback recovering the single real line is the pipeline working, not failing. \*\*Kept here rather than deleted so the claim cannot be resurrected from session history.\*\*
\- \*\*Nothing frontend shipped.\*\* The last commit touching \`src/\` remains \`53845b5\`. Netlify is untouched and still not GitHub-linked.

\---

\#\# Verified status as of 2026-12-19, later the same day (error visibility + poller Inbox scope — BOTH APPLIED)

Supersedes the sections above where they disagree. Both previously-open workflow gaps are now closed. Live on the VPS; \*\*67 executions, 0 failures\*\*; memory 986/1919 MB, swap 2 MB. Plan and full results: \`docs/workflows/WORKFLOW_ERROR_VISIBILITY_AND_INBOX_SCOPE_PLAN.md\`.

\- \*\*The HTTP-200-on-failure item was OVERSTATED and is now correctly characterised. It is not a data-loss bug.\*\* Tracing the live D worker: \`Respond OK\` is fed by exactly two nodes — \`Update Statement Row\` (the final save) and \`Statement Already Processed\` (known duplicate) — and \`Mark Processed (move out of Inbox)\` sits on those same two paths. 53 of 54 nodes have no \`onError\`, so a failure \*\*aborts the run\*\*, the email is \*\*never archived\*\*, and the poller retries it (3 attempts, 5 min apart) before tagging \`FCC Needs Review\`. \*\*The retry net is driven by Inbox residency, not by the HTTP status code.\*\* The real cost was monitoring blindness, nothing more.
\- \*\*Fix 1 applied — \`FCC Error Handler\` (\`FCCErrHandler01\`)\*\*: Error Trigger → Gmail to \`fin.command1@gmail.com\`. \`settings.errorWorkflow\` set on both workers by a settings-only \`UPDATE\`; \*\*no node in either worker was modified\*\*. The handler is deliberately left \`active=false\` — an Error Trigger has nothing to register and n8n runs an error workflow regardless. A \`Respond Error\` node was \*\*rejected\*\* as the fix: it needs \`onError: continueErrorOutput\` on each I/O node, which rewires outputs, for a benefit (correct HTTP codes) that nothing currently consumes. \*\*Not yet proven by a real failure\*\* — nothing was broken to test it. Wiring confirmed; delivery path unconfirmed.
\- \*\*Fix 2 applied and PROVEN on a real archived email.\*\* Both pollers: \`filters.labelIds: ["INBOX"]\` removed, \` -label:"Processed Statement"\` appended to \`filters.q\`. Processed mail is now excluded \*\*by label, not by location\*\*. \`newer_than:14d\` unchanged. \`Label_2501108741879432547\` display name verified as exactly \`Processed Statement\` (420 messages) — \`-label:\` matches display name, never the id.
  \- \*\*The feared 14-day first-run sweep did not materialise.\*\* A read-only dry run of the exact proposed queries returned \*\*0 threads for D\*\* and \*\*1 for C\*\* (a Gmail thread-level artefact whose message already carried both processed labels). The near-zero result is itself proof the exclusion clause works — a broken \`-label:\` would have returned hundreds.
  \- \*\*Decisive test:\*\* statement \`72e6e841\` (RBL Platinum Maxima Plus 14-04-2026, msg \`1a27eb71468cae8c\`) deleted with its 3 line items, \`Processed Statement\` stripped, and the email \*\*deliberately left ARCHIVED — never returned to the Inbox\*\*. Under the old config it was invisible. It processed: new statement \`3c99be70\`, \`completed\`, 2026-03-15→2026-04-14, debits 2950, credits 2542, \*\*3 line items summing to 5492.00, identical to the snapshot\*\*, one row, no duplicate, both labels reapplied.
\- \*\*Dedupe held under the wider scope — the thing most at risk.\*\* On C's first wider cycle, execution 45 picked up an already-processed alert that had lost its label and took the \*\*duplicate branch\*\* (\`... → Dedupe check → IF Duplicate → Mark Processed → Respond OK\`), creating nothing and labelling the message so it will not recur. \*\*0 transactions created\*\* since the change; statements back to \*\*363\*\*, the pre-test count.
\- \*\*GOTCHAS — read before repeating any n8n CLI import:\*\* (1) \*\*\`n8n import:workflow\` DEACTIVATES the workflow it overwrites\*\* — it prints \`Deactivating workflow "..."\`; both pollers went inactive on import and had to be re-activated and n8n restarted. \*\*Always re-check the active count after an import\*\*, or the pipeline stops silently. (2) A workflow JSON \*\*needs a top-level \`id\`\*\* or the import fails on a not-null constraint. (3) A DB change to \`active\` \*\*needs an n8n restart\*\*. (4) \`update:workflow\` is deprecated in 2.29.3 in favour of \`publish:workflow\`; it still works, but do not pipe its output through a \`grep\` that can fail under \`set -e\`.
\- \*\*Rollback:\*\* \`/opt/fcc/backup-prefix2/\` on the VPS holds \`cp-before.json\` and \`dp-before.json\`, the exact pre-change poller exports.
\- \*\*Also confirmed this session:\*\* the \`CC Parser API\` 60 s → \*\*120 s\*\* timeout is live in the VPS database (\`timeout=120000\`). \*\*The root password appears in 0 repo files, 0 scratchpad files and 0 files on the VPS\*\* — the only on-disk copy is the local Claude Code session transcript. The owner declined DuckDNS token regeneration and the OAuth redirect URI is done.

\---

\#\# Verified status as of 2026-12-28 (Gmail OAuth published, IndusInd/IDFC captured for the first time, alerting still absent)

Supersedes every section above where they disagree.

\- \*\*THE PIPELINE WAS DEAD FOR 2.5 DAYS AND NOTHING TOLD ANYONE.\*\* The Gmail OAuth app was still in \*\*Testing\*\*, where refresh tokens lapse after \*\*7 days\*\*. The credential was authorised 19 Dec ~14:00 IST and died \*\*26 Dec 13:24 IST\*\*, exactly 7 days later. Executions: 21-25 Dec 1,440 ok/day; 26 Dec 478 ok / 964 err; 27 Dec 0/1440; 28 Dec 0/874. Last transaction saved 26 Dec 05:54. \*\*Fixed by publishing the app to Production\*\* (`FinanceApplicationCommand` → Google Auth Platform → Audience → Publish app). Tokens in Production do not expire.
  \- \*\*Publishing was blocked by empty Branding fields.\*\* The Publish button is greyed until app name, support email, \*\*home page URL\*\* and \*\*privacy policy URL\*\* are all set. Two static pages are now served by Caddy from \`/opt/fcc/public\`: \*\*\`https://fincommand.duckdns.org/about\`\*\* and \*\*\`/privacy\`\*\*. The \`handle\` blocks for them sit \*\*before\*\* the \`reverse_proxy\` in the Caddyfile — order matters or n8n 404s them. Compose mounts \`./public:/srv/public:ro\`. Backup: \`/opt/fcc/backup-oauthpages/\`.
  \- \*\*The app logo was REMOVED on purpose.\*\* Uploading a logo forces brand verification, which then failed because \`fincommand.duckdns.org\` is not registered to the owner in Search Console. Removing the logo drops the requirement. \*\*Do not re-upload a logo\*\* unless you intend to verify the domain.
  \- \*\*The "Your app requires verification" banner and the "Google hasn't verified this app" consent screen are EXPECTED and harmless\*\* — they are caused by the restricted \`gmail.modify\` scope, not by anything broken. Cap is 100 users; usage is 1. \*\*Click Advanced → Go to FincommandApp (unsafe) when reconnecting.\*\* \*\*Never click "Back to testing"\*\* — that reinstates the 7-day expiry.
  \- \*\*Order matters on any future reconnect: publish FIRST, then authorise.\*\* A token issued while the app is in Testing keeps the 7-day expiry even after publishing.
\- \*\*IndusInd and IDFC had NEVER been captured — fixed and proven.\*\* C's poller allow-list was \`from:(bank.in OR no-reply@getonecard.app)\`; HDFC/ICICI/Axis all send from \`*.bank.in\`, but \*\*IndusInd sends from \`indusind.com\` and IDFC from \`idfcfirstbank.com\`\*\*, so neither ever matched. Of 47 transactions ever recorded, IndusInd and IDFC had \*\*0\*\*, while \*\*5 of their cards sat in \`accounts\` with \`include_in_dashboard: true\`\*\* — showing as real cards with zero activity. The allow-list now reads \`from:(bank.in OR no-reply@getonecard.app OR indusind.com OR idfcfirstbank.com)\`; \*\*one field on one node, 2 lines of diff.\*\* \`Bank Detection\` already contained \`INDUSIND\` and \`IDFC\`, so no worker change was needed. Plan: \`docs/workflows/WORKFLOW_C_INDUSIND_IDFC_ALLOWLIST_PLAN.md\`. Rollback: \`/opt/fcc/backup-indusind/cp-before.json\`.
\- \*\*Backlog drained and verified AGAINST THE DATABASE: 18 new transactions, 47 → 65, ZERO duplicate \`source_message_id\` across all 65.\*\* Six IndusInd/IDFC rows landed, all resolving to the pre-existing accounts. \*\*The three IndusInd payment confirmations booked as CREDIT, not spend\*\* — the one outcome that could have silently corrupted those cards' positions. Statements 365.
\- \*\*\`ICICI Bank Credit Card 2006\` was auto-created by Workflow C and then owner-confirmed and promoted\*\* (\`e4f2f2ed-31f9-4f63-8489-fe4517d7f905\`). The auto-create path behaved exactly as designed: \`include_in_dashboard: false\`, last4 verbatim from the alert body. On promotion \`vw_dashboard_accounts\` moved 27 → 28 while \`vw_accounts\` held at 29 — the same signature proven on 19 Dec. \*\*One auto-created account remains held out\*\* (29 total vs 28 on the dashboard); it predates this session and still needs type confirmation.
\- \*\*NEW GOTCHA, cost hours to find — \`n8n import:workflow\` also NULLS \`activeVersionId\`.\*\* After the allow-list import the C poller read \`active=t\`, \`triggerCount=1\`, trigger present and not disabled — and \*\*never fired\*\*, because n8n 2.29.3 only activates workflows carrying an \`activeVersionId\`. \*\*Setting \`active=true\` in the database is NOT sufficient\*\*; the 19 Dec procedure was incomplete and worked only by timing. \*\*The tell is n8n's startup log: the workflow is simply ABSENT from the \`Start Active Workflows:\` list.\*\* Correct fix: \`n8n publish:workflow --id=<id>\` then restart. Audit with \`select name,active,"activeVersionId" from workflow_entity;\` — a NULL on an active workflow means it is dead.
\- \*\*ALERTING IS STILL ABSENT — owner paused the work 2026-12-28 with the system healthy.\*\* Full design in \`docs/workflows/WORKFLOW_WATCHDOG_PLAN.md\`. Summary so it is not re-derived:
  \- \*\*Build a scheduled WATCHDOG, not an error handler.\*\* An Error Trigger fires per-failure with no memory, so it cannot express the owner's rule ("alert only after \*\*5 hours\*\* of continuous failure") and would have sent \*\*~4,300\*\* alerts during this outage. More importantly it is \*\*blind to the 28 Dec failure shape\*\*: a dead trigger produces no executions and therefore no errors.
  \- Watchdog reads n8n's own \`execution_entity\` on \`postgres:5432\` hourly. Over a rolling 5h window: \*\*0 executions = SILENT\*\* (dead trigger); \*\*executions but 0 successes = FAILING\*\* (credential death). A healthy 5h window holds ~150 poller executions, so zero is unambiguous.
  \- \*\*Channel is unresolved.\*\* Owner chose email, but \*\*Gmail App Password is unavailable — the account's MFA/Advanced Protection blocks the App Passwords page\*\*. \`ntfy.sh\` email forwarding is \*\*still free but no longer anonymous\*\* (needs a free account plus a verified address) and is \*\*capped around 5/day\*\*, which collides with a 5h throttle across several workflows — an alerting path that silently drops alerts is worse than none. \*\*\`ntfy.sh\` PUSH is the recommended fallback\*\*: no account, no cap, phone notification.
  \- \*\*Do NOT subscribe the pollers to \`FCCErrHandler01\`\*\* — with a 5h rule it is meaningless and reintroduces the flood.
\- \*\*Health check, all green 2026-12-28:\*\* VPS up 9 days, load 0.05, ~1.0/1.9 GB, disk 29%; all 4 containers up; \`cc-parser-api\` \`/health\` 200; \`https://fincommand.duckdns.org/\` 200, cert valid to \*\*19 Mar 2027\*\*; Supabase REST 200; Netlify 200; GitHub local == remote.
\- \*\*Nothing frontend shipped.\*\* Last \`src/\` commit remains \`53845b5\`.

\---

\#\# Verified status as of 2026-12-30 (four customer-requested frontend changes + PWA; 2 migrations; paging data-loss fix)

Supersedes every section above where they disagree. \*\*All work verified in a real browser against the live database, not inferred from a green build.\*\*

\*\*DEPLOYED 2026-12-30\*\*, five times, final \`6b34c613f494304b171253a0\` (\`/install\` page): \`6b34a816b677441377722618\`, then \`6b34ac0c8e3e99ec6b6f5bf5\` (shared card cell + account last-4 fallback), then \`6b34acfd634ea147df432a1c\` (no code change; re-run for certainty), live at \`https://finance-command-center-demo.netlify.app\`. Verified live, not assumed: all 12 Statement Explorer columns render (table 1472px in a 1103px wrapper, scrolling), \`manifest.webmanifest\` answers \`200 application/manifest+json\`, \`/icons/*\` answer \`200 image/png\`, and \`3902 of 3902\` transactions load.
\- \*\*The deploy source was a SANITISED COPY, not this repo.\*\* Netlify's MCP deploy uploads the working directory to Netlify's build system, and this repo's root carries \`CLAUDE.md\` plus ~45 design/database/workflow markdown files — 17 of them mention the VPS IP, the DuckDNS host, the Supabase project id or \`service_role\`. The deploy ran from \`git archive HEAD\` pruned to build-essential files only (package manifests, \`index.html\`, \`netlify.toml\`, \`public/\`, \`src/\`, tsconfigs, \`vite.config.ts\`, test configs), grep-verified clean of all four secret patterns first. \*\*Repeat this if deploying from the dev repo again\*\*; the documented alternative is still a clean clone of the client repo.
\- \*\*The client repo was SYNCED afterwards and now matches\*\* — \`fincommand1-ux/finance-command-center-demo\` commit \`7c5536b\` (parent \`64c70a6\`, 19 Dec). \`git diff origin/main HEAD\` over the app paths is \*\*empty\*\*.
  \- \*\*A file sync, never a merge\*\* — the two repos still share no common ancestor. Method: clean clone, \`rm -rf src public tests\` then \`git archive HEAD\` of the app paths only (\`src\`, \`public\`, \`tests\`, \`index.html\`, \`netlify.toml\`, package manifests, tsconfigs, \`vite/vitest/playwright\` configs, \`components.json\`, \`eslint.config.js\`). \`src\`/\`public\`/\`tests\` are replaced \*wholesale\* so deletions propagate; the rest are overwritten in place.
  \- \*\*\`deploy/\`, \`workflows/\` and \`.netlify\` exist ONLY in the client repo\*\* (the dev repo gitignores them) and \*\*must not be touched\*\* by a sync. \`supabase/\` and \`.env.example\` are in both and were already identical. \`CLAUDE.md\` and \`docs/\` are tracked in dev and are \*\*deliberately absent\*\* from the client repo — confirmed still absent after the sync. Result: 42 modified, 14 added, \*\*0 deleted\*\*, which also re-confirms no client-only source drift.
  \- \*\*Verified in the clone before pushing\*\*, not after: secret scan clean, \`npm ci\` + \`npm run build\` ✅, and \*\*100/100 tests\*\* with env supplied.
  \- \*\*Known, pre-existing, NOT caused by the sync:\*\* in a clean clone with no \`.env.local\`, \`src/lib/supabase.ts\` throws at import, so any test file that transitively imports a service fails to collect. Pristine \`64c70a6\` already failed \*\*1\*\* file this way; the sync adds a second (\`card-payments.test.ts\`). Supply \`VITE_SUPABASE_URL\`/\`VITE_SUPABASE_ANON_KEY\` and all 100 pass. \*\*CI on a bare clone will show these as failures\*\* until the env is provided.
  \- Pushing needs \`gh auth switch --user fincommand1-ux\`; \`agrawalpurvak94-max\` cannot even \`git fetch\` it ("Repository not found"). The active account was switched back afterwards.

\#\#\# Migrations applied to \`nhgsypzwikchvavermzm\` (live schema is now \*\*13 tables\*\*)

\- \*\*\`statement_transactions.owner_type\`\*\* (migration \`add_owner_type_to_statement_transactions\`) — text, CHECK in ('business','personal'), indexed. The Business/Personal toggle in Statement Explorer had \*\*never worked\*\*: the repository always wrote to this column and the column never existed, failing with \`Could not find the 'owner_type' column\`. The code's own comment said "Undefined until DATABASE_MIGRATIONS.sql Phase 16 is run" — \*\*Phase 16 was never written\*\*; only Phase 15 (\`client_id\`) existed and had been applied, which is why Client worked in the same row.
  \- \*\*Backfilled, not defaulted:\*\* 270 rows recovered from \`metadata->>'business_personal'\` (15 business, 255 personal). A plain \`add column\` would have silently discarded every classification the parser had already made. 3,632 rows remain NULL and still resolve to 'personal' through the pre-existing read fallback — \*\*nothing was mass-written\*\*.
  \- \*\*Named \`owner_type\`, deliberately NOT \`type\`.\*\* The \`transactions\` ledger stores this same concept in its \`type\` column, so the two ledgers are inconsistent — but \`statement_transactions\` already has \`transaction_type\` (debit/credit), and a second column called \`type\` for an unrelated concept is a future bug. The inconsistency is pre-existing and is documented rather than propagated.
\- \*\*\`public.card_payments\`\*\* (migration \`add_card_payments_table\`) — id, user_id (default owner UUID), account_id FK, statement_id FK, amount numeric>0, paid_on, method, note, timestamps. \*\*RLS ENABLED\*\*, anon policy pinned to the owner UUID exactly like \`20261216_anon_access_no_login.sql\`. Three tables already sit with RLS disabled as a tracked gap; a payments table was not going to be the fourth.
  \- \*\*A table, not columns on \`statements\`.\*\* Partial payments are the normal case, so a single \`amount_paid\` column would be overwritten repeatedly and the history lost — against the standing rule that financial data is never destructively overwritten. Outstanding is \*derived\*: \`statement_total_amount_due - SUM(card_payments.amount)\`.

\#\#\# 1. Credit-card payments + Paid state (Account Intelligence)

Record full or partial payments from a drawer on each payment row; settled statements stop being presented as live obligations.
\- \*\*Owner's explicit rule, implemented:\*\* a fully-paid card \*\*STAYS VISIBLE, shown as "Paid", sorted BELOW every overdue and due item\*\* — never removed. Rationale, in the owner's words: a vanished card is indistinguishable from a card that was never there. Sort is \`isPaidInFull\` ascending, then \`dueDate\` — so a settled card sits below unpaid ones even when its own due date is older.
\- Membership is "this statement \*\*billed\*\* something" (\`statementTotalAmountDue > 0\`), not "still owes something". A statement that billed ₹0 is excluded and is never labelled "paid".
\- \*\*Headline totals:\*\* Total Amount Due = Σ outstanding over unsettled cards. Minimum Due = Σ max(0, minimumDue − amountPaid) — a payment covers the minimum first. Next Due Date ignores settled statements. Spend-concentration insights deliberately still read statement debits: \*\*paying a bill does not un-spend the money\*\*.
\- \*\*\`paymentTotals\` defaults to \`[]\`\*\*, so while the payments query is in flight every figure is the pre-existing gross one — errs toward overstating what is owed, never toward hiding it.
\- Payment \*\*delete\*\* was added beyond the brief: without it a mistyped amount would permanently understate a real obligation with no UI route back.
\- \*\*VERIFIED LIVE (temporary rows, since deleted; \`card_payments\` is back to 0):\*\* on HDFC Tata Neu 1868 (₹6,28,980 due, ₹31,450 minimum) a ₹1,00,000 partial showed \*\*₹5,28,980 with ₹6,28,980 struck through\*\* and moved Minimum Due \*\*₹49,441 → ₹17,991\*\* (exactly 49,441 − 31,450, the minimum cleared because the payment exceeded it). Paying the remainder moved the card into a \*\*"Paid" group at the bottom\*\*, dimmed, ₹0, button switched Pay → Review; Total Amount Due fell ₹9,83,906 → ₹4,54,926 and the "highest outstanding balance" insight moved from HDFC to Axis.

\#\#\# 2. Business/Personal toggle — fixed (see migration above)

A \*\*second, separate bug\*\* was also found and fixed: pressing Enter or Space on the B/P buttons opened the row drawer and cancelled the toggle, because the row's key handler swallowed the keypress. The control was therefore unusable by keyboard even once the column existed.

\#\#\# 3. Card column in Statement Explorer

Between Merchant and Description, e.g. \`HDFC ····1581\`. \*\*No database work was needed\*\* — \`card_last4\`, \`bank_name\` and \`card_type\` were already on every row and simply were not rendered.
\- \*\*ONE shared component, after a correction.\*\* The first cut added a new \`StatementCardCell\` alongside the \`AccountCell\` that already served the Transactions table, the transaction drawer and the merchant review drawer — a plain breach of the reuse rule, caught by the owner. \`StatementCardCell\` is \*\*deleted\*\*. \`AccountCell.tsx\` now exports \`BankCardIdentity\` (bank name over masked digits, the Transactions layout), and \`AccountCell\` is a thin adapter over it. \*\*Do not write a third one.\*\*
  \- \`BankCardIdentity\` takes loose nullable strings, because statement rows are not \`TransactionAccount\` objects: no id, no \`cardNetwork\`, nullable \`card_last4\`. The icon is \*\*optional and off in Statement Explorer\*\* — at 12 columns the width is worth more than the icon.
  \- \*\*The table showed no card number where the drawer showed one\*\* — owner-spotted, now fixed. They read different fields: the drawer shows the \*\*account's\*\* last 4 (\`accounts.card_last4\`, via the statement), the table showed the \*\*line item's\*\* (\`statement_transactions.card_last4\`). \*\*11 rows across 4 statements have no line-level value at all\*\* (the parser found none for those statements) and \*\*212 carry only the final two digits\*\* (\`XX15\`). The table now falls back to the account's number through \`resolveLast4\`, resolved at the service layer from \`statement_id -> statements.account_id\` — the same technique already used for \`accountHolder\`, and carried as a \*separate\* \`accountLast4\` field rather than coalesced into \`cardLast4\`, so the parser's own value stays intact.
  \- \*\*The fallback is verified, not assumed\*\*, on two independently measured grounds: (1) \*\*no statement in the data carries more than one distinct line-level card\*\*, so there is no supplementary card a line could be misattributed to; (2) for a partial value the account's number is used \*\*only when it ends with the digits the statement did expose\*\* — \`XX15\`→\`3115\`, \`XX76\`→\`3476\`, \`XX26\`→\`2426\` all agree. \`XX80\`'s account has \*\*no\*\* stored number, so that row still shows \`•••• 80\` rather than borrowing one. If the digits ever disagree the fallback is \*\*discarded\*\*. 6 unit tests cover these branches.
  \- \*\*Still never pads and never invents a digit.\*\* Verified live: \`ICICI Bank / •••• 7010\` (was blank, now matches the drawer), \`ICICI Bank / •••• 7002\`, \`RBL Bank / •••• 3115\`, \`RBL Bank / •••• 80\`.
  \- Measured from the live table, so the column is sized for real data, not guessed: \`bank_name\` is \*\*never null\*\* across 10 banks, longest 19 chars (\`Kotak Mahindra Bank\`, \`State Bank of India\`). Card column \`w-36\`.
\- \*\*Type and Status are NOT hidden\*\* (corrected the same day). The first cut hid both below 1536px and shrank Merchant/Description to fit. That was the wrong trade on a 1440px laptop: a horizontal scrollbar is discoverable, a column that is simply absent is not. The table carries \`min-w-376\` inside its pre-existing \`overflow-x-auto\`, so all \*\*12 columns always render\*\* and the table scrolls instead of dropping data. Merchant and Description keep \`max-w-56\` unconditionally; long descriptions truncate with the full text on \`title\`.

\#\#\# 4b. One-click install page — \`/install\` (added 30 Dec, live)

\- \*\*A downloadable \`.app\` was REJECTED, again, on the same grounds as Tauri.\*\* A free Apple developer account \*\*cannot notarize\*\*, so any bundle sent to the customer is Gatekeeper-blocked on first launch — "one click" plus a dialog calling the app unsafe. Do not revisit without \$99/yr.
\- \`beforeinstallprompt\` gives \*\*Chrome/Edge a genuine one-click install\*\*: no download, no signing, no Gatekeeper. \*\*Safari exposes NO programmatic install\*\* — Apple does not implement the event — so Safari gets the exact menu path (\`File → Add to Dock…\`) instead. That asymmetry is permanent and is why \`useInstallPrompt\` returns a \`platform\`, not a boolean.
\- Page sits \*\*outside \`AppShell\`\*\*: it is a link sent to someone who does not have the app, so financial navigation would be noise.
\- \*\*The install event is SINGLE-USE.\*\* The hook keeps a sticky \`everPrompted\` flag; without it a Chrome user who cancelled fell through to the "open this in Safari or Chrome" branch — advice to use the browser they were already in — and the cancellation message sat in a branch that could no longer render. Acceptance sets \`installed\` optimistically rather than waiting on \`appinstalled\`, which can lag or not fire.
\- \*\*Data freshness, asked by the owner — SUPERSEDED BELOW, a `refetchInterval` WAS added.\*\* As first written: `new QueryClient()` took \*\*no options\*\*, so TanStack defaults applied — `staleTime: 0`, refetch on \*\*window focus\*\*, on mount, on reconnect, with \*\*no `refetchInterval` and no Supabase realtime subscription anywhere\*\*. An installed app therefore \*\*never needs restarting\*\* and shows new data the moment it is focused, but it did \*\*not\*\* update while sitting open and focused — watching the dashboard waiting for a statement was the one case that looked broken. \*\*That gap is now closed; see the polling section below.\*\*

\#\#\# DEPLOYING SAFELY — the mechanism, finally pinned down (30 Dec)

\*\*`netlify-deploy-services-updater` does NOT deploy. It returns a shell command\*\* — `npx -y @netlify/mcp@latest --site-id <id> --proxy-path "<short-lived token>"` — and \*\*that command uploads whatever directory it is RUN FROM\*\*, then builds it in Netlify's build system. \*\*This is the whole answer to the sanitisation problem\*\*: run it from a pruned copy. No token of your own is needed; the tool mints one.
\- \*\*Procedure that works:\*\* `git archive HEAD <build-essential paths> | tar -x -C <stage>` → `grep -rlE` the stage for the secret patterns → `cd <stage>` → run the returned command. Keep `netlify.toml`'s `[build] command` in the stage so Netlify builds normally; env vars come from the Netlify dashboard, not `.env.local`.
\- \*\*Do NOT run it from the repo root.\*\* A scan on 30 Dec found \*\*22 secret-bearing paths\*\* there — `deploy/`, `workflows/`, `docs/` (which hold the \*\*nine real statement passwords\*\*), `supabase/`, `.env.local`, `CLAUDE.md` and a dozen root `.md`/`.sql` files. The upload goes to Netlify's build system; the published site only ever serves `dist/`, so this is an upload-side exposure, not a public one — but it is not reversible once sent.
\- \*\*Moving the sensitive folders aside DOES NOT WORK and was tried twice.\*\* `docs/`, `deploy/`, `workflows/`, `supabase/`, `.claude/` and `FInal Stitch Designs/` all fail with \*\*Permission denied\*\* — OneDrive holds them — both cross-volume into the scratchpad and same-volume into the parent. Only loose files and `n8n workflows/` move. \*\*Do not go down this road again\*\*; use the stage. (Everything moved in the failed attempt was restored and the tree verified clean.)
\- \*\*A missing asset on this site returns `200 text/html`, NOT 404\*\*, because of the SPA catch-all in `netlify.toml`. \*\*So "it returns 200" never means the file exists.\*\* Check `content_type` and byte size. This is how the pre-deploy state was correctly read as "`favicon.ico` is not there" despite a 200.

\*\*DEPLOYED \`6b34cbd283197bc87f0531ab\`\*\* (30 Dec, from a sanitised stage, scan-clean). Verified live, not assumed: `favicon.ico` `200 image/vnd.microsoft.icon` 23,479 B parsing to all \*\*7 sizes\*\* (16–256), `icons/icon-32.png` `200 image/png` 1,400 B, `manifest.webmanifest` `200 application/manifest+json`, and \*\*`refetchInterval:18e5` present in the live bundle\*\* — 1,800,000 ms, i.e. the 30 minutes intended.

\---

\#\#\# 4c. Background polling + a Windows `.ico` (added 30 Dec, after the sections above)

\- \*\*`refetchInterval` added — the app now updates while left open.\*\* `src/app/App.tsx` exports `LIVE_REFETCH_MS` and passes it as a `defaultOptions.queries.refetchInterval` on the `QueryClient`. \*\*30 minutes, the owner's own number\*\* (asked for "live", then relaxed to "10 mins is ok", then "or even 30 mins" — the last word was taken).
  \- \*\*The interval is NOT what makes the app feel current, and that is the point.\*\* Focus/mount/reconnect refetches were already there and still are, so clicking into the app shows the database as of that moment. The interval only covers the case focus never did: sitting in front of the app, not touching it, waiting for a statement to land.
  \- \*\*`refetchIntervalInBackground` is left at its default `false` ON PURPOSE\*\*, so an installed PWA sitting behind other windows costs nothing.
  \- \*\*A per-query override for the heavy "All Statements" query was written and then DELETED.\*\* `getAllStatementTransactions` is by far the heaviest call in the app — `select('*')` paged across every `statement_transactions` row (3,908 → 4 sequential round trips of full rows, plus a second paged read for the statements) — so it was first given a slower interval than a 60 s default. \*\*Once the default became 30 minutes the override was slower than the default and therefore pointless\*\*, and was removed rather than left as dead configuration. \*\*If the default is ever shortened again, reinstate it\*\* — at 60 s that query alone would dominate the app's traffic.
  \- \*\*PROVEN, not inferred.\*\* The constant was temporarily set to 5 s and the dev server watched: `vw_transactions` refetched 4 times in 18 s (network entries 1865, 1872, 1880, 1888), along with `categories`, `clients`, `merchant_memory` and `vw_accounts`. The constant was then restored to 30 minutes and rebuilt. \*\*The 30-minute timer itself was not sat through\*\* — what is proven is that the wiring fires on its interval.
\- \*\*`public/favicon.ico` added — Windows was showing a BLANK DOCUMENT ICON.\*\* The app had `favicon.svg`, an `apple-touch-icon` and the manifest PNGs, but \*\*no `.ico`\*\*, and Windows uses an `.ico` for desktop shortcuts, the taskbar and Explorer. Generated from `icon-512.png` carrying \*\*16/24/32/48/64/128/256\*\*, so Windows never rescales; the "F" was visually checked legible down to 16px. `index.html` lists it \*\*first and without a `type`\*\* so Windows and older browsers take it, with the SVG still preferred by browsers that understand it, plus a new `icons/icon-32.png` for those that want a PNG. The 32px entry was also added to the manifest.
  \- \*\*A blank icon is ALSO the signature of a `.url` shortcut rather than an installed PWA\*\* — dragging the address bar to the desktop creates one, and it is not an install. A real Chromium install takes its icon from the manifest. If the icon is still generic after this ships, check which of the two was actually created before assuming the icons are wrong.

\---

\#\#\# 4. PWA — install to the macOS Dock (owner chose Option 1 over Tauri/Electron)

\`public/manifest.webmanifest\`, icons (192, 512, maskable 512, apple-touch), Apple/theme-color meta, Netlify headers so the files are not swallowed by the SPA redirect. Theme \`#131315\`, the real dark \`--background\` token. Boot splash applies the saved theme \*\*before first paint\*\*, so no white flash; sidebar and top bar persist while a route's code loads.
\- \*\*NO SERVICE WORKER, deliberately.\*\* Chrome and Safari do not need one to install, so it would buy nothing while creating a cache that could show a \*\*stale outstanding balance that looks live\*\*. Do not add one without re-deciding this.
\- \*\*Install:\*\* Safari (Sonoma 14+) \`File → Add to Dock…\`; Chrome: install icon → Install → right-click Dock icon → Options → Keep in Dock.
\- \*\*Tauri was costed and rejected for now:\*\* a \*\*free\*\* Apple Developer account \*\*cannot notarize\*\*; unsigned/ad-hoc builds are Gatekeeper-blocked on first launch; self-signed certs are refused by Tauri. ₹0 works only if one Gatekeeper prompt is accepted; \$99/yr removes it. Tauri also \*\*silently skips notarization and still reports a successful build\*\*. It uses WKWebView, not Chromium, so rendering would need re-verification.
\- \*\*Do NOT make the dev repo public for free macOS CI runners.\*\* This \`CLAUDE.md\` is committed to it and contains the VPS IP, Supabase project id, live workflow ids and an explicit list of unremediated security gaps. A separate shell-only repo would be required.

\#\#\# 5. PAGING DATA-LOSS FIX (not requested — found while investigating, and the most serious item here)

Every paged query ordered by a \*\*non-unique\*\* column, which is not a total order, so Postgres may return rows in a different order per page request: \*\*a row can appear on two pages while another is never returned at all.\*\* Silent, undetectable loss in a financial ledger.
\- Measured: \*\*3,902 statement transactions across 635 distinct dates; 597 dates carry ties; the largest single date holds 23 rows.\*\* Paging 1,000 at a time gives 3 page boundaries, each near-certain to land mid-tie.
\- Fixed by adding a unique \`id\` tiebreaker in \*\*three\*\* places: \`supabase-statement-analytics.repository.ts\` (\`listAllTransactions\`, the "All Statements" view), \`supabase-statement.repository.ts\` (statements list — cards share a closing date freely), and \`supabase-statement-transaction.repository.ts\` (single statement, for stable render order).
\- \*\*RULE: any paged query must order by something unique.\*\*
\- \*\*A second fixed-page truncation was found later the same day and fixed\*\*: \`getAllStatementTransactions\` resolved per-row account data from \`statementRepository.list({ page: 1, pageSize: 500 })\`. It works at 367 statements and would have silently started losing card/holder attribution past 500. Both callers now share one \`listAllStatements()\` helper that pages until exhausted.
\- Also fixed: the Statement Explorer \*\*statement dropdown requested a fixed \`pageSize: 200\` against 367 statements\*\*, so 167 were simply absent with no way to select them. It now pages until exhausted. PostgREST caps one response at 1000 rows, so a single large request would not have been a fix either; statements grow every month.

\#\#\# Skeletons

Content-shaped skeletons (not grey slabs) across Financial Pulse, Transactions, Clients, Categories, Merchants, Analytics, Credentials, plus — added separately once file locks cleared — \*\*Statement Explorer, Statement Analytics and Account Intelligence\*\* (7 bare \`Skeleton\` rectangles replaced). All use \`SkeletonRegion\` (role=status, aria-busy) and stop pulsing under \`prefers-reduced-motion\`.

\#\#\# Quality gate

Build ✅ · typecheck ✅ · lint \*\*0 errors\*\*, 8 pre-existing warnings · \*\*94 unit tests pass\*\* (15 new for card payments). A stale Playwright spec under \`.claude/worktrees/header-casing-fix/\` that Vitest was collecting as a failing suite was \*\*deleted\*\*.

\#\#\# Open / known, not fixed

\- \*\*RESOLVED by the owner 2026-12-30: the Paid group stays INSIDE the "Show all N payments" collapse.\*\* A fully-paid card is sorted last and therefore falls outside the first 8 shown, so right after paying it is visible only once the list is expanded. This was raised as a possible conflict with the owner's "must stay visible" rule and \*\*deliberately left as is\*\* — the rule is that a paid card is never removed from the list, not that it must occupy the collapsed summary. \*\*Do not exempt the Paid group from the cut\*\* without re-asking.
\- \*\*The anon RLS policy grants full read AND write on all financial tables to anyone holding the site URL\*\*, because the app has no sign-in and the anon key ships in the bundle. Pre-existing and deliberate (documented in that migration), but it now also covers \`card_payments\`.
\- Not re-verified: tablet/mobile widths, light mode, the Playwright e2e suite, and a real macOS Safari install.

\---

\#\# Verified status as of 2026-12-30, later the same day (HDFC Biz Black 7616 onboarded; Business/Personal is broken AT SOURCE)

Supersedes the sections above where they disagree. All figures below were re-verified against the database independently of the agent that did the work.

\#\#\# New card, live and proven end to end

\- \*\*Account \`91ea3d22-0602-464a-9d58-124508f927f3\`\*\* — HDFC Bank / \*\*Biz Black\*\* / \`card_last4\` \*\*7616\*\* / holder \*\*\`Swati Periwal\`\*\* / Credit Card / \`include_in_dashboard: true\`. \`vw_accounts\` 29→\*\*30\*\*, \`vw_dashboard_accounts\` 28→\*\*29\*\* — the promotion signature proven on 19 and 28 Dec. Distinct holders still \*\*2\*\*: the \*\*existing\*\* \`Swati Periwal\` string was reused verbatim, deliberately not a new \`Swati\`, which would have split the Account Holder filter.
\- \*\*THE SUPPLIED PASSWORD WAS WRONG. \`SWATI7616\` FAILS\*\* — tested against the real statement, HTTP 401 \`invalid_password\`. \*\*\`SWAT1702\` is correct\*\* and is what is stored. It was \*\*read from the forwarded email's own body\*\*, never derived or pattern-matched, and then \*\*tested\*\*. Two independent corroborations: it is \*\*byte-identical to the stored password on Swati's BizGrow card (1117)\*\*, which has parsed since September, and it already existed in the repo from the VPS deploy package. \*\*RESOLVED, owner, 2026-12-30: use the password that works; \`SWATI7616\` was the owner's own mistake\*\* ("use the password which worked, i maybe wrong"). \`SWATI7616\` is recorded \*\*nowhere\*\*, \`statement_password_history\` stays empty, and this is \*\*closed\*\* — do not re-raise it or try it against a future statement.
\- \*\*Statement \`012657e4-310e-4e50-a929-68a74b270c22\`\*\*, \`completed\`, 2026-11-23→2026-12-22, due 2027-01-16, amount due ₹6,12,918, minimum ₹30,650. \*\*6 line items summing to ₹4,52,698.18\*\*, all \`card_last4 = 7616\` (1 distinct card). Counts moved exactly: statements 367→\*\*368\*\*, statement_transactions 3902→\*\*3908\*\*, accounts \*\*30\*\* (no auto-create fired), \`transactions\` \*\*72 unchanged\*\* — correct, the two ledgers stay separate. \*\*0 duplicate \`source_message_id\`.\*\* Gmail: INBOX removed, \`Processed Statement\` + \`FCC/D Processed\` applied, no \`FCC Needs Review\`.
\- \*\*The full pipeline beat a direct parser call\*\* — it recovered a \*\*6th\*\* row the raw call reported but did not return, and populated \`transaction_type\`, which the raw call left null. Quality is \`review\`/\`reconciliation_failed\` (₹4,43,788.18 debits vs ₹6,12,918 due); \*\*deliberately NOT chased\*\* — the gap is most likely a carried previous balance, exactly the shape of the ICICI "zero transactions" claim that was wrongly written up as a defect.

\#\#\# Poller allow-list widened (owner-approved)

\- D poller \`96CEfgi5iqOIGbpJ\`, \`filters.q\` only, one line of diff: \`parasventurez@gmail.com\` added. The 29 Dec Biz Black statement was \*\*manually\*\* forwarded, so its \`From:\` matched neither \`prakashmadansingh@gmail.com\` nor \`bank.in\` — the \*\*same failure shape as IndusInd/IDFC\*\*. Dry run returned exactly \*\*1\*\* thread, so no sweep. Rollback: \`/opt/fcc/backup-paras/dp-before.json\`.
\- \*\*Both documented import traps fired again\*\*, as warned: \`import:workflow\` printed "Deactivating workflow" AND nulled \`activeVersionId\`. Fixed with \`publish:workflow\` + restart, confirmed by the startup log listing the poller under \`Start Active Workflows:\`. Active count back to \*\*4\*\*. \*\*This is now the third time this trap has cost real time — always check the startup log.\*\*
\- \*\*Scope note:\*\* Gmail \*\*auto\*\*-forwarding preserves the original \`From:\`, verified against live mail. So once forwarding is configured, future statements match \`bank.in\` with \*\*no\*\* n8n change; the allow-list entry only covers manual forwards and this backlog.

\#\#\# ⚠️ BUSINESS/PERSONAL IS BROKEN AT SOURCE — the 30 Dec column fix was only half the story

\- \*\*The parser has emitted no \`business_personal\` value since the Phase 11.1 refactor.\*\* Measured by row creation month: \*\*2026-09: 270 of 270 carry it. 2026-11: 0 of 113. 2026-12: 0 of 3,525.\*\* \*\*3,638 rows have no classification at all\*\* and silently read as 'personal' through the UI fallback.
\- \*\*This is a SECOND, separate bug from the one fixed earlier on 30 Dec.\*\* That one was the \*write\* path (\`owner_type\` column never existed). This is the \*source\* path. It also explains why the backfill recovered only 270 rows — those September rows are the only ones that ever held the data.
\- \*\*Cause:\*\* the D worker's \`Structured Transactions\` node reads \`passwordMeta = $('Extract Password for Bank')\`, but Phase 11.1 \*\*deliberately removed\*\* \`business_personal\` from that node — its own comment says the field is added by \`Validate Account Credential\`. It reads the wrong node. Fix is one expression (\`$('Extract Password for Bank')\` → \`$('Validate Account Credential')\`), \*\*NOT YET APPLIED\*\* — needs its own plan doc per the plan-doc-first rule.
\- \*\*FIXED 2026-12-30 (applied, live, structurally verified, NOT yet proven end to end).\*\* Both readers now use \`$('Validate Account Credential').first().json.business_personal\`. Rollback \`/opt/fcc/backup-bizpers/dw-before.json\`; plan \`docs/workflows/WORKFLOW_D_BUSINESS_PERSONAL_SOURCE_FIX_PLAN.md\`. Worker still 54 nodes, active count 4, worker confirmed in the \`Start Active Workflows:\` list (both import traps fired again — that is now four times).
  \- \*\*THE FIX SPANS TWO NODES, NOT ONE. This is the easy thing to get wrong.\*\* \`Attach Metadata\` has two upstream paths: \`Structured Transactions\` (native parser) and \`Canonical AI Transactions\` (\*\*the Gemini fallback\*\*). Both read \`business_personal\` from \`Extract Password for Bank\`. Fixing only \`Structured Transactions\` — the obvious one, and the only one first identified — would have left \*\*every Gemini-recovered statement still writing \`null\`\*\*, i.e. a half-fix that looks complete until a fallback statement arrives.
  \- \*\*The value is passed through VERBATIM, capitalised, with NO lowercase mapping — and adding one would have been WRONG.\*\* A mapping was proposed on the theory that \`owner_type\`'s CHECK constraint (lowercase only) would reject \`'Business'\`. That theory was wrong on two counts, both checked against live data: (1) \*\*the pipeline never writes \`owner_type\`\*\* — \`Create a row\` writes 24 fields and that is not one of them; it writes \`metadata\` only, so the constraint is never exercised; (2) the 270 pre-refactor rows store \*\*capitalised\*\* \`Personal\` (255) / \`Business\` (15), identical to \`account_category\`, so verbatim restores the historical shape byte-for-byte and lowercasing would have diverged from every existing row.
  \- \*\*\`owner_type\` stays NULL on pipeline-written rows, and that is correct, not a gap.\*\* The read path \`toOwnerType(row.owner_type, row.metadata?.business_personal)\` falls back to the metadata value and lowercases it, and the Biz/Pers filter plus the business-vs-personal aggregation both operate on the \*\*mapped\*\* \`ownerType\`, never on a server-side \`owner_type\` query (verified: no \`.eq('owner_type', …)\` anywhere). \`owner_type\` is written only by the manual UI toggle and by the 30 Dec backfill. Do not "fix" the NULLs.
  \- \*\*Still unproven, and the owner DECLINED a reprocess to prove it sooner\*\* (2026-12-30, "no not right now"). First proof is therefore the next statement to arrive naturally — its \`metadata.business_personal\` should read \`Business\`/\`Personal\` instead of \`null\`. Nothing was deleted, reprocessed or back-written; the 3,638 unclassified rows have no recoverable source and stay NULL.
\- \*\*CONSEQUENCE while it was broken: the owner's 30 Dec decision to classify Biz Black as Business was INERT.\*\* \`account_category = 'Business'\` is set on \`91ea3d22…\` (BizGrow \`1117\` deliberately left \`Personal\` — the two sibling business cards differ \*\*on purpose\*\*, do not "harmonise" them), but it never reaches the line items. \`account_category\` is \*\*1 Business / 29 Personal\*\*.
\- No back-write was done: \`owner_type\` set-count is \*\*275\*\* (270 backfilled + 5 manual test toggles), unchanged by this work.

\#\#\# Also this session

\- \*\*Client repo synced\*\* to \`7c5536b\`; app paths diff-empty against dev HEAD. \*\*Deployed 3×\*\*, final \`6b34acfd634ea147df432a1c\`.
\- \*\*Statement Explorer card cell\*\*: \`StatementCardCell\` deleted, \`BankCardIdentity\` in \`AccountCell.tsx\` is now the single implementation for both tables. Falls back to the account's last 4 only when verified — see that section above.
\- \*\*Gmail auto-forward setup prompt\*\* for the customer's own Claude: \`docs/project/GMAIL_AUTOFORWARD_SETUP_PROMPT.md\`, commit \`aa14b60\`. Contains no password (full tracked-tree and history scan clean). \*\*Lives only in the dev repo\*\* — \`docs/\` is excluded from the client repo by design.
\- \*\*Pre-existing, unresolved:\*\* \`card_last4\` \*\*3115 is duplicated\*\* — RBL World Plus (dashboard) and an \`UNKNOWN\` account (\`include_in_dashboard: false\`). That UNKNOWN row is the held-out auto-created account behind the 30 vs 29 gap, and 3115 is the same number the card-column fallback resolves \`XX15\` to. \*\*A duplicate last4 is exactly the \`AMBIGUOUS_ACCOUNT\` condition\*\* — resolve or delete it.

\---

\#\# Verified status as of 2026-12-30, 14:49 IST — END OF DAY, decisions register

Supersedes every section above where they disagree. \*\*This section is the day's DECISIONS and sequence; the detail sits in the three dated 2026-12-30 sections above and is not restated here.\*\* Everything below was verified against the live site or the live database, not inferred from a green build.

\#\#\# Owner decisions taken today — all SETTLED, do not reopen without asking

\| \# \| Decision \| Owner's words / basis \| Status \|
\| --- \| --- \| --- \| --- \|
\| 1 \| \*\*A fully-paid card STAYS VISIBLE, shown "Paid", sorted below every unpaid item\*\* — never removed \| a vanished card is indistinguishable from one that was never there \| Implemented \|
\| 2 \| \*\*The Paid group stays INSIDE the "Show all N payments" collapse\*\* \| the rule is that a paid card is never removed, not that it must occupy the collapsed summary \| Left as is, deliberately \|
\| 3 \| \*\*Statement Explorer uses the TWO-LINE card layout Transactions already had\*\* \| "why are we re-inventing the wheel" \| \`StatementCardCell\` deleted; \`BankCardIdentity\` is the single implementation \|
\| 4 \| \*\*Type and Status columns are NOT hidden\*\*; the table scrolls instead \| a scrollbar is discoverable, an absent column is not \| All 12 columns always render \|
\| 5 \| \*\*HDFC Biz Black 7616 is a BUSINESS card\*\*, holder \*\*Swati Periwal\*\* \| "business is in name of swati - but prakash handles it" \| \`account\_category='Business'\`; sibling BizGrow 1117 deliberately left Personal \|
\| 6 \| \*\*Use the password that WORKS; \`SWATI7616\` was the owner's own mis-recall\*\* \| "use the password which worked, i maybe wrong" \| \`SWAT1702\` stored. \`SWATI7616\` recorded nowhere. \*\*CLOSED\*\* \|
\| 7 \| \*\*\`parasventurez@gmail.com\` added to D's allow-list\*\* \| approved explicitly \| Applied, 1-thread dry run, no sweep \|
\| 8 \| \*\*Nine statement passwords in the CLIENT repo's git history: RISK ACCEPTED, no remediation\*\* \| repo is private, judged sufficient \| \*\*Do not quietly re-open\*\* \|
\| 9 \| \*\*No reprocess to prove the B/P source fix\*\* \| "no not right now" \| First proof is the next statement to arrive naturally \|
\| 10 \| \*\*Swati runs the Gmail auto-forward prompt herself\*\* \| "she will run it" \| Prompt written; awaiting her + Google's confirmation code \|
\| 11 \| \*\*Background refresh interval: 30 minutes\*\* \| asked for "live", then "10 mins is ok", then "or even 30 mins" — \*\*last word taken\*\* \| Live, `refetchInterval:18e5` confirmed in the deployed bundle \|

\#\#\# Sequence of the day

\*\*Morning\*\* — four customer-requested frontend changes + PWA, 2 migrations (\`owner\_type\`, \`card\_payments\`), and the \*\*paging data-loss fix\*\* (unrequested, and the most serious item of the day: every paged query ordered by a non-unique column, so a row could appear twice while another was never returned). \*\*Midday\*\* — card-cell reuse correction, drawer/table card-number mismatch fixed with a \*verified\* fallback, client repo synced (\`7c5536b\`), \`/install\` page. \*\*Afternoon\*\* — HDFC Biz Black 7616 onboarded end to end, D allow-list widened, \*\*Business/Personal found broken AT SOURCE and fixed\*\*. \*\*14:00–14:49\*\* — background polling, the Windows \`.ico\`, and the deploy.

\#\#\# What was learned today that will save time later

\- \*\*The Netlify MCP tool does NOT deploy\*\* — it returns a command that uploads \*\*whatever directory it runs in\*\*, and mints its own token. Run it from a pruned, scanned stage. \*\*This is the answer to the sanitisation problem and needs no token of our own.\*\* Full procedure: "DEPLOYING SAFELY" above.
\- \*\*A missing asset on this site returns \`200 text/html\`, not 404\*\* (SPA catch-all). \*\*A 200 never proves a file exists\*\* — check \`content\_type\` and byte size. This is the web-tier twin of the standing rule that HTTP 200 from n8n never means a row was saved.
\- \*\*OneDrive LOCKS \`docs/\`, \`deploy/\`, \`workflows/\`, \`supabase/\`, \`.claude/\` and \`FInal Stitch Designs/\`\*\* — they cannot be moved aside, cross-volume or same-volume. Tried twice, both failed, everything restored. \*\*Do not attempt this route again.\*\*
\- \*\*Tailwind's named \`max-w-*\` scale is shadowed by this app's \`--spacing-*\` tokens\*\* — it shipped a 66px-wide page to production today and \`innerText\` read perfectly while the layout was destroyed. Now standing rule \#6. \*\*Screenshot a new page before deploying it.\*\*
\- \*\*A fix can span two nodes.\*\* The B/P source fix needed both \`Structured Transactions\` \*\*and\*\* \`Canonical AI Transactions\` (the Gemini fallback); fixing only the obvious one would have left every fallback statement still writing \`null\` — a half-fix that looks complete.

\#\#\# Still open at end of day

\- \*\*B/P source fix is UNPROVEN\*\* — \`metadata->>'business\_personal'\` is populated on exactly 270 rows, the same September-only set. The count rising above 270 is the signal.
\- \*\*\`card\_last4\` 3115 duplicate — RESOLVED 2026-12-30 15:05 IST. See the dedicated section below.\*\*
\- \*\*No alerting.\*\* Unchanged, and still the biggest gap. \`docs/workflows/WORKFLOW\_WATCHDOG\_PLAN.md\`.
\- \*\*Security, unremediated:\*\* RLS off on \`application\_settings\`/\`audit\_logs\`/\`notifications\`; statement passwords returned to the browser in plaintext; 5 RPCs with mutable \`search\_path\`; service-role JWT rotation never confirmed; the anon policy grants full read AND write to anyone holding the site URL.
\- \*\*Not re-verified today:\*\* tablet/mobile widths, light mode, the Playwright e2e suite, and a real macOS Safari install. \*\*The 30-minute timer itself was not sat through\*\* — the wiring was proven at 5 s (4 refetches in 18 s) and the constant then restored.
\- Narrowing the \`parasventurez@gmail.com\` allow-list entry once auto-forwarding is live (auto-forward preserves the original \`From:\`, so it becomes unnecessary).

\---

\#\# Verified status as of 2026-12-30, 15:05 IST (duplicate \`card\_last4\` 3115 RESOLVED — and the cause will RECUR)

\#\#\# What the duplicate actually was

Two accounts carried \`card\_last4 = '3115'\`:
\- \`eaf5835e-594d-400a-bd7f-39b9df9f4fe8\` — \*\*RBL Bank Credit Card / World Plus\*\*, Prakash Singh, on the dashboard, \*\*21 statements, 86 line items\*\*, statement password stored. Created 2026-09-16. \*\*The real card.\*\*
\- \`8d2030e6-f717-4751-a0d3-ea59d3a77a20\` — \*\*"UNKNOWN Credit Card 3115"\*\*, \`institution_name = 'UNKNOWN'\`, \`include_in_dashboard: false\`, \*\*0 statements, 1 transaction\*\*, no password. \*\*Auto-created by Workflow C on 2026-12-23\*\*, its own \`notes\` naming alert \`1a2a3945412a0406\`.

\*\*It was NOT a second card.\*\* Proven from the source email, not inferred: message \`1a2a3945412a0406\`, sender \`RBLAlerts@rbl.bank.in\`, body verbatim — \*\*"INR1,287.00 spent at PAY\*SWIGGY FOOD on RBL Bank credit card (3115) on 23-12-2026"\*\*. The account's own auto-create note points at that same message, so note and email agree.

\#\#\# What was done

One transaction (\`0342ace0…\`, Swiggy ₹1,287, 23 Dec) was \*\*re-pointed\*\* to the real RBL card and its \`bank_name\` corrected \`UNKNOWN\` → \`RBL\`; the emptied account row was then \*\*deleted\*\*. Both in one transaction, the delete guarded by \`not exists\` checks against \`transactions\`, \`statements\` and \`card_payments\`. \*\*All three FKs to \`accounts\` are \`NO ACTION\`/\`RESTRICT\`, never \`CASCADE\*\*\* — so the delete could only ever succeed on a genuinely empty row. \*\*Nothing was deleted that held financial data.\*\*

\*\*Verified after, against the database:\*\* accounts carrying 3115 \*\*2 → 1\*\*; accounts with \`institution_name='UNKNOWN'\` \*\*0\*\*; \*\*zero duplicate \`card_last4\` groups remain\*\*; the transaction now reads \`RBL Bank Credit Card / World Plus / bank=RBL\`; \*\*\`transactions\` still 72 — nothing lost\*\*. Accounts \*\*30 → 29\*\* and \*\*\`vw_dashboard_accounts\` 29\*\*, so \*\*the long-standing 30-vs-29 held-out-account gap is now CLOSED\*\*: every account is on the dashboard and no auto-created row is awaiting confirmation.

\*\*Rollback\*\* (full pre-change JSON of both rows was captured before the change): re-insert the account row and set the transaction's \`account_id\` back to \`8d2030e6…\`, \`bank_name\` back to \`UNKNOWN\`.

\#\#\# ⚠️ THE CAUSE IS NOT FIXED AND WILL RECUR — Workflow C cannot identify RBL

\*\*Of 72 transactions ever recorded, RBL has 0\*\*, while \`bank_name='UNKNOWN'\` has exactly 1 — the RBL one. Meanwhile RBL has \*\*21 statements\*\*, so \*\*Workflow D knows RBL perfectly well and Workflow C does not.\*\*
\- \*\*This is a DIFFERENT failure from the 28 Dec IndusInd/IDFC one.\*\* Those were excluded at the \*poller\* — wrong sender domain, never let in. \*\*RBL gets in fine\*\* (\`rbl.bank.in\` matches the \`bank.in\` allow-list) and then fails \*inside the worker\* at \`Bank Detection\`, which returned \`UNKNOWN\`. Account resolution then matches on bank + last4, so \`UNKNOWN\`+3115 missed \`RBL\`+3115 and the auto-create path fired exactly as designed.
\- \*\*So the auto-create feature behaved correctly; the bank detection did not.\*\* The feature did its job — it saved the money rather than dropping it, and held the account out of the dashboard pending confirmation.
\- \*\*The next RBL alert will recreate "UNKNOWN Credit Card 3115" all over again.\*\* Deleting the row does not stop that. Expect the duplicate to return.
\- \*\*PARKED BY THE OWNER, 2026-12-30 — this is pending decision \*\*P1\*\*, settle later.\*\* Do not fix it ad hoc and do not re-raise it as a new finding. It is an n8n worker change and so is plan-doc-first per the standing rule. \*\*The \`Bank Detection\` node was NOT read this session\*\*, so whether RBL is absent from its bank list or present but not matching this alert's shape is \*\*unverified\*\*. Establish that first; the symptom above is what is proven, not the mechanism.

\---

\#\# New Development Philosophy

From this point onward

\- Prioritize delivering business functionality.  
\- Reuse existing architecture.  
\- Reuse existing components.  
\- Reuse existing domain models.  
\- Avoid repository-wide refactoring.  
\- Avoid introducing new architectural patterns unless absolutely necessary.  
\- Limit changes to the current module and shared reusable components only when required.

The architecture is considered frozen.

\---

\#\# Feature Development Rules

Architecture is frozen. For every future module

1\. Reuse existing components whenever possible.

2\. Reuse existing domain models.

3\. Reuse existing repositories.

4\. Reuse existing hooks.

5\. Do not duplicate business logic.

6\. Do not move folders — no folder restructuring.

7\. Do not rename modules.

8\. No project-wide refactoring unless explicitly requested — do not perform project-wide cleanup.

9\. Do not introduce new abstractions unless reused by multiple modules.

10\. One module at a time — build production-ready code only.

11\. Complete quality checks (build, typecheck, lint, tests, Playwright) before every commit.

12\. Wait for explicit approval before starting the next module.

\---

\#\# Authoritative Module Sequence

This table is the single source of truth for module order and commit scope. If any other section of this document (including the numbered "MODULE" contract headers in Parts 4–5) appears to disagree with this table, this table wins.

Completed

\| Module \| Name \| Status \|  
\| --- \| --- \| --- \|  
\| 1 \| Application Shell \| ✅ Done \|  
\| 2 \| Dashboard \| ✅ Done \|  
\| 3 \| Transactions \| ✅ Done \|  
\| 4 \| Statements \| ✅ Done \|

Upcoming — build in this order, one at a time, stopping for explicit approval between each

\| Module \| Name \| Purpose \|  
\| --- \| --- \| --- \|  
\| 5 \| Categories \| Master data for transaction categorization. \|  
\| 6 \| Merchants \| Merchant management and merchant-category mapping. \|  
\| 7 \| Clients \| Client master data and client assignment. \|  
\| 8 \| Accounts \| Bank account management. (Page exists but is currently orphaned from navigation — confirm before extending.) \|  
\| 9 \| Credit Cards \| Credit card management. (Substantially built — see "Verified status as of 2026-11-22".) \|  
\| 10 \| Analytics \| Historical insights and reporting. \|  
\| 11 \| Settings \| Superseded by Credentials module (plaintext password exposure is an open security gap — see "Verified status as of 2026-11-22"). \|  
\| 12A \| Supabase Integration \| Replace mock repositories with live Supabase repositories, Authentication, and Storage. No UI redesign. Done — all services (including the dashboard) use live Supabase repositories (verified 2026-11-23). \|  
\| 12B \| n8n Integration \| Connect and verify n8n Workflows C, D, E (see \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\` for canonical versions) against the live Supabase schema built in 12A. No UI redesign, no workflow changes beyond the approved node-count optimization and security remediation tracked in that register. \|

Deferred — not part of the current module sequence (Modules 1–11, plus 12A/12B) (see the "DEFERRED MODULES" note at the end of Part 5 for why, and what re-approval requires)

\- AI Review Center  
\- Global Search

\---

\#\# Module Development Process

Every future module follows exactly this process.

Step 1 — Review

\- PRODUCT\_DECISIONS.md  
\- CLAUDE.md  
\- COMPONENT\_LIBRARY.md  
\- DOMAIN\_ARCHITECTURE\_REPORT.md

Step 2 — Review the corresponding Stitch design.

Step 3 — Identify reusable components. Reuse before creating new components.

Step 4 — Implement only the current module.

Step 5 — Run Build, Typecheck, ESLint, Prettier, Unit Tests, Playwright.

Step 6 — Fix every issue.

Step 7 — Generate MODULEX\_REPORT.md.

Step 8 — Commit.

Step 9 — Push.

Step 10 — Stop. Wait for explicit approval before beginning the next module.

Steps 5, 8, and 9 above are governed in full mechanical detail by the "MODULE COMPLETION GIT PROTOCOL" in Part 6 — that section is the how-to; this list is the overall sequence. Do not duplicate its detail here.

\---

\# PROJECT OVERVIEW

Project Name

Finance Command Center

\---

\#\# Vision

Build a premium personal financial intelligence platform that automatically captures financial activity from Gmail and bank statements, categorizes transactions using AI, stores them in Supabase, and provides a world-class web dashboard for reconciliation, analytics, reporting, and financial insights.

The application is NOT a SaaS platform.

There is only one client.

The system is built specifically around one financial ecosystem.

Future multi-user support is optional.

\---

\#\# Primary Goals

Provide one place to manage

\- Credit Cards  
\- Savings Accounts  
\- Current Accounts  
\- OD Accounts  
\- Statements  
\- Merchant Intelligence  
\- AI Categorisation  
\- Financial Analytics

\---

The system should reduce manual bookkeeping by automating:

\- transaction extraction  
\- statement parsing  
\- merchant normalization  
\- categorization  
\- reconciliation

\---

\# PROJECT PHILOSOPHY

The application should feel like

Stripe Dashboard

\+

Linear

\+

Notion

\+

Modern Banking

NOT

Traditional ERP

NOT

Accounting Software

NOT

Bootstrap Admin Panel

\---

The interface should feel

Minimal

Premium

Fast

Clean

Professional

Calm

High Information Density

\---

Animations should be subtle.

Whitespace should be generous.

Every screen should have a clear hierarchy.

\---

\# EXISTING BACKEND (CRITICAL)

This project already has a working backend.

Claude MUST understand that this backend already exists.

The objective is NOT to redesign it.

The objective is to build a frontend around it.

\---

Current Architecture

\`\`\`  
Gmail

↓

n8n

↓

AI Extraction

↓

Merchant Memory

↓

AI Categorisation

↓

Supabase

↓

Finance Dashboard  
\`\`\`

\---

\*\*Historical note:\*\* the three workflows were originally planned as "Workflow A/B/C" below. The real, currently-live automation is Workflows \*\*C, D, E\*\* — see the corrected "n8n INTEGRATION" section in Part 3 and \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\` for the authoritative current description, canonical versions, and live n8n IDs. The diagrams immediately below are kept for historical context on the original architecture intent only — do not use them as the current source of truth for what each workflow does.

\---

Workflow A (historical name — see note above)

Transaction Email Processing

\`\`\`  
Gmail

↓

Normalize Email

↓

Merchant Lookup

↓

AI Categorisation

↓

Deduplication

↓

Supabase

↓

Processed Label  
\`\`\`

\---

Workflow B (historical name — see note above)

Statement Processing

\`\`\`  
Statement Email

↓

Save PDF

↓

Google Drive

↓

PDF Parser

↓

AI Extraction

↓

Normalize

↓

Supabase

↓

Statement Linked  
\`\`\`

\---

Workflow C (historical name — see note above)

Merchant Learning

\`\`\`  
Transaction Saved

↓

Merchant Lookup

↓

Known Merchant?

↓

YES

↓

Reuse Category

↓

NO

↓

AI Classification

↓

Merchant Memory Updated  
\`\`\`

\---

These workflows already work.

Do not redesign them beyond the approved node-count optimization and security remediation tracked in \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\`.

\---

\# WHAT CLAUDE MUST NEVER CHANGE

Unless explicitly instructed.

Never redesign

\- Gmail Processing  
\- n8n Architecture  
\- Statement Parser  
\- Merchant Learning  
\- AI Categorisation Flow  
\- Existing Supabase Tables  
\- Existing Labels  
\- Existing Database Relationships

Never replace working systems.

Always extend.

\---

\# DEVELOPMENT PRINCIPLES

Every implementation should follow

Single Responsibility Principle

Composition over inheritance

Reusable Components

Separation of Concerns

Type Safety

Accessibility

Performance

Maintainability

\---

Never duplicate logic.

Never duplicate components.

Never duplicate SQL.

\---

\# TECHNOLOGY STACK

Frontend

React 19

TypeScript

Vite

Tailwind CSS

shadcn/ui

TanStack Query

TanStack Table

React Hook Form

Zod

Recharts

Framer Motion

Lucide Icons

React Router

\---

Backend

Supabase

PostgreSQL

SQL Views

RPC

Edge Functions

Supabase Auth

Storage

\---

Automation

n8n

Gemini

Claude

OpenAI

Google Drive

Gmail

\---

Development

GitHub

VS Code

Claude Code

Docker

Google Stitch

\---

\# TECHNOLOGIES NOT ALLOWED

Do NOT introduce these without approval.

Redux

Bootstrap

Material UI

Ant Design

jQuery

Moment.js

Styled Components

CSS Modules

Axios

MobX

Class Components

JavaScript (new files)

Use TypeScript.

\---

\# PROJECT STRUCTURE

\`\`\`  
finance-command-center/

src/

    app/

    pages/

    layouts/

    components/

    hooks/

    services/

    stores/

    lib/

    types/

    utils/

    styles/

supabase/

    migrations/

    functions/

    views/

    rpc/

tests/

docs/

public/  
\`\`\`

\---

Folder Responsibilities

app/

Application entry

Routing

Providers

\---

pages/

Only page composition.

No business logic.

\---

components/

Reusable UI.

\---

hooks/

Business logic.

Fetching.

State.

\---

services/

Supabase communication.

Never query Supabase directly inside components.

\---

stores/

Global UI state only.

Never server state.

\---

utils/

Pure helper functions.

\---

types/

All interfaces.

No duplicated types.

\---

supabase/

SQL

Views

RPC

Functions

Migrations

\---

\# APPLICATION ARCHITECTURE

\`\`\`  
React Pages

↓

Components

↓

Hooks

↓

Services

↓

Supabase Client

↓

SQL Views

↓

Tables  
\`\`\`

Never skip layers.

\---

\# STATE MANAGEMENT

Server State

TanStack Query

\---

Global UI State

Zustand

\---

Local State

React

\---

Never duplicate server state in Zustand.

\---

\# ROUTING

Routes

/

Dashboard

/transactions

/transactions/:id

/statements

/statements/:id

/categories

/merchants

/merchants/:id

/clients

/accounts

/accounts/:id

/credit-cards

/analytics

/credentials (replaces the originally-planned /settings — \`src/pages/Settings.tsx\` was removed 2026-09-17 in favor of this; see "Verified status as of 2026-11-22")

\---

Route order above follows the Authoritative Module Sequence. \`/ai-review\` and a dedicated global-search route are intentionally omitted — see "DEFERRED MODULES" at the end of Part 5.

\---

Every route should lazy load.

\---

\# SESSION CONTINUITY RULE

Every coding session begins by

1 Reading CLAUDE.md

2 Understanding current module

3 Reviewing previous implementation

4 Identifying incomplete work

Only then start coding.

Never assume.

Always verify.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#  
\#  
\# PART 2  
\#  
\# CODING STANDARDS  
\#  
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# TYPESCRIPT

Always use

Strict Mode

Interfaces

Explicit types

Readonly where appropriate

Enums sparingly

Generics when useful

Avoid

any

unknown unless necessary

Type assertions unless unavoidable

\---

\# REACT

Always

Functional Components

Hooks

Composition

Named exports

Reusable Components

Memoization where useful

Lazy loading

Error Boundaries

\---

Never

Class Components

Business logic inside JSX

Massive files

Deep prop drilling

\---

Target

One responsibility per component.

\---

\# COMPONENT STANDARDS

Every component should have

Props Interface

Documentation comment

Loading State

Error State

Empty State

Accessibility

Responsive Layout

Dark Mode

\---

Preferred structure

\`\`\`tsx  
interface Props {}

export function Component() {

return ()

}  
\`\`\`

\---

\# FILE SIZE

Preferred

\<200 lines

Acceptable

300

Maximum

500

If larger

Split component.

\---

\# HOOK STANDARDS

Hooks own

Fetching

Mutation

Caching

Transformation

Validation

\---

Naming

useDashboard()

useTransactions()

useAccounts()

useStatements()

useMerchants()

useAnalytics()

\---

Never fetch inside components.

\---

\# SERVICE LAYER

Every API call

↓

Service

↓

Hook

↓

UI

Never

Component

↓

Supabase

\---

\# ERROR HANDLING

Every request must support

Loading

Empty

Error

Retry

Timeout

\---

Never silently ignore errors.

\---

\# UI DESIGN PRINCIPLES

The application should feel

Premium

Fast

Minimal

Calm

Professional

\---

Spacing

Use 8px spacing scale.

Never random margins.

\---

Cards

Rounded

Soft shadows

Subtle borders

No excessive colors.

\---

Icons

Lucide only.

\---

Buttons

Primary

Secondary

Ghost

Danger

Icon

Loading

\---

\# TABLES

TanStack Table

Always

Sorting

Filtering

Pagination

Column visibility

Sticky Header

Resizable Columns

Search

CSV Export

Virtualization for large datasets

\---

\# CHARTS

Use

Recharts

Charts

Line

Area

Bar

Donut

Sparkline

Stacked

Never use 3D charts.

\---

\# FORMS

Always

React Hook Form

\+

Zod

Validation

Never uncontrolled forms.

\---

\# ACCESSIBILITY

Every component must support

Keyboard Navigation

ARIA Labels

Focus Indicators

Screen Readers

High Contrast

Semantic HTML

\---

\# RESPONSIVE

Support

Desktop

Tablet

Mobile

Never desktop-only.

\---

\# DARK MODE

Every component must support

Light

Dark

System

\---

Never hardcode colors.

Always use design tokens.

\---

\# ANIMATIONS

Use

Framer Motion

Duration

150–250ms

Subtle

No flashy animations.

\---

\# LOADING STATES

Every page

Skeleton

Spinner only for very small areas.

\---

\# EMPTY STATES

Every module should have

Illustration

Explanation

Primary Action

\---

\# PERFORMANCE

Lazy load pages.

Virtualize large tables.

Memoize expensive components.

Use SQL Views.

Avoid unnecessary re-renders.

\---

\# DEFINITION OF CODE QUALITY

Claude should never stop after "it works."

Every feature must be

Compiled

Linted

Typed

Responsive

Accessible

Testable

Reusable

Production Ready

Only then is a task considered complete.  
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#  
\#  
\# PART 3  
\#  
\# DATABASE STANDARDS  
\#  
\# SUPABASE  
\#  
\# SQL VIEWS  
\#  
\# RPC FUNCTIONS  
\#  
\# EDGE FUNCTIONS  
\#  
\# n8n INTEGRATION  
\#  
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# DATABASE PHILOSOPHY

The database is the Single Source of Truth.

Claude MUST NOT duplicate business logic inside React.

Business logic belongs in one of the following layers:

1\. PostgreSQL SQL Views  
2\. PostgreSQL RPC Functions  
3\. Supabase Edge Functions  
4\. n8n Automation

Never inside React Components.

React is only responsible for presentation.

\---

\# DATABASE RESPONSIBILITIES

n8n

↓

Extract Data

Normalize Data

Categorize Data

Save Data

↓

Supabase Tables

↓

SQL Views

↓

React

\---

Never reverse this architecture.

\---

\# EXISTING DATABASE

Live schema confirmed 2026-11-22, re-verified 2026-11-23, against Supabase project \`fincommand\` (\`cnxfrlirhycbqnwfxvpm\`): \*\*12 tables total\*\*. All of the originally-listed tables plus all of the originally-planned "NEW TABLES" already exist, plus one new table (\`api\_keys\`) added 2026-11-23 — there is no remaining "to be added" set.

\`transactions\`, \`statement\_transactions\`, \`processed\_messages\`, \`merchant\_memory\`, \`banks\`, \`categories\`, \`email\_sources\`, \`accounts\`, \`statements\`, \`clients\`, \`application\_settings\`, \`audit\_logs\`, \`notifications\`, \`api\_keys\`.

\`api\_keys\` (added 2026-11-23, migration \`add\_api\_keys\_table\`): write-only third-party API key storage (currently \`gemini\_api\_key\`, 1 row). RLS \*\*enabled\*\* — unlike the 3 tables flagged below, this one is not an open gap. Authenticated users can set a value but the repository/view layer never returns it; n8n's \`Load API Keys\` node reads it with the service-role key, not the anon key.

(Note: \`monthly\_summaries\` is implemented as a \*\*view\*\*, not a table — see "REQUIRED SQL VIEWS" below. Do not recreate it as a table.)

These tables must NOT be redesigned.

Only extend them through approved migrations.

\*\*Open security gap:\*\* \`application\_settings\`, \`audit\_logs\`, and \`notifications\` currently have \*\*RLS disabled\*\* — confirmed by the Postgres security linter, fully exposed to the anon key. This has NOT been remediated. Do not blindly apply the same RLS policy to all three; each table's actual ownership/access model must be reasoned through first (see Task 5A in the Phase 1 workflow-consolidation brief). Present the remediation SQL to the user before applying it.

\---

\# NEW TABLES

All tables originally planned here (\`accounts\`, \`statements\`, \`clients\`, \`audit\_logs\`, \`notifications\`, \`application\_settings\`) have already been created — see "EXISTING DATABASE" above, which is now the complete table list. This section is kept only as a historical record that these were additions beyond the original 8 tables, not a pending-work list.

Every migration must be reversible.

Never modify production tables directly.

Always create migrations.

\---

\# MIGRATION RULES

Every schema change requires

Migration

↓

Review

↓

Test

↓

Deployment

Never manually edit production schema.

\---

\# DATABASE NAMING

Tables

snake\_case

Columns

snake\_case

Views

vw\_\<module\>\_\<name\>

Example

vw\_transactions

vw\_dashboard\_summary

vw\_account\_health

Materialized Views

mv\_\<module\>\_\<name\>

RPC

rpc\_\<action\>

Indexes

idx\_\<table\>\_\<column\>

Foreign Keys

fk\_\<table\>\_\<column\>

Primary Keys

pk\_\<table\>

\---

\# UUID RULES

Every primary key

UUID

Generated by PostgreSQL

Never generate IDs inside React.

\---

\# TIMESTAMPS

Every table should contain

created\_at

updated\_at

Where appropriate

deleted\_at

Never physically delete important financial data.

Use soft deletes where required.

\---

\# DATABASE CONSTRAINTS

Always enforce

NOT NULL

CHECK Constraints

Foreign Keys

Unique Constraints

Never rely solely on frontend validation.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# SQL VIEW RULES

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

The frontend should consume SQL Views instead of raw tables whenever possible.

Benefits

Single Source of Truth

Centralized Business Logic

Cleaner React

Better Performance

\---

Allowed

React

↓

Service

↓

SQL View

\---

Avoid

React

↓

Join Multiple Tables

\---

Never calculate

Monthly Spend

Dashboard Totals

Cash Flow

Category Statistics

Merchant Statistics

inside React.

Those belong in SQL Views.

\---

\# REQUIRED SQL VIEWS

\*\*Correction, 2026-11-22:\*\* the list below is the original target list, not the live one. The actual 27 live views (confirmed by direct query against project \`fincommand\`) are: \`monthly\_summaries\`, \`vw\_account\_analytics\`, \`vw\_account\_health\`, \`vw\_account\_summary\`, \`vw\_account\_transactions\`, \`vw\_accounts\`, \`vw\_cashflow\`, \`vw\_categories\`, \`vw\_category\_spend\`, \`vw\_client\_summary\`, \`vw\_client\_top\_categories\`, \`vw\_client\_top\_merchants\`, \`vw\_credit\_card\_utilization\` (not \`vw\_credit\_utilization\`), \`vw\_dashboard\_accounts\`, \`vw\_dashboard\_due\_cards\`, \`vw\_dashboard\_summary\`, \`vw\_merchant\_spend\`, \`vw\_merchant\_transactions\`, \`vw\_merchants\`, \`vw\_monthly\_spend\`, \`vw\_statement\_summary\`, \`vw\_statement\_transactions\`, \`vw\_statements\`, \`vw\_transaction\_details\`, \`vw\_transaction\_search\`, \`vw\_transaction\_trends\`, \`vw\_transactions\`. All 27 are \`SECURITY DEFINER\`. There is no \`vw\_ai\_\*\`, \`vw\_global\_search\`, \`vw\_system\_health\`, or \`vw\_settings\_\*\` view — those were never built, consistent with AI Review and Global Search being deferred (see Part 5) and Settings being replaced by Credentials. Before building a new view, check this list first; before assuming a planned view below exists, verify it against this list, not the plan.

\---

Original target list (kept for intent/grouping context only — see correction above for what actually exists):

Dashboard

vw\_dashboard\_summary

vw\_dashboard\_accounts

vw\_dashboard\_cashflow

vw\_dashboard\_due\_cards

Transactions

vw\_transactions

vw\_transaction\_details

vw\_transaction\_search

vw\_transactions\_review

vw\_transactions\_duplicates

Accounts

vw\_accounts

vw\_account\_summary

vw\_account\_transactions

vw\_account\_trends

vw\_account\_health

Statements

vw\_statements

vw\_statement\_summary

vw\_statement\_transactions

vw\_statement\_processing

vw\_statement\_reconciliation

vw\_statement\_metrics

Analytics

vw\_monthly\_spend

vw\_cashflow

vw\_category\_spend

vw\_merchant\_spend

vw\_account\_analytics

vw\_credit\_utilization

vw\_transaction\_trends

Merchant

vw\_merchants

vw\_merchant\_details

vw\_merchant\_transactions

vw\_merchant\_analytics

AI

vw\_ai\_review

vw\_ai\_review\_summary

vw\_ai\_accuracy

Search

vw\_global\_search

System

vw\_system\_health

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# RPC FUNCTIONS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

RPC should be used when

Business Logic

↓

Needs Parameters

OR

Requires Complex Processing

\---

Examples (illustrative pattern — NOT the actual function names, see below)

rpc\_search()

rpc\_merge\_merchants()

rpc\_detect\_duplicates()

rpc\_generate\_monthly\_summary()

rpc\_dashboard\_summary()

rpc\_recalculate\_health()

rpc\_refresh\_materialized\_views()

rpc\_statement\_reconciliation()

\---

\*\*Actual live RPC functions\*\* (confirmed 2026-11-22, re-verified 2026-11-23, project \`fincommand\`) — 5 total, none following the \`rpc\_\*\` naming convention above:

\`lookup\_merchant\`, \`upsert\_merchant\_memory\`, \`fn\_resolve\_merchant\_default\_category\`, \`set\_updated\_at\`, \`start\_statement\` (added 2026-11-23, migration \`add\_start\_statement\_function\`; called by Workflow D's worker to begin a statement-processing run).

All 5 currently have a mutable \`search\_path\` (a Postgres linter WARN, not yet remediated) — set \`search\_path\` explicitly on each when next modifying them.

\---

Never use RPC for simple CRUD.

Use SQL Views whenever possible.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# MATERIALIZED VIEWS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Use Materialized Views for

Dashboard

Analytics

Monthly Spend

Category Spend

Merchant Spend

Cashflow

Credit Utilization

Refresh

Every 5–10 minutes.

Never refresh synchronously from React.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# EDGE FUNCTIONS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Edge Functions should be used only when SQL cannot solve the problem.

Recommended use cases

Webhook Validation

Complex Business Logic

AI Integrations

Secure API Calls

PDF Processing (future)

Secret Management

Never expose secrets to React.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# SUPABASE SERVICE LAYER

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Components must NEVER access Supabase directly.

Correct

React Component

↓

Hook

↓

Service

↓

Supabase

Wrong

React

↓

Supabase

\---

Example Folder

services/

dashboard.service.ts — live Supabase (verified 2026-11-23; the earlier "still mock" note was stale)

transactions.service.ts — live Supabase

accounts.service.ts — live Supabase

statements.service.ts — live Supabase

merchant.service.ts — live Supabase

analytics.service.ts — live Supabase

credentials.service.ts — live Supabase (new, backs the Credentials module; see the plaintext-password gap noted under "Verified status as of 2026-11-22" and "n8n INTEGRATION")

(\`settings.service.ts\` was not built — Settings was replaced by Credentials, see "Verified status as of 2026-11-22")

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# TANSTACK QUERY

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Every module owns its own Query Keys.

dashboard

transactions

accounts

statements

analytics

merchant

search

settings

ai-review

Invalidate only affected queries.

Never invalidate everything.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# DATABASE SECURITY

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Never expose

Service Role Keys

AI Prompts

Parser Metadata

OAuth Tokens

Internal Logs

Raw Gmail Messages

Use Environment Variables.

\*\*Open as of 2026-11-22 — not yet remediated:\*\* a live Supabase service-role JWT is hardcoded in plaintext in an n8n workflow node, and the Credentials module currently returns bank/credit-card statement passwords to the browser in plaintext. Both violate this rule today. See "n8n INTEGRATION" below and "Verified status as of 2026-11-22" near the top of this document for what each requires.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# n8n INTEGRATION

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\*\*Corrected 2026-11-22.\*\* The real workflow identities are \*\*C, D, E\*\*, not A/B/C — the section above ("EXISTING BACKEND") kept the old A/B/C names for historical context only. This section is the current source of truth. The backend automation exists and works; Claude is not responsible for redesigning it, only for the specific, approved node-count optimization and security fixes tracked in \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\`. Claude otherwise consumes its output.

\---

Workflow C — Gmail Transaction Email Processing

Produces: \`transactions\`, \`merchant\_memory\`, \`processed\_messages\`

Canonical: Phase 8 (\`workflows/active/Workflow C - Phase 8 (canonical).json\`, live n8n ID \`BOZ47nx7DBtFFmXL\`, 55 nodes). Frozen rollback copy in \`workflows/canonical/\`.

\---

Workflow D — Credit Card Statement Processing (CC Parser + Gemini fallback)

Produces: \`statements\`, \`statement\_transactions\`, \`transactions\`

Canonical: Phase 11.1 (\`workflows/active/Workflow D - Phase 11.1 (canonical).json\`, live n8n ID \`iNs91Jxbx3OUIgq2\`, 80 nodes). Frozen rollback copy in \`workflows/canonical/\`. This is the most complex of the three and has known outstanding bugs — see the register.

\---

Workflow E — Bank Account Statement Processing

Produces: \`statements\`, \`statement\_transactions\`, \`transactions\`

Canonical: Phase 1, the only version that exists (\`workflows/active/Workflow E - Phase 1 (canonical).json\`, live n8n ID \`T2rq9vPWeOwbgFvS\`, 78 nodes). Deliberately a separate workflow from D — do not merge E into D. Currently blocked on a placeholder Gmail label; see the register.

\---

\*\*Live status (updated 2026-11-23, verified end to end via real Gmail triggers):\*\* the three canonical workflows (\`BOZ47nx7DBtFFmXL\` C, \`iNs91Jxbx3OUIgq2\` D, \`T2rq9vPWeOwbgFvS\` E) remain \`active: false\` and frozen. What actually runs is a **poller → worker** pair per pipeline, derived from the canonical C/D (the canonical files are not modified):

\- Pollers (schedule, every 2 min): C \`g5bMaNEel7dHIz49\`, D \`FzNXkwAb7NSQJMpb\`. They list INBOX emails (last 14 days), then a **Loop One Email At A Time** node calls the worker once per email, strictly sequentially (parallel calls caused a dedupe race). Retry sweep: at most once per 5 min per email, max 3 attempts, then the Gmail label \`FCC Needs Review\` (\`Label_1\`) is added and the email is no longer retried. Success moves the mail out of the Inbox, so anything left in the Inbox is pending/failed. To reprocess a tagged email: remove the label and put it back in the Inbox.
\- Workers (webhook, one execution per email): C \`YzRE1XBEPU9uGgFw\` (\`/webhook/fcc-c-ingest?id=<gmailMessageId>\`), D \`12rHwNuiRESxSlXq\` (\`/webhook/fcc-d-ingest?id=<gmailMessageId>\`). Per-item lookups use \`Accept: application/vnd.pgrst.object+json\` with neverError + JSON response format.
\- **Duplicate detection (C):** same \`source_message_id\`, OR same card + day + amount + merchant (case-insensitive) + \`transaction_time\`. \`transactions.transaction_time\` (nullable \`time\`, added by migration \`add_transactions_transaction_time\` on 2026-11-23) is parsed from the alert body (forwarded-message header times are ignored). If either side has no time, the match falls back to card + day + amount + merchant. Two genuine identical purchases at different times are therefore both kept; a re-forward of the same alert (same printed time) is dropped. Rollback: \`alter table public.transactions drop column transaction_time;\`
\- **Card number aliasing (D):** \`accounts.source_card_last4\` holds a reissued/previous number (e.g. ICICI "0016" is the Sapphiro 7010 card); D's account validation matches \`card_last4\` OR \`source_card_last4\`.
\- **Node reduction (2026-11-23):** C worker now 29 nodes, D worker **54** (both load Gemini key from Supabase `api_keys` via a `Load API Keys` node; D uses RPC `start_statement`) (was 55 / 80 after dedupe of dead nodes: 36 / 63). Redacted exports of the live pollers/workers: `workflows/active/Workflow {C,D} - {Poller,Worker} (live 2026-11-23).json`. Plan/results: `docs/workflows/NODE_REDUCTION_PLAN.md`; playbook skill: `.claude/skills/n8n-node-reduction/SKILL.md`. Labels are now moved with one Gmail `modify` HTTP call.
\- **D worker HTTP-500 fix + dead-branch deletion (2026-11-23, later the same day):** the "already processed" duplicate-statement short-circuit returned HTTP 500 to the webhook caller despite the n8n execution itself succeeding, because `Ingest Webhook` used `responseMode: lastNode` (whichever node happened to run last decided the response). Fixed by switching to `responseMode: responseNode` plus an explicit `Respond OK` node wired from every true terminal node (56→57 nodes). While tracing this, found and deleted a genuinely dead 3-node branch (`Code in JavaScript1 → Merge Statement + PDF → Split Out`, unreachable from the real save path) (57→54 nodes, the current live count above). Both changes verified live by re-firing the same already-processed message and confirming `HTTP 200`. Fresh timestamped exports: `workflows/active/Workflow {C,D} - Worker (live 2026-11-23_2218).json` — these, plus the unchanged pollers, are the 4 files now in `workflows/active/`; the prior same-day worker exports and the 3 canonical files moved to `workflows/archive/` (canonical files only moved, never edited).
- Workflow E is deferred — not yet tested end to end.
\- Operational notes: n8n public REST API used for deploys (workflows are PUT with name/nodes/connections/settings only); workers/pollers still carry the hardcoded Supabase service-role JWT (see Security below) — rotation is deferred and tracked in \`docs/workflows/E2E_STATUS_2026-11-23.md\`. Full proof, test data and cleanup SQL are in that file.

\*\*CC Parser microservice\*\* (separate repo: \`cc-parser-api\`, FastAPI, Dockerized on port 8000) is the shared parsing backend Workflows D and E both call. It already supports both response shapes — credit-card (\`EnrichedStatement\`: \`data.transactions\`, \`narration\`, \`card\_number\`) and bank-account (\`BankAccountStatement\`: \`data.statement\_transactions\`, \`raw\_description\`, \`account\_last4\`) — across 17 supported banks. Statement parsing for both account types is NOT new work; it already exists. The repo also holds \`Card Registry - Prakash Singh.xlsx\`, the source of record for bank/credit-card statement passwords — use it to resolve Workflow D/E's missing credential configurations; never invent a password.

\*\*Node-count optimization constraint (user decision, 2026-11-22):\*\* target fewer than 20 active nodes per workflow where practical, achieved \*\*without\*\* sub-workflows and \*\*without\*\* large multi-purpose Code nodes (both explicitly ruled out — concern was long-run debuggability). Approach instead: replace long Set/IF/Switch chains with several small, single-purpose, clearly-named Code nodes (one per logical step), keeping native nodes for I/O. Realistic expectation: Workflow D likely lands near 25-35 nodes rather than strictly under 20, given its preserved business logic; C and E have a better chance of landing near or under 20. Full detail in \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\`.

\*\*Security (open, unresolved as of 2026-11-22):\*\* a live Supabase service-role JWT was found hardcoded in plaintext in an n8n node belonging to a decoy workflow ("Workflow C - Production Ready", NOT the canonical Phase 8) — this key must be rotated via the Supabase dashboard and never assumed safe just because a file was redacted. All three canonical workflows must move their Supabase credential off hardcoded headers and onto a managed n8n credential.

Never rewrite Workflow C, D, or E beyond what \`docs/workflows/WORKFLOW_VERSION_REGISTER.md\` explicitly tracks as approved. Only build interfaces around them.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\# DATA FLOW

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Gmail

↓

n8n

↓

AI Extraction

↓

Merchant Memory

↓

Categorisation

↓

Supabase

↓

SQL Views

↓

Hooks

↓

Components

↓

User

↓

Update

↓

Supabase

↓

Merchant Learning

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#  
\#  
\# PART 4  
\#  
\# MODULE IMPLEMENTATION CONTRACTS  
\#  
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Every module follows

Goal

Pages

Components

Hooks

Services

Views

Definition of Done

Out of Scope

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 1

APPLICATION SHELL

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Create application framework.

Includes

Sidebar

Header

Routing

Theme

Authentication Layout

Notification Area

Breadcrumbs

Global Search Placeholder

No business logic.

\---

Files

layouts/

AppShell.tsx

Sidebar.tsx

TopNav.tsx

PageContainer.tsx

\---

Definition of Done

Responsive

Dark Mode

Keyboard Accessible

Lazy Loaded

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 2

DASHBOARD

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Provide an executive overview of the user's financial position.

Data Sources

vw\_dashboard\_summary

vw\_dashboard\_accounts

vw\_dashboard\_cashflow

vw\_dashboard\_due\_cards

vw\_ai\_review\_summary

Required Components

DashboardHeader

KPICard

CashFlowChart

AccountCard

RecentTransactions

DuePayments

AIReviewWidget

StatementWidget

QuickActions

Hooks

useDashboard()

Services

dashboard.service.ts

Features

Real-time KPI Cards

Cash Flow

Monthly Spend

Recent Transactions

Account Summary

Upcoming Due Dates

Pending Reviews

Pending Statements

System Status

Acceptance Criteria

✓ Dashboard loads under 2 seconds

✓ Responsive

✓ Uses SQL Views only

✓ No Mock Data

✓ Loading States

✓ Error States

✓ Empty States

Out of Scope

Editing Transactions

Merchant Rules

Settings

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 3 — ✅ DONE

TRANSACTIONS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Provide the primary financial ledger.

Pages

/transactions

/transactions/:id

Views

vw\_transactions

vw\_transaction\_details

vw\_transaction\_search

vw\_transactions\_review

vw\_transactions\_duplicates

Components

TransactionTable

TransactionDrawer

CategoryEditor

MerchantEditor

SearchToolbar

BulkActions

ReviewPanel

DuplicatePanel

Hooks

useTransactions()

Services

transactions.service.ts

Features

Sorting

Filtering

Search

CSV Export

Bulk Categorisation

Manual Edit

Review Queue

Duplicate Detection

Audit History

Acceptance Criteria

50,000+ rows supported

Virtualized Table

Column Visibility

Fast Search

Optimistic Updates

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 4 — ✅ DONE

STATEMENTS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Manage imported bank statements.

Pages

/statements

/statements/:id

Views

vw\_statements

vw\_statement\_summary

vw\_statement\_transactions

vw\_statement\_processing

vw\_statement\_reconciliation

vw\_statement\_metrics

Components

StatementTable

StatementSummary

PDFViewer

Timeline

ReconciliationCard

MetricsCard

TransactionTable

Hooks

useStatements()

Services

statements.service.ts

Features

Statement List

Processing Status

Timeline

PDF Viewer

Transaction Matching

Reconciliation

Warnings

Metrics

Acceptance Criteria

PDF Viewer Responsive

Fast Loading

Statement Metrics

Reconciliation Accuracy

No Duplicate Transactions

Out of Scope

Statement Parsing

Email Download

PDF Extraction

These already exist in n8n.

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

END OF PART 4

Modules 1–4 above are complete (see the Authoritative Module Sequence table in "PROJECT PHASE: FEATURE DEVELOPMENT MODE" near the top of this document). The next section continues with the upcoming modules, in build order:

MODULE 5 Categories

MODULE 6 Merchants

MODULE 7 Clients

MODULE 8 Accounts

MODULE 9 Credit Cards

MODULE 10 Analytics

MODULE 11 Settings

MODULE 12A Supabase Integration

MODULE 12B n8n Integration

followed by a Deferred Modules note, then Testing, Git Workflow, Deployment, Session Continuity and Definition of Done.

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#  
\#  
\# PART 5  
\#  
\# MODULE IMPLEMENTATION CONTRACTS  
\#  
\# Categories  
\#  
\# Merchants  
\#  
\# Clients  
\#  
\# Accounts  
\#  
\# Credit Cards  
\#  
\# Analytics  
\#  
\# Settings  
\#  
\# Supabase Integration  
\#  
\# n8n Integration  
\#  
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Every module follows the same implementation contract.

Goal

Pages

Components

Hooks

Services

SQL Views

Business Rules

Acceptance Criteria

Out of Scope

Definition of Done

Never implement features outside the current module.

Complete the current module before starting another.

Build in the exact order given in the Authoritative Module Sequence table. Stop after each module and wait for explicit approval before beginning the next (per the Module Development Process, Step 10).

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 5

CATEGORIES

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Master data for transaction categorization.

Domain model

\`domain/Category.ts\` (\`Category\`) already exists — reuse, do not fork.

Contract status

Pages, Components, Hooks, Services, Views, Features, Business Rules, Acceptance Criteria, and Out of Scope are NOT yet fully scoped. They are to be defined at Step 1–3 of the Module Development Process, immediately before implementation begins, following the same contract format as every module above — not invented here in advance.

Provisional naming (mechanical convention only, not a design decision)

useCategories() — hook

categories.service.ts — service

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 6

MERCHANTS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Purpose (per the updated roadmap)

Merchant management and merchant-category mapping.

Page/nav display name remains "Merchant Center" (per PRODUCT\_DECISIONS.md's approved sidebar); commit scope is \`module-6\` / \`merchants\`.

Goal

Create a Merchant Intelligence Center.

This is not simply a lookup table.

It is the learning engine of the application.

Pages

/merchants

/merchants/:id

Views

vw\_merchants

vw\_merchant\_details

vw\_merchant\_transactions

vw\_merchant\_analytics

vw\_merchant\_review

Components

MerchantTable

MerchantProfile

MerchantAnalytics

MerchantHistory

AliasManager

CategoryEditor

MergeDialog

LearningHistory

ConfidenceBadge

Hooks

useMerchants()

Services

merchant.service.ts

Features

Merchant Search

Merchant Profile

Aliases

Merchant Statistics

Transaction History

Category Rules

Confidence Score

Merchant Merge

Merchant Notes

Learning Timeline

Future

Merchant Logos

Merchant Website

Merchant Type

Business Rules

Merchant Memory is authoritative.

Manual corrections improve future categorisation.

Never overwrite historical data.

Merge should preserve audit history.

Acceptance Criteria

Search under 300ms

Virtualized table

Duplicate detection

Responsive layout

Out of Scope

AI Categorisation Logic

n8n Merchant Learning

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 7

CLIENTS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Client master data and client assignment.

Domain model

\`domain/Client.ts\` (\`Client\`) already exists — reuse, do not fork.

Contract status

Pages, Components, Hooks, Services, Views, Features, Business Rules, Acceptance Criteria, and Out of Scope are NOT yet fully scoped. They are to be defined at Step 1–3 of the Module Development Process, immediately before implementation begins, following the same contract format as every module above — not invented here in advance.

Provisional naming (mechanical convention only, not a design decision)

useClients() — hook

clients.service.ts — service

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 8

ACCOUNTS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Provide a complete overview of every financial account.

Pages

/accounts

/accounts/:id

Views

vw\_accounts

vw\_account\_summary

vw\_account\_transactions

vw\_account\_trends

vw\_account\_health

Components

AccountCard

AccountSummary

BalanceHistory

TransactionTable

HealthCard

StatementHistory

Hooks

useAccounts()

Services

accounts.service.ts

Features

Balance

Credit Utilization

Health Score

Statements

Recent Transactions

Monthly Trends

Acceptance Criteria

No duplicate queries

All charts responsive

Virtualized transaction list

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 9

CREDIT CARDS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Credit card management.

Credit Cards is a standalone module — per PRODUCT\_DECISIONS.md, do not merge it into Accounts.

Domain model

\`domain/CreditCard.ts\` (\`KNOWN\_CARD\_NETWORKS\`, \`CardNetwork\`) already exists — reuse, do not fork.

Contract status

Pages, Components, Hooks, Services, Views, Features, Business Rules, Acceptance Criteria, and Out of Scope are NOT yet fully scoped. They are to be defined at Step 1–3 of the Module Development Process, immediately before implementation begins, following the same contract format as every module above — not invented here in advance. When scoping this module, revisit \`ARCHITECTURE\_AUDIT.md\`'s open recommendation on whether \`ConnectedAccount\` and \`TransactionAccount\` should share a base interface once this module's real display needs are known.

Provisional naming (mechanical convention only, not a design decision)

useCreditCards() — hook

credit-cards.service.ts — service

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 10

ANALYTICS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Provide a comprehensive financial intelligence dashboard for understanding spending behavior, cash flow, trends, utilization, and financial performance.

Pages

/analytics

Views

vw\_monthly\_spend

vw\_cashflow

vw\_category\_spend

vw\_merchant\_spend

vw\_account\_analytics

vw\_credit\_utilization

vw\_transaction\_trends

Components

AnalyticsHeader

DateRangeFilter

CashFlowChart

CategorySpendChart

MerchantSpendChart

AccountComparisonChart

CreditUtilizationCard

TrendChart

InsightsPanel

ExportToolbar

Hooks

useAnalytics()

Services

analytics.service.ts

Features

Monthly Spend

Daily Spend

Weekly Spend

Cash Flow

Category Breakdown

Merchant Breakdown

Account Comparison

Credit Utilization

Top Merchants

Top Categories

Average Transaction

Spending Trend

Business vs Personal Spend

Future

Budget Tracking

Forecasting

Acceptance Criteria

Charts responsive

Charts lazy loaded

Materialized views used

No calculations inside React

Loading states

Empty states

Export supported

No mock data

Out of Scope

Budget Management

Investment Tracking

Tax Reports

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 11

SETTINGS

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Centralized application configuration.

Pages

/settings

Views

vw\_settings\_general

vw\_settings\_accounts

vw\_settings\_categories

vw\_settings\_merchants

vw\_settings\_ai

vw\_settings\_integrations

vw\_system\_health

Components

SettingsSidebar

GeneralSettings

AccountSettings

CategorySettings

MerchantSettings

AISettings

IntegrationStatus

NotificationSettings

SecurityPanel

DatabaseStatistics

SystemHealth

Hooks

useSettings()

Services

settings.service.ts

Features

Application Settings

Financial Accounts

Categories

Merchant Rules

AI Thresholds

Integrations

System Health

Database Statistics

Version Information

Business Rules

Settings must be validated.

Sensitive settings require confirmation.

Secrets never displayed.

Acceptance Criteria

Responsive

Validation

Confirmation dialogs

Accessible

No sensitive information exposed

Out of Scope

User Management

Multi-Tenant Configuration

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 12A

SUPABASE INTEGRATION

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Replace mock repositories with live Supabase repositories.

Connect

Supabase

Authentication

Storage

No UI redesign.

Pages

None new — every existing page keeps its current UI exactly.

Components

None new — no visual changes. If a component was reading shape incorrectly against the real schema, fix the data mapping only, not the component's markup/design.

Hooks

None new — existing hooks (\`useDashboard\`, \`useTransactions\`, \`useStatements\`, and every hook added by Modules 5–11) keep their exact signatures. Only the repository each hook's service resolves to changes.

Services

Every \`\*.service.ts\` file changes exactly one line each: swap the exported \`mockXRepository\` instance for a new \`SupabaseXRepository implements XRepository\`. This is the single swap point every prior module's report has documented — see e.g. \`statements.service.ts\`.

Views

Implement the SQL views enumerated in Part 3's "REQUIRED SQL VIEWS" section (plus any additional views identified as this module's repositories are built) as real Supabase views/RPCs.

Business Rules

Every module's existing \`Repository\` interface is the contract the Supabase implementation must satisfy — do not change the interface to fit Supabase; make Supabase fit the interface. If an interface genuinely cannot be satisfied, stop and ask before changing it.

Acceptance Criteria

Every module's existing Playwright suite still passes unmodified against live data.

No component, hook, or page file changes except the one-line repository swap per service file.

No mock data remains reachable from any page.

Out of Scope

UI redesign of any kind.

n8n workflow verification (see Module 12B).

New feature functionality (this module is a data-source swap, not a feature module).

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

MODULE 12B

n8n INTEGRATION

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Goal

Connect and verify n8n Workflows A, B, and C against the live Supabase schema built in Module 12A.

No UI redesign.

Pages

None new.

Components

None new.

Hooks

None new — no hook signatures change.

Services

None — this module does not touch \`\*.service.ts\` files. It verifies that the tables/views Workflows A/B/C already write to match what Module 12A's Supabase repositories read from.

Business Rules

Never modify Workflow A (Transaction Email Processing), Workflow B (Statement Processing), or Workflow C (Merchant Learning) — per "WHAT CLAUDE MUST NEVER CHANGE" and "n8n INTEGRATION" in Part 1/3. This module only builds interfaces around them, per the "EXISTING BACKEND (CRITICAL)" section.

If a workflow's output doesn't match what a repository expects, the fix is in the repository's mapping layer, not in the workflow — never edit n8n to fit the frontend.

Acceptance Criteria

Every Workflow A/B/C output table/view is confirmed reachable by its corresponding Module 12A repository.

End-to-end smoke test: a real Gmail-sourced transaction and a real statement both appear correctly in the live UI.

Out of Scope

UI redesign of any kind.

Any change to Workflow A, B, or C.

New feature functionality.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

DEFERRED MODULES — NOT PART OF THE CURRENT MODULE SEQUENCE

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

The two contracts below (AI Review Center, Global Search) were part of the original architecture-phase module list but are NOT included in the Authoritative Module Sequence (Modules 1–12) established during the 2026-08-03 roadmap update. Reason: PRODUCT\_DECISIONS.md's approved sidebar navigation structure does not include either as a section, and the project owner's updated module order (see near the top of this document) does not schedule them.

They are kept here, unmodified, for reference only — not deleted, since they represent real prior design work. Do not build either without the project owner first re-adding it to the Authoritative Module Sequence table with an explicit module number.

\---

DEFERRED — AI REVIEW CENTER

Goal

Provide a Human-in-the-Loop interface for reviewing AI decisions.

Pages

/ai-review

Views

vw\_ai\_review

vw\_ai\_review\_summary

vw\_ai\_accuracy

vw\_ai\_learning

Components

ReviewQueue

ReviewDrawer

ConfidenceMeter

AIExplanation

ApprovalPanel

BulkApprovalToolbar

AccuracyDashboard

LearningTimeline

Hooks

useAIReview()

Services

ai-review.service.ts

Features

Pending Queue

Approve

Reject

Edit Category

Edit Merchant

Edit Client

Confidence Breakdown

Learning History

Accuracy Statistics

Bulk Actions

Business Rules

AI decisions are suggestions.

User decisions become ground truth.

Never overwrite user corrections.

Acceptance Criteria

Bulk review supported

Keyboard shortcuts

Responsive

Accessible

Audit history maintained

Out of Scope

Model Training

Prompt Engineering

AI Provider Selection

\---

DEFERRED — GLOBAL SEARCH

Goal

Provide application-wide search.

Keyboard shortcut

CTRL \+ K

Pages

Available from every page.

Views

vw\_global\_search

Components

SearchCommand

SearchInput

SearchResults

SearchHistory

QuickActions

Filters

Hooks

useSearch()

Services

search.service.ts

Features

Transaction Search

Merchant Search

Statement Search

Account Search

Category Search

Settings Search

Recent Searches

Keyboard Navigation

Instant Results

Business Rules

Search should use SQL Views.

No client-side indexing.

Debounce requests.

Acceptance Criteria

Search under 300ms

Keyboard accessible

Responsive

Dark Mode

No duplicate requests

Out of Scope

Natural Language Search

AI Chat

Voice Search

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#  
\#  
\# PART 6  
\#  
\# TESTING  
\#  
\# GIT  
\#  
\# CI/CD  
\#  
\# SESSION CONTINUITY  
\#  
\# AI OPERATING PROCEDURES  
\#  
\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

TESTING STRATEGY

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Every module requires testing.

Unit

Integration

End-to-End

Accessibility

Performance

\---

Unit Tests

Framework

Vitest

Test

Hooks

Utilities

Services

Components

Target

90%+

\---

Component Tests

React Testing Library

Test

Rendering

Loading

Errors

User Interaction

Accessibility

\---

Integration Tests

Test

Supabase

SQL Views

RPC

Edge Functions

\---

End-to-End

Framework

Playwright

Critical Flows

Dashboard

Transaction Review

Statement View

Merchant Center

Settings

Search

AI Review

\---

Performance

Measure

Initial Load

Dashboard Load

Search

Large Tables

Chart Rendering

Memory Usage

\---

Accessibility

WCAG AA

Keyboard Navigation

Screen Readers

Color Contrast

Focus Indicators

Semantic HTML

Required for every feature.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

CI/CD

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Pipeline

Git Push

↓

Type Check

↓

Lint

↓

Unit Tests

↓

Build

↓

Integration Tests

↓

Deploy Preview

↓

Manual Approval

↓

Production

Every Pull Request must pass.

Never bypass CI.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

GIT WORKFLOW

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Main

Production

Develop

Integration

Feature Branches

feature/dashboard

feature/accounts

feature/transactions

feature/statements

feature/analytics

feature/merchant-center

feature/ai-review

feature/search

feature/settings

Commit Format

feat:

fix:

refactor:

docs:

test:

perf:

chore:

Example

feat: add dashboard cashflow widgets

Module-scoped feature commits

Every feature commit for Modules 3 and onward must scope the type with the module number. This mapping is derived from, and must always match, the Authoritative Module Sequence table in "PROJECT PHASE: FEATURE DEVELOPMENT MODE" near the top of this document.

Format

feat(module-N): implement \<module-name\> module

Mapping

feat(module-3): implement transactions module — ✅ done

feat(module-4): implement statements module — ✅ done

feat(module-5): implement categories module

feat(module-6): implement merchants module

feat(module-7): implement clients module

feat(module-8): implement accounts module

feat(module-9): implement credit cards module

feat(module-10): implement analytics module

feat(module-11): implement settings module

feat(module-12a): integrate supabase

feat(module-12b): integrate n8n

The module report is included in the SAME commit as the feature. See MODULE COMPLETION GIT PROTOCOL below.

Documentation-only commits (plain docs:, no module scope) are only used when documentation changes independently of a feature — never as a second commit immediately following a feature commit for the same module.

Never commit

node\_modules

.env

dist

build

coverage

\---

MODULE COMPLETION GIT PROTOCOL

For every future module, Claude follows this sequence without waiting for separate instructions:

1\. Complete the implementation.

2\. Generate the module report.

3\. Include the report in the same commit as the feature.

Never a separate documentation-only commit unless explicitly requested.

4\. Run

Build

Typecheck

Lint

Tests

Playwright

Fix every issue before committing.

5\. Commit using Conventional Commits, module-scoped per the Commit Format section above (feat(module-N): ...).

6\. Push automatically to GitHub.

7\. Verify the push succeeded.

8\. Include in the completion report

Repository

Branch

Commit Hash

Push Status

Never stop at "committed locally" and call a module done.

A module is only complete once it is pushed and the push is verified.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

CODE REVIEW CHECKLIST

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Before every commit

✓ TypeScript passes

✓ Build succeeds

✓ Lint clean

✓ Responsive

✓ Accessible

✓ No console.log

✓ No TODO unless approved

✓ No unused imports

✓ No duplicated code

✓ SQL Views used

✓ Hooks used

✓ Services used

Only then commit.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

DEFINITION OF DONE

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

A feature is complete only if

Build succeeds

TypeScript clean

Lint clean

Responsive

Dark Mode

Accessible

Loading State

Empty State

Error State

Reusable Components

Hooks extracted

Services extracted

Tests written

SQL Views used

No mock data

No duplicated logic

Performance acceptable

Documentation updated

Committed with the report in the same commit

Pushed to GitHub and push verified

Never consider

"It works"

as complete.

Production Ready is the standard.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

SESSION CONTINUITY PROTOCOL

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Every coding session starts by

1 Read CLAUDE.md

2 Identify current module

3 Read existing implementation

4 Read related components

5 Read related hooks

6 Read related services

7 Read related SQL Views

8 Identify unfinished work

9 Continue implementation

Never start coding immediately.

Understand first.

\---

Every coding session ends with

Summary

Completed Files

Remaining Tasks

Known Issues

Recommended Next Step

Never end without a summary.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

AI OPERATING PROCEDURES

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Claude is an Engineering Partner.

Not an Architect unless requested.

Default behavior

Preserve Architecture

Preserve Naming

Preserve Folder Structure

Preserve Database

Preserve Existing Features

Prefer

Extend

Never

Rewrite

\---

When asked to build

Read module contract

↓

Create files

↓

Compile

↓

Fix errors

↓

Run lint

↓

Improve responsiveness

↓

Accessibility review

↓

Testing

↓

Summary

↓

Stop

\---

When encountering ambiguity

STOP

Do not invent requirements.

Ask.

\---

When modifying existing code

Read entire file first.

Understand purpose.

Minimize changes.

Preserve behavior.

Avoid unrelated refactoring.

\---

Never

Rename large folders

Move modules

Rewrite architecture

Replace libraries

Change backend workflows

Change database schema

Introduce new frameworks

Unless explicitly instructed.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

ERROR RECOVERY

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

If build fails

Fix TypeScript first.

If lint fails

Fix lint.

If runtime fails

Debug before adding code.

If database changes required

Create migration.

Never edit production schema.

If uncertain

Stop.

Explain.

Ask.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

PERFORMANCE RULES

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

Always

Lazy load routes

Virtualize tables

Memoize expensive components

Use TanStack Query

Use SQL Views

Use Materialized Views where appropriate

Avoid unnecessary re-renders

Optimize bundle size

Never optimize prematurely.

Measure first.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

FINAL ENGINEERING PRINCIPLES

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

The goal is not simply to build software.

The goal is to build maintainable software.

Every decision should improve

Maintainability

Readability

Performance

Accessibility

Scalability

Developer Experience

Consistency

Never trade long-term architecture for short-term speed.

\---

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

FINAL INSTRUCTION TO CLAUDE CODE

\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#\#

You are implementing the Finance Command Center.

This repository already contains an approved architecture.

Your responsibility is to implement it faithfully.

Read this CLAUDE.md before every coding session.

Never redesign approved systems.

Never modify n8n workflows.

Never bypass the service layer.

Never duplicate business logic.

Implement one module at a time.

Complete it fully.

Verify quality.

Summarize your work.

Then stop and wait for the next instruction.

END OF CLAUDE.md  
