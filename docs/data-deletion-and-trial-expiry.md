<!-- Last updated: 2026-10-12 — cancelling and access rules checked against the deletion scheduler, cancel route and nightly job -->
# Data deletion and trial expiry flow

Coverboard never deletes your data the moment you close your account or run out of trial. Every deletion goes through a 30-day grace period, with audit-logged checkpoints along the way and an admin email at every step. This page explains how the flow works — what triggers it, how to back out, and what actually gets removed at the end.

---

## What can trigger deletion

There are four scenarios where your organisation enters the deletion pipeline:

1. **You asked us to delete it.** An admin clicked **Delete account and all data** under **Settings → Delete organisation**.
2. **Your trial ended without a card.** Stripe paused your subscription and we started the trial-expired grace clock.
3. **Your subscription was cancelled.** Either you scheduled a cancel-at-period-end and it ran its course, or Stripe sent us a `customer.subscription.deleted` webhook.
4. **Payments kept failing.** After Stripe retries are exhausted, the org enters the same grace flow.

Whichever path triggers it, the org row is updated with `deletionRequestedAt`, `deletionScheduledFor` (now + 30 days), and `deletionReason`. A `DataDeletionAudit` row with event `scheduled` is written, and the admin gets an email confirming the date.

---

## The 30-day grace period

Once scheduled, your account is in a 30-day window where:

- **All data is still on disk, untouched.**
- A persistent red banner appears on every dashboard page so the team knows what's happening.
- The deletion can be cancelled at any point in the window (see below): by paying, if the team is locked, or from **Settings → Delete organisation** if it isn't.

What happens to access depends on which path triggered it:

- **Billing-triggered** (paused / cancelled / payment failed) — the org `plan` is set to `LOCKED` and the lock screen takes over. Only `/settings/billing`, `/settings/profile`, `/account/delete`, `/api/billing`, `/api/account`, `/api/auth`, `/login`, `/signup`, `/logout` and `/locked` are reachable. The admin has to pay or add a card to recover.
- **User-requested** (admin clicked Delete account) — any Stripe subscription is cancelled straight away, so a team on a trial or a paid plan is then locked like the billing-triggered case. A Free team, with no subscription, keeps working normally during the window so the admin can wind down (export data, finish pending approvals, tell the team).

For trial-expired cases the flow has two stages: first a `trialExpiredGraceEndsAt` is set 30 days out (`trial_grace_started` audit). When that date passes, a daily cron promotes the org to a full `scheduled` deletion (a second 30-day window). In effect, trial users get up to 60 days from trial end before any data is touched.

---

## Cancelling a scheduled deletion

**A locked team keeps its data only by paying.** Add a card and pay, or reactivate the subscription for a cancel-at-period-end. That cancels the deletion and the trial's 30-day grace date, and the Stripe webhook writes an audit entry. **Cancel deletion and keep my data** (`POST /api/account/delete/cancel`) refuses while the team is locked: otherwise an unpaid team could keep its data forever.

**A team that isn't locked** (a Free team that asked for deletion) can use **Cancel deletion and keep my data** on the Settings page.

The daily job only turns an expired grace date into a scheduled deletion for teams that are still locked, so a team that has come back is never scheduled.

---

## What runs at the end

A daily cron at `/api/cron/process-deletions` (scheduled via `vercel.json` to run at 02:00 UTC) does two things:

1. **Promote** any org whose `trialExpiredGraceEndsAt` has elapsed but isn't yet scheduled — they enter their second 30-day window
2. **Execute** any org whose `deletionScheduledFor` is in the past

Execution runs in a single database transaction with a 60-second timeout and removes:

- All leave requests, weekly earnings, weekly hours, and carry-over balances for users in the org
- All password reset tokens and Jira user mappings
- The Jira integration, bank holidays, public holidays, leave types, and audit logs for the org
- All users in the org

The organisation row itself is **not** deleted — it is anonymised to a stub (name set to `[deleted organization]`, slug rewritten, all Stripe IDs cleared, plan set to `LOCKED`, `deletionConfirmedAt` set). This stub stays so foreign key references survive and so you can see in the `DataDeletionAudit` table that a deletion happened.

A final `executed` audit entry is written and the original admin gets an "account deleted" email.

If anything fails mid-transaction, a `failed` audit entry is recorded with the error message and the deletion is retried on the next cron run.

---

## What you actually lose

After execution, none of your team's personal data, leave history, sickness notes, weekly earnings, or audit logs are recoverable. The stub organisation row keeps a paper trail (in `DataDeletionAudit`) of what happened and when, and that's it.

If you need a copy of any data before deletion runs, export it during the grace period — most reports support CSV export from **Reports**, and admins can pull the audit log from **/audit** or `GET /api/audit-logs`.
