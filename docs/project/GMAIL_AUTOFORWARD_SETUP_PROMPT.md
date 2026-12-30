# Gmail auto-forwarding setup — prompt to hand to the card holder's own Claude

**Purpose.** The HDFC Biz Black card's statements and transaction alerts arrive in a
Gmail account the Finance Command Center does not watch. This prompt makes that
account forward them automatically.

**Who runs it.** The card holder, pasted into their own Claude (Pro). It is written to
be self-contained — it assumes no knowledge of this project.

**Why auto-forwarding and not manual.** Verified against the live mailbox on
2026-12-30: Gmail **auto**-forwarding preserves the original `From:` header, so a
forwarded HDFC statement still reads as being from `hdfcbank.bank.in` and matches the
pipeline's existing sender allow-list. A **manual** "FW:" creates a new message from
the forwarder's own address, which the pipeline does not recognise — that is exactly
why the 29 Dec statement went unprocessed.

**Contains no passwords.** Do not add any.

---

## The prompt — copy everything between the lines

---

I need help setting up automatic email forwarding in my Gmail account. I am not
technical, so please give me exact click-by-click steps and wait for me to confirm each
stage before moving on.

**Goal:** every HDFC Bank credit card statement and transaction alert that arrives in
my Gmail should be forwarded automatically to **fin.command1@gmail.com**, without me
doing anything each time.

**Important constraints — please respect these:**

1. It must be **Gmail's own auto-forwarding**, set up in Gmail's web settings at
   mail.google.com. Do **not** suggest an Outlook rule, an Apple Mail rule, or any
   desktop email program rule. I sometimes read this account in Outlook for Mac, but
   client-side rules only run while that app is open and they resend the mail from my
   own address, which breaks the system receiving it. The forwarding has to happen on
   Google's servers.
2. It must **not** forward my whole inbox — only the HDFC mail described below.
3. Forwarding should **leave a copy in my inbox**, not delete or archive my mail.

**Please walk me through these two stages.**

**Stage 1 — authorise the destination address.**

Walk me through Gmail Settings → "See all settings" → the **Forwarding and POP/IMAP**
tab → **Add a forwarding address**, and entering `fin.command1@gmail.com`.

Warn me in advance that Google will send a **confirmation code to
fin.command1@gmail.com**, which is a mailbox I do not personally control. Tell me
clearly that I need to ask the person who owns that mailbox to send me the confirmation
code (or to click the confirmation link in it), and that **nothing else will work until
that step is done.** Please have me confirm this is complete before we continue.

Also tell me what to do about the radio buttons that appear on that tab once an address
is verified — I want to **keep Gmail's copy in the Inbox**, and I do **not** want to
switch on blanket "Forward a copy of incoming mail", because that would forward
everything. The forwarding must be driven by the filters in Stage 2 instead.

**Stage 2 — create two filters.**

Walk me through Settings → **Filters and Blocked Addresses** → **Create a new filter**,
twice.

_Filter 1 — statements (these carry the PDF):_

- In the **From** field: `Emailstatements.cards@hdfcbank.bank.in OR emailstatements.cards@hdfcbank.net`
- Tick **Has attachment**
- Then "Create filter" → tick **Forward it to:** and choose `fin.command1@gmail.com`
- Also tick **Never send it to Spam**

_Filter 2 — transaction alerts (no attachment):_

- In the **From** field: `alerts@hdfcbank.bank.in OR alerts@hdfcbank.net`
- Then "Create filter" → tick **Forward it to:** and choose `fin.command1@gmail.com`
- Also tick **Never send it to Spam**

For each filter, before I click the final button, please tell me what the "Search"
preview should roughly show so I can sanity-check I have not caught unrelated mail.

**Two things I specifically want you to tell me about:**

- Gmail filters only act on **mail that arrives from now on**. They will not forward
  anything already sitting in my mailbox. If there are recent HDFC statements I should
  pass along one time by hand, tell me that explicitly so I can mention it to the person
  running the receiving system — I should not assume the backlog is handled.
- The "Also apply filter to matching conversations" checkbox does **not** forward old
  mail, even though it looks like it might. Please confirm that so I do not rely on it.

**Finally**, once both filters exist, show me how to find them again under Settings →
Filters and Blocked Addresses so I can check or remove them later, and tell me how I
would turn forwarding off entirely if I ever need to.

---

## Notes for the Finance Command Center operator (not part of the prompt)

- **Sender domains were taken from real mail in the fin.command1 mailbox**, not from
  memory: statements from `Emailstatements.cards@hdfcbank.bank.in` (Dec 2026) and the
  older `Emailstatements.cards@hdfcbank.net` (2025 forwards); alerts from
  `alerts@hdfcbank.bank.in`.
- **The backlog is handled — resolved 2026-12-30, after this prompt was written.** The
  29 Dec Biz Black statement (`1a2c13af3c3d330e`) was manually forwarded, so the poller
  could not see it. The allow-list change in
  `docs/workflows/WORKFLOW_D_PARASVENTUREZ_ALLOWLIST_PLAN.md` was applied and the
  statement ingested: `012657e4-310e-4e50-a929-68a74b270c22`, 6 line items totalling
  ₹4,52,698.18. The warning inside the prompt itself still stands and should NOT be
  removed — it is about any _future_ backlog the holder may be sitting on, which
  filters will never pick up.
- **If the holder has HDFC cards that are not in `accounts`**, their statements will
  now arrive and `Validate Account Credential` will throw `CARD_NOT_IDENTIFIED`. That
  fails loudly and archives nothing, so it is safe — but expect `FCC Needs Review` tags
  until those cards are added.
- The confirmation code in Stage 1 lands in **fin.command1@gmail.com**, so the operator
  must be ready to relay it.
