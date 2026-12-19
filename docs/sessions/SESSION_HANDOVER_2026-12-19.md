# Session Handover — 19 Dec 2026

Written for: the next Claude Code session, which carries out the VPS deployment.

Prepared Saturday 19 Dec 2026. Supersedes `SESSION_HANDOVER_2026-12-18.md` —
where the two disagree, this one is correct. Read alongside CLAUDE.md
("Verified status as of 2026-12-19").

---

## 1. The one thing to understand first

**The VPS cannot be deployed until KYC clears, and KYC had not started when this
was written.** The order is placed with VyomCloud (GPC.MICRO01, 2 vCPU / 2 GB /
40 GB / 1 TB, Ubuntu 24.04, ~INR 755/mo inc. GST) and sits at "Under review".
19 Dec is a **Saturday**, so the provider's "less than one business day" clock
had not begun.

Realistic activation: **Mon 21 – Tue 22 Dec**, with real tail risk to **Mon 28
Dec** if the selfie is rejected or the reviewer is away over Christmas.

Check the VyomCloud panel before anything else. If it is still under review,
there is no deployment work to do — do the §7 items instead.

## 2. Where the system stands

| Piece                           | State                                                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Frontend (Netlify)              | Live and current. Nothing to deploy; no `src/` change since `53845b5`, which the 17 Dec deploy already contains. |
| Supabase `nhgsypzwikchvavermzm` | Live, healthy, **27 accounts** (25 credit cards, 2 savings).                                                     |
| n8n C+D pollers/workers         | All 4 active locally. C worker is **34 nodes** (auto-creates accounts). D worker 54.                             |
| cc-parser-api                   | Up, healthy, `/health` 200.                                                                                      |
| Workflow E                      | Still deferred, never run end to end.                                                                            |
| VPS                             | Ordered, KYC pending, **not provisioned**.                                                                       |

Docker was found **stopped** at the start of the 19 Dec session. Restarting it
drained a backlog of 5 real transactions. If the pipeline looks idle, check
Docker is running before diagnosing anything else.

## 3. What is staged and ready

Everything below is already done. Do not redo it.

- **`deploy/cc-parser-api-2026-12-19.tar.gz`** — 110 MB gzipped (451 MB image),
  tags `cc-parser-api:local` + `:kotakfix`, byte-identical to the image the
  healthy local container runs. Gzip integrity and manifest verified.
  `sha256 85483515de980f4fe55e302b121f20c6e7eda505e2821bc694ea5404d47debc5`
  Gitignored, so it lives only on this machine — it is not in either repo.
- **Client repo `a66ff02`** — `deploy/vps/docker-compose.yml` retuned for 2 GB
  (see §5) with `build:` commented out so the staged image is actually used.
- **Client repo `475bf22`** — all 8 stale workflow exports replaced with live
  19 Dec exports. See §4, this was a serious find.
- **Dev repo `6b8546c`** — CLAUDE.md current.

## 4. A trap that was already defused — do not reintroduce it

The client repo shipped workflow exports dated 2026-11-24, and the D poller
among them had lost **every** safety filter the live one carries:

```
was committed : has:attachment filename:pdf newer_than:14d -label:FCC-Needs-Review
live (correct): ...same... -subject:"Year End Statement Summary"
                           -subject:"to 31-Mar"
                           from:(prakashmadansingh@gmail.com OR bank.in)
```

Because the deploy runs from a clone of that repo, provisioning would have
reprocessed the HDFC year-end and IndusInd annual statements and **double-counted
a full financial year**. The missing sender allow-list would also have ingested
the CSB One statement, which the owner has explicitly ruled out of scope.

Fixed in `475bf22`. **If you re-export or rebuild the package, diff the poller
query against live and confirm all three filters survive before committing.**

All 16 embedded JWTs were decoded to confirm role before redacting — all
`service_role`, all replaced with the installer's exact
`__SUPABASE_SERVICE_ROLE_KEY__` placeholder so `import-workflows.sh` hydrates
them unchanged. No live key is in either repo.

## 5. Sizing — measured, not guessed

Measured with cgroup v2 `memory.peak` across **24 real statements parsed
back-to-back**: cc-parser idles 102 MB, settles ~330 MB, **peaks 389 MB**, and
**plateaus rather than leaking**. n8n 401 MB at rest, Postgres 51 MB. Slowest
parse 25 s (BOB 3215).

The compose file was written for 4 GB and its limits summed to **3.5 GB** — a
75% overcommit of a 2 GB host. Now totalling 1664 MB:

| Service       | Was    | Now                          |
| ------------- | ------ | ---------------------------- |
| postgres      | 768M   | 256M                         |
| n8n           | 2G     | 896M                         |
| cc-parser-api | 768M   | 512M                         |
| caddy         | (none) | (none — ~30-50 MB, accepted) |

**n8n heap is 640, not 768.** Earlier documents said 768; that was right as a
standalone heap figure but wrong once a container limit exists, because Node's
RSS is heap plus non-heap and a limit at the heap size OOM-kills the process
before V8 reaches its own ceiling. 640 inside 896 is the pair that fits.

`N8N_DEFAULT_BINARY_DATA_MODE: filesystem` is now set — without it a statement
PDF sits in the Node heap as base64.

`scripts/install.sh` already provisions 2 GB swap, now serving as the OOM safety
net rather than build headroom.

