# Vendrith Chat — Observability & Incident Response

**Scope:** Non-Production implementation and future production-readiness guidance. Production operations are not activated.

## Logging contract

Application and Edge Function logs use structured JSON events and an allow-list. Permitted fields: stable event key, severity, UTC timestamp, request ID, fixed operation name, fixed result, stable error code, duration, and trusted environment label.

Never log message bodies/previews, attachment contents, private Storage URLs or paths, passwords, verification codes, access/refresh tokens, authorization headers, privileged database keys, full Auth records, or arbitrary request/response bodies. Avoid email addresses and usernames. Use request IDs for correlation.

Client logs are not an audit trail. Authorization and privileged mutations remain server-enforced. Moderation history remains the product audit record; operational logs do not replace it.

## Signals and initial alert conditions

| Signal | Initial condition | Response |
|---|---|---|
| Auth failures | Sustained increase or repeated failures from a narrow source | Review Auth health and abuse indicators without exposing account existence. |
| Authorization denials | Sudden increase in RLS/RPC permission errors | Review policy/grant changes and correlated request IDs. |
| Edge Function failures | Sustained 5xx or repeated export/deletion failures | Inspect fixed error codes; never dump request payloads. |
| Database errors | Connection exhaustion, elevated query errors, migration drift | Preserve state and inspect DB health before retrying writes. |
| Storage failures | Upload/download/remove errors or quota anomalies | Review private bucket policy, metadata, and service health. |
| Realtime degradation | Repeated channel errors or stale views | Confirm persisted reads and reconcile from database state. |
| Abuse reports | Repeated reports or rate-limit denials | Use the authorized moderation workflow and preserve reporter privacy. |

These are operational starting points, not active alert rules. No external monitoring vendor, paid log drain, or paging service is configured.

## Incident severity

- **SEV-1 — account/data exposure or destructive cross-user access:** disable the affected feature or privileged endpoint, preserve sanitized logs, restrict credentials, and escalate to the project owner. No ad-hoc bulk cleanup.
- **SEV-2 — broad outage or data-integrity risk:** pause risky writes if required, preserve backup metadata, and follow the recovery runbook.
- **SEV-3 — isolated feature degradation:** record operation, error code, start time, and workaround; repair in Non-Production first.
- **SEV-4 — minor defect:** track for normal maintenance.

## Response procedure

1. Record incident ID, UTC start time, affected environment/service, and severity.
2. Confirm the project reference from trusted deployment configuration. During this phase, the only permitted Supabase target is `npvlokuszipgwrdipeoi`.
3. Preserve sanitized logs and deployment/migration identifiers. Never copy secrets or user content into tickets.
4. Contain with the narrowest reversible action. Do not reset the database or delete user data.
5. Diagnose using service health, error codes, migration history, grants, and recent deployments.
6. Restore only under the Backup & Restore Runbook and explicit approval for any in-place replacement.
7. Reconcile account-deletion requests and moderation/legal holds after restore.
8. Record root cause, impact, timeline, remediation, and prevention without private content.

## Retention and review

- Operational log retention follows actual platform plan/settings; do not assume indefinite availability.
- Proposed Chat security-event retention is 30 days. Proposed moderation evidence retention is 365 days after resolution, subject to legal review and record-specific holds.
- No automated purge or legal-hold scheduler is enabled. Do not delete audit records until legal-hold roles, review cadence, and jurisdictional requirements are approved.
- Review service health weekly during active development and before each release candidate.

## Current limits

- Export failures emit a fixed-category structured event; exported data is never logged.
- Account-deletion failures return stable error identifiers and use a private retry/job record.
- No external error-reporting SDK, log drain, paging integration, or automated alert rule is installed.
- Incident response and alert thresholds are documented but require an operator and dashboard configuration to activate.
