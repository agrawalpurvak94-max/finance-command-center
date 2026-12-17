---
name: n8n-node-reduction
description: Safely reduce the node count of the Finance Command Center n8n workflows (C/D workers) without sub-workflows or giant Code nodes. Use when asked to slim, prune, refactor or optimise workflow C or D, or to deploy/test a changed n8n workflow via the REST API.
---

# n8n node reduction (project playbook)

Verified on 2026-11-23: C worker 55 -> 28, D worker 80 -> 57, all tests green. Full plan/results: `docs/workflows/NODE_REDUCTION_PLAN.md`.

## Order of operations (never skip)

1. Export live workflow (`GET /api/v1/workflows/{id}`), keep as rollback. Never print or commit JWTs / API keys (Supabase service-role JWT, Gemini `key=` query param). Redact before saving into the repo.
2. **Prune unreachable nodes first** (BFS from the webhook over `connections`). Check no live node's params/Code mention the dead name (`$('Name')`). Zero-logic, biggest win.
3. Apply one technique at a time on a candidate JSON built by a script; validate: connection targets exist, nothing unreachable, no `$('X')` ref to a removed/renamed node (strings inside comments also trip the check).
4. Deploy to an inactive **staging clone** (webhook path + `-stg`), pause the live poller (otherwise it processes your test mail), run synthetic Gmail messages, compare Supabase rows with baseline, then `PUT` live (name/nodes/connections/settings only) and re-activate the poller. Delete the staging clone.

## Techniques that worked

- Chain of IFs + terminal NoOps -> one IF/Switch (rename outputs, fallback `extra`); an unconnected branch simply ends.
- Two Gmail label nodes -> one HTTP `POST /gmail/v1/users/me/messages/{id}/modify` with `removeLabelIds`+`addLabelIds`, `authentication: predefinedCredentialType`, `nodeCredentialType: gmailOAuth2` (same OAuth credential, works).
- Fold a tiny "build context" Code node into the next Code node (keep <= ~60 lines of logic).
- Drop dev-only switches (hard-coded `TEST_MODE=false` trio).
- Replace a Merge that only re-attaches context by having the consumer read `$('Node').first().json` (single email per execution).

## Traps (learned the hard way)

- **Do not remove a Merge that is the synchronisation point of two exclusive branches** by fan-in: downstream nodes would run once per arrival (double Update/label). Also keep Merges whose second input adds real data (`Preserve Saved Merchant Context` adds `merchant_id`).
- `$('Name').item` breaks after Merge/HTTP unless paired; prefer `.first()`.
- HTTP node `batching` does not serialise; use SplitInBatches batchSize 1 (the pollers do) to avoid the dedupe race.
- Renaming a node requires rewriting every `$('Old')` reference in Code and expressions.
- Validate with a **real run**, not just JSON validity. If a dependency (CC parser) is flaky, bypass the quality gate ONLY in the staging clone, never live.
- Don't retype base64 attachments; use the Gmail `forward` tool on an existing good message.
- Switch/IF outputs: n8n runs items per branch; two branches ending in the same node = two executions.

## Hard limits for this project

No sub-workflows, no large multi-purpose Code nodes, canonical frozen files in `workflows/canonical/` untouched, no schema change without approval, nothing committed without approval.