## 6. Deployment order, once KYC clears

Roughly **3–5 hours**. Budget it as a half-day, not an evening.

1. **Do not let it build cc-parser.** Transfer the tarball, verify the sha256 on
   the far side, `docker load`. The Dockerfile pins Python 3.14 and installs
   cc-parser from a git commit; any dependency without a 3.14 wheel needs a
   compiler the `-slim` base does not carry, so the build can fail outright
   regardless of RAM.
2. Base box: Docker, Compose, swap, hardening. **Disable password SSH auth as
   the first action.**
3. Caddy + DuckDNS hostname + TLS. The DuckDNS token is the owner's.
4. Import the 4 workflows; hydrate `__SUPABASE_SERVICE_ROLE_KEY__`.
5. **Gmail OAuth consent — the hard blocker.** The Gmail credentials must be
   re-authorised against the new callback URL, which needs the owner signed into
   Google in a browser. Claude cannot do this. Get everything else to the point
   where consent is the only remaining action, then hand over. 30–60 min of the
   owner's time, mid-deployment.
6. **Raise the `CC Parser API` node timeout from 60 s to 120 s.** BOB 3215 took
   25 s on a 9.7 GB laptop; 2 shared vCores will be materially slower.
7. Verify a real alert _and_ a real statement end to end — **against the
   database, never the HTTP code** (see §8).
8. Treat day one as a soak test. The 7-day money-back window is the only real
   leverage if this host disappoints, and the independent evidence on them is
   thin (5–8 Trustpilot reviews, none from 2026, no forum presence, one
   knowledgebase article, no announcements since Jan 2025, one unverified report
   of data crossing between VPS instances). You are effectively the test case.

**Secrets:** the owner has not yet set up an SSH keypair. Do not accept a root
password pasted into chat — it persists in the transcript. Generate a keypair,
have the owner paste the public half into the VyomCloud panel, and disable
password auth immediately. The Supabase service-role key does not need to be
sent either; it can be read from the running n8n instance.

## 7. If KYC has not cleared

Useful work that needs no server: raise the CC Parser timeout to 120 s locally
and re-export; wire error-output paths to a `Respond Error` node on both workers
(fixes §8); start on the 8 quarantined statements; rotate the service-role JWT.

## 8. Known defects, carried forward

1. **A failed execution still answers HTTP 200.** When a node fails before any
   respond node is reached, the webhook returns 200 regardless. Seen on
   execution 2831. **HTTP 200 never proves a row was saved — always check the
   database.** Needs an error-output path to a `Respond Error` node on both
   workers. This is why an OOM kill on an undersized box would have looked like
   success.
2. **Service-role JWT still hardcoded** in worker/poller nodes. Also pending:
   the Supabase DB password, the Google client secret pasted into chat, the
   DuckDNS token, and a server root password sitting in plaintext in an email.
   The client repo's git _history_ still contains nine deleted password fixtures.
3. **Credentials module** returns statement passwords in plaintext to the browser
   on a public URL. The owner said "not needed now" — do not re-apply the fix
   unasked, but it is not resolved.
4. **8 quarantined statements** — 6 IndusInd (parser templates), 2 ICICI
   (reconciliation). All 8 are the messages sitting in `FCC Needs Review`.
5. RLS disabled on `application_settings`, `audit_logs`, `notifications`; all
   5 RPCs have a mutable `search_path`.
6. **Workflow C is 34 nodes**, over the sub-20 target. Correctness was preferred.
7. `FCC/D Processed` (`Label_5`) has still never landed on a real email — no
   qualifying statement has arrived since it was wired. Unverified, not broken.

### Withdrawn — do not chase this

**"The `FCC Needs Review` label does not stick" is NOT a defect.** It was written
up as one on 19 Dec and is wrong: the label was applied correctly by execution
2968, and the owner removed it manually by mistake. One real nuance survives: the
retry counter clears only when a message stops matching the poller query, so the
documented reprocess procedure (remove label, return to Inbox) works provided a
poll cycle (2 min) elapses with the label still on.

## 9. Standing rules

- **Never invent, guess, derive or pattern-match a password.** Source of record
  is `Card Registry - Prakash Singh.xlsx` in the cc-parser repo. Broken once
  earlier in the project; must not recur.
- `transactions` and `statement_transactions` are separate ledgers, never summed.
- Architecture is frozen. Extend, never redesign. No project-wide refactoring.
- n8n changes are **plan-doc-first, no direct JSON edits**.
- Credential-bearing paths (`workflows/`, `deploy/`, `n8n workflows/`,
  `docs/workflows/`, `.env.local.bak*`) are gitignored and stay out of git.
  Note `docs/sessions/` is **not** ignored — this file is committed.
- **The two repos have unrelated git histories.** `origin` =
  `fincommand1-ux/finance-command-center-demo` (client, curated snapshot, no
  CLAUDE.md, no docs/); `personal` = `agrawalpurvak94-max/finance-command-center`
  (dev). They share no ancestor and can never simply be pushed between each
  other. Pushing to the client repo needs `gh auth switch --user fincommand1-ux`;
  switch back afterwards.
- Netlify is **not** GitHub-linked. A push is not a deploy. Deploys go through
  `npx -y @netlify/mcp@latest --site-id 91dced68-4d76-42ea-b73c-4a9829ea8031
--proxy-path "<token>"` from a clean clone of the client repo.
