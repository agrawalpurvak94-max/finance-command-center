# Session Handover — 17 December 2026

**Written for:** the next Claude Code session (and the project owner reading it first).

> Filename note: this was requested as "17th Dec 2027". Today is **17 December 2026**, so the
> file is dated 2026. Rename if 2027 was deliberate.

Read this top to bottom before touching anything. Where this document and older notes
disagree, **this document is correct** — it is written from direct inspection of the live
systems today, not from assumption.

---

## 1. One-paragraph summary

Today was a backfill-and-go-live day. ~360 historical credit-card statements were pushed
through the local n8n pipeline into the **client** Supabase project; the statement corpus went
from 36 statements / 463 transactions to **273 statements / 3,299 transactions**. Two real
defects were found and fixed along the way: a Workflow D quality gate that was silently
discarding good parses, and a frontend pagination bug that made Statement Analytics display
₹0 for most date ranges. 82 statements remain unprocessed, classified by cause. The customer's
live site is **not yet showing today's frontend fixes** — see §6, which is the one genuinely
unfinished thread.

---

## 2. What changed in the database (client project `nhgsypzwikchvavermzm`)

| Metric                                           | Start of day | End of day |
| ------------------------------------------------ | ------------ | ---------- |
| `statements` (all `completed`)                   | 36           | **273**    |
| `statement_transactions`                         | 463          | **3,299**  |
| Transactions in FY 01-04-2025 → 31-03-2026       | —            | **1,557**  |
| Statements flagged `-- PARSE REVIEW:` in `notes` | 0            | **44**     |

Other database facts established today:

- `statement_transactions` date span is `2000-01-01` → `2026-12-15`. The two rows at
  `2000-01-01` are a parser date-fallback artefact on 2 statements — **not investigated**,
  low priority, but they will sit oddly in any "earliest transaction" display.
- **217 empty `processing` shell rows were deleted** across two cleanups (135 + 82). Both times
  it was verified first that 0 `statement_transactions` pointed at them, so no data was lost.
  These shells are created by `start_statement` before a parse and left behind when the run fails.
- `accounts` fixes made today: `card_product` `'Premiere'` → `'Premier'` (BOB, unblocked that
  bank); created the missing **SBI SimplyCLICK 3476** account row
  (`93db6b12-82a2-486d-9d57-1287f30ecb69`) using the real registry password.
- **AU 2723 removed entirely** per owner instruction (personal test card): 15
  statement_transactions, 3 transactions, 2 statements, 1 account.

---

## 3. Workflow D changes (live local n8n, worker `12rHwNuiRESxSlXq`)

Two patches, both verified live. **Neither is yet reflected in
`docs/workflows/WORKFLOW_VERSION_REGISTER.md` — do that.**

### 3.1 `Evaluate Parse Quality` — the big one

The node decided routing with:

```js
decision = j.fallback_available && j.raw_text ? 'fallback' : 'error'
```

So any parse where `parse_quality.status === 'review'` and no Gemini fallback was available was
thrown away **even when the parser had returned perfectly good transactions**. This was not a
parsing failure; it was a gate rejecting its own good output.

Now: `review` + usable transactions → save as `native`, with `needs_review` set. Deliberately
narrow — `fail` still errors, and `review` with zero transactions still errors.

Proof it mattered: a single RBL World Plus 3115 statement that had been "failing" saved with
**9 transactions** on the first re-run.

### 3.2 `Finalize Statement Update` — audit trail

Appends `-- PARSE REVIEW: <reason>` to `statements.notes` when the above path is taken, and
leaves `processing_status = 'completed'` so the rows stay visible. 44 statements now carry it.

Caveat worth knowing: an earlier verification attempt appeared to show the note missing. That
was a **duplicate short-circuit** — the mailbox contains duplicate forwards of the same
statement, so the re-run hit the "already processed" path and never re-wrote notes. The patch
is confirmed working by the count of 44.

### 3.3 Known, unfixed, low priority

`Extract Password for Bank` does not match the wording `ending in 3215` (BOB's phrasing). Now
cosmetic, because product-name matching covers that bank. One-token regex change, never approved,
never applied.

---

## 4. Frontend fixes (both committed and pushed to the client repo)

### 4.1 The Statement Analytics ₹0 bug

Reported as "2025-2026 range shows nothing". It was **not** missing data.

`supabase-statement-analytics.repository.ts` read with `.select('*')` and no `.range()`.
Supabase caps a response at **1000 rows and truncates silently**. Verified directly against the
live project rather than assumed:

| Request                  | `Content-Range` |
| ------------------------ | --------------- |
| no range                 | `0-999/2618`    |
| explicit `Range: 0-9999` | `0-999/*`       |

Asking for more does not raise the cap. With 2,618 rows, the newest 1000 reached back only to
**2026-06-30**, so all 1,117 transactions in the selected FY window were outside the slice.

**Fix:** new `src/lib/supabasePaging.ts` (`fetchAllRows`) pages in 1000-row chunks until a short
page ends the set. Applied to both reads in that repository. `merchant_memory` was paged in the
same pass — at 872 rows it was about to cross the same cliff, where merchant names would have
silently stopped resolving (a far subtler failure than a ₹0 tile).

Verified end to end: 1000 + 1000 + 708 = **2,708 rows** across 3 pages, correct termination.

### 4.2 Analytics (Module 10) same bug, latent

`supabase-analytics.repository.ts` asked for `pageSize: 10_000` to mean "everything" — truncated
to 1000 by the same cap. Harmless today (`transactions` holds 32 rows) but it fails identically
once Workflow C fills that table. Now pages until the server's exact `total` is covered.

`total` drives the loop, **not** row count, because `list()` applies the `type` and `paymentMode`
filters client-side and can return a short page that is not the last one. The pagination contract
the Transactions page depends on is unchanged.

### 4.3 Quality gates

`tsc --noEmit` clean · ESLint **0 errors** (14 pre-existing `react-refresh` warnings) ·
**77 unit tests pass**. One test _file_ fails collection: a stray Playwright spec under
`.claude/worktrees/` that vitest tries to pick up. Pre-existing and unrelated — do not chase it.

### 4.4 Commits

Pushed to **`fincommand1-ux/finance-command-center-demo`** `main`:

- `c5cde74` — page Statement Analytics reads past Supabase's 1000-row cap
- `8b50d7b` — page Analytics transaction reads instead of one large page

Internal repo (`agrawalpurvak94-max/finance-command-center`, branch
`feature/premium-fintech-redesign`): **the same changes are still uncommitted in the working
tree.** Commit them there too.

---

## 5. The 82 statements that still fail

**Read `docs/workflows/STATEMENT_FAILURE_REMEDIATION_PLAN.md` before touching any of these.**
It supersedes the per-bank numbers quoted verbally during the session.

The real denominator is **77, not 82** — 5 of the 82 are not statements at all (3 are our own
`NODETEST` synthetic fixtures on cards 9999/9991, 2 are "Invoice paid" billing emails).

**Corrected per-bank split** (attributed by email subject):

| Bank     | Count  | Dominant cause                       |
| -------- | ------ | ------------------------------------ |
| YES      | 30     | 28 `invalid_password`                |
| Kotak    | 27     | 18 card-not-identified, 9 parse-gate |
| IndusInd | **17** | card-not-identified / parse-gate     |
| HDFC     | **5**  | 2 `invalid_password`                 |
| ICICI    | **3**  | account ambiguity                    |
| SBI      | **0**  | —                                    |

By class: `CARD_NOT_IDENTIFIED` 31 · `invalid_password` 30 · `reconciliation_failed` 10 ·
`pdf_parsing_failure` 4 · other 7.

> **Why the earlier numbers were wrong — avoid this trap.** `classify.py` attributes a bank by
> scanning the whole execution payload. Workflow D's "unsupported bank" error **lists every
> supported bank by name**, so those executions match several banks at once. Verified
> independently: **4 of 40** failed executions name more than two banks. Attribute by email
> subject, not by payload scan. (This is the second instance of the same class of bug — the
> first inflated YES via the bare token `YES`.)

### Three findings that change the approach

1. **The parse-gate failures are not a gate problem.** Today's `Evaluate Parse Quality` patch is
   behaving correctly. Kotak returns `transaction_count: 0` with `statement_type_ambiguous`;
   IndusInd returns `reconciliation_failed` with no populated rows. Both are `status: "review"`,
   so the patch routes them correctly — they fail because **there is nothing to save**. The CC
   parser is not extracting transactions from these two formats. **Do not loosen the gate
   further**: that would re-create the empty shell rows already cleaned up twice.
2. **Kotak "Royale Credit Card X9047" (6 statements) is an unregistered card.** No `ROYALE` and
   no `9047` anywhere in the 26-entry registry, and no account row exists. Same shape as the SBI
   SimplyCLICK fix, except SBI had a registry password and this has none. Under the standing
   rule, these belong in `Needs Attention`, not in the pipeline.
3. **ICICI fails on account ambiguity**, not parsing — "Amazon Pay" maps to two accounts (8007
   Prakash, 7023 Purvak), and Sapphiro is duplicated the same way. The registry records a
   distinct holder email per card which could disambiguate, but whether that address survives
   the `Fwd:` is **unverified**.

### Highest-return action

**One question to the owner — the correct YES Bank passwords for Reserv 2829 and Rupay 4717 —
recovers 28 of 77.** Nothing else comes close. Second is the Royale X9047 decision (6+).

Estimate from the plan: ~38 of 77 recoverable within a day _if_ the owner answers the password
and card questions; ~25 more depend on CC parser work that cannot be sized honestly until those
formats are opened; ~14 genuinely uncertain. Nothing is permanently unfixable — but without the
YES passwords, those 28 stay dead regardless of engineering effort.

Two things to carry forward regardless of what the plan says:

- **YES Bank is not fixable by re-running.** The Supabase passwords match the registry exactly
  (SHA-1 compared). The registry value itself is wrong — Reserv 2829 and Rupay 4717 share an
  identical password, almost certainly a copy-paste error. This needs correct passwords **from
  the owner**. Owner already said "skip the YES Bank ones".
- **Never invent a password.** This rule was broken once today (a placeholder was written into
  the SBI account row), caught immediately, and corrected with the real registry value before
  any statement was parsed against it. Do not repeat it.

### Method notes for whoever picks this up

- Failing message ids: `…/scratchpad/backfill/still_failing.txt`
- Classifier: `…/scratchpad/backfill/classify.py` — **caution**, an early version matched the
  bare token `YES`, which also appears in ordinary JSON values, and inflated the YES count. It
  now matches `YES BANK` / `YESBANK`. If you extend it, check for the same trap.
- A failed statement returns **HTTP 200 with an empty body**; success returns
  `{"status":"ok"}`. HTTP status alone is useless as a health signal — match on the body.
- Scratchpad is session-temporary. Copy anything from `…/scratchpad/backfill/` you want to keep.

---

## 6. UNFINISHED: the customer's live site is stale

**This is the one thing genuinely not done, and it matters most for go-live.**

The code is fixed and pushed, but the customer still sees the ₹0 behaviour, because the live
bundle predates today.

The important discovery, from the Netlify API: **the site is not connected to Git at all.** All
three deploys read _"Deploy triggered by upload"_ with an empty branch, the most recent dated
**24 Nov 2026**. So pushing to GitHub was never going to deploy anything — an earlier assumption
in this project that the repo and site were linked is simply wrong.

- Site: `finance-command-center-demo` · id `91dced68-4d76-42ea-b73c-4a9829ea8031`
- Team: FinCommand's team · `6b04eb3676e8e80dbac62cc2`
- Live URL: https://finance-command-center-demo.netlify.app
- Current live deploy: `6b05bd923120b64e8b4f423b` (bundle `index-4F4bEXPr.js`)

Good news already confirmed: the live bundle **no longer contains the leaked credential**, so
the earlier security fix did reach production.

**What was in flight when this session ended:** `npm ci && npm run build` inside the client-repo
clone, with a `.env.local` pointing at the **client** Supabase project (the repo's checked-in
env does not, and the developer machine's `.env.local` still points at the dead project
`cnxfrlirhycbqnwfxvpm` — do not build from there). Next step is to upload `dist/` via the
Netlify connector's `deploy-site`, then confirm the served bundle hash changes and contains the
string `Failed to load statement transactions`.

**Durable fix, still owner's call:** connect the Netlify site to the client GitHub repo so
pushes deploy automatically. Until that is done, every future change needs a manual upload, and
the owner's stated goal that "Netlify site and Github of Client should be in Sync" is not met.

---

## 7. Environment as it stands

- **Local stack running under Docker:** `fcc-local-pg`, `fcc-local-n8n` (bound `127.0.0.1:5678`),
  `cc-parser-api` (bound `127.0.0.1:8000`). Localhost binding is deliberate — it keeps the
  existing Google OAuth client working without a redirect-URI change.
- n8n owner `fin.command1@gmail.com`. Gmail credential **`Gmail account 3`**
  (`29FXmLaqZxEp0OQ6`); all 8 node references were re-pointed to it today after the old
  credential `TfVSEuuOO1bKoPOt` was found dead.
- Pollers are **on a 2-minute schedule and still running.** They will keep picking up new
  INBOX mail. Owner decision: "Poller is fix, we cannot spend" — do not redesign them.
- Gmail label **`Needs Attention` (`Label_2`)** holds **31 quarantined threads** (16 RBL Platinum
  Maxima Plus, 7 HDFC year-end summaries, 5 IndusInd annual, 2 Axis Vistara XX25, 1 AU Zenith).
  All were archived out of INBOX as well — a label alone would not stop the poller.
- Failures are labelled `FCC Needs Review` (`Label_1`) after 3 attempts. To reprocess: remove
  the label and move the mail back to INBOX.

---

## 8. Open items, roughly in priority order

1. **Finish the Netlify deploy** (§6) and verify the new bundle serves.
2. **Connect Netlify to the client repo** so this stops being manual — needs owner.
3. Work the 82 failures per `STATEMENT_FAILURE_REMEDIATION_PLAN.md`; get correct **YES Bank
   passwords** from the owner.
4. Commit today's frontend fixes to the **internal** repo (client repo is already done).
5. Update `docs/workflows/WORKFLOW_VERSION_REGISTER.md` with the two Workflow D patches (§3).
6. **Credential rotations, all still outstanding:** the Supabase database password; the Google
   client secret that was pasted into chat; the DuckDNS token (exposed in a screenshot); the old
   `fincommand` service-role JWT. The n8n workers still carry a hardcoded service-role JWT.
7. New VPS procurement — measured floor is **2 vCPU / 4 GB RAM / 40–50 GB SSD** (n8n 352 MiB
   idle, cc-parser 101 MiB idle / 111 MB image, peak ~1.3 GB). The previous CloudOnFire VPS was
   never provisioned; its hostname resolves to CloudOnFire's own wildcard record.
8. Smaller, known, unfixed: `20261216_security_remediation.sql` is written but unapplied; all 5
   RPCs have a mutable `search_path`; developer `.env.local` points at the dead project; the BOB
   `ending in` regex gap (§3.3); the two `2000-01-01` transactions (§2).

---

## 9. Standing rules that caught problems today

- Verify against the live system; do not infer. The 1000-row cap, the "not connected to Git"
  finding, and the inflated YES count were all things that looked settled and were not.
- Never invent a credential.
- A re-run that returns HTTP 200 has not necessarily succeeded.
- Keep the machine awake during long runs. Two sleep events during the first backfill cost
  ~3.3 hours of wall time (stalls of 4,519s and 7,422s) against a median of **6.4s** per
  statement.
