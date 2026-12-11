# Yarpoe web data contract

The website foundation uses fictional TypeScript fixtures. The following contract describes the existing Android backend and the proposed website integration.

## Existing Firestore schema

| Path or field | Type and behavior |
| --- | --- |
| `organisations/{uid}` | A trusted approval tied to one Firebase Auth account. Its `name` must be a nonblank string up to 120 characters. Clients can read their own approval record. Trusted administrators manage approvals. |
| `opportunities/{id}` | Canonical listing. The document key is its ID. |
| `title`, `description`, `organisationName` | Required strings, limited to 120, 4,000 and 120 characters. The rules require organisation writers to use the name in their approval record. |
| `ownerUid` | Required owner UID. Organisation clients can edit only their own records while approved. |
| `type` | One of `internship`, `scholarship`, `fellowship`, or `full-time job`. |
| `deadline` | Required Firestore Timestamp. Android's editor writes UTC midnight for the chosen calendar date. |
| `published` | Required boolean. Android creates a draft with `false`. Signed-in seekers can discover records with `true`. |
| `applicationUrl` | Optional HTTPS application URL on Android, up to 2,048 characters. Required for web publication. |

## Mobile compatibility

Use the existing canonical path, field names, field types and category values. In particular, keep the existing deadline Timestamp in Firestore and keep attribution in a companion document. Older records may have no application URL or web companion document. Android can continue reading these records according to its existing rules. The current rules deny unauthenticated reads of canonical opportunities and deny client access to unmatched paths.

## Proposed web publication record

Use `webPublications/{id}` with the same document key as the canonical opportunity. The website server should derive both IDs from the Firestore document keys.

| Field | Intended use |
| --- | --- |
| `status` | `approved` permits public display if the canonical listing also qualifies. `withdrawn` disables public display. A missing companion is private. |
| `sourceName` | Name of the publisher responsible for the original announcement, up to 120 characters. |
| `sourceUrl` | HTTPS URL for the original announcement, up to 2,048 characters. |
| Editorial metadata | The future admin workflow can record actor and action timestamps here. These fields are private. |

The source link attributes the announcement. The application link points to where the applicant applies. Both can point to the same URL when the original page also accepts applications.

## Public visibility and fields

A public list, detail page or sitemap may include a listing only if its canonical record is published, its matching companion record is approved, and both records pass validation. Missing or mismatched records, malformed values, drafts, withdrawn listings and legacy-only listings are ineligible. Both URLs must pass HTTPS validation. The [TypeScript projection](../web/src/lib/opportunity.ts) applies this rule to normalized records and constructs the public result explicitly.

The public allowlist is `id`, `title`, `description`, `organisationName`, `type`, `deadline`, `applicationUrl`, `sourceName`, and `sourceUrl`. Owner UIDs and editorial metadata are private. When live integration is implemented, Next.js server code must enforce this rule on every public read because the Firebase Admin SDK uses IAM and bypasses Firestore Security Rules.

## Deadlines

At the read boundary, convert the Timestamp to its UTC calendar date in `YYYY-MM-DD` form. Render that date in UTC to keep the day stable across time zones. If the site adds an expiry label, treat the deadline day as inclusive in the relevant local calendar, consistent with Android's date-only behavior. Expiry is distinct from withdrawal. A past date alone does not alter publication eligibility.

## Publication and withdrawal

For the initial editorial flow, an authorized administrator can save a canonical draft and then publish it by setting `published: true` and approving its web companion in one Firestore transaction or batch. Both links and attribution should be verified before approval.

A web-only withdrawal sets the companion to `withdrawn`. A withdrawal from both channels also sets canonical `published` to `false`, atomically for an editorial action. A direct canonical unpublish makes the opportunity web-ineligible regardless of the companion. When both flags are changed together, batch the writes to avoid partially published state.

On subsequent requests, withdrawn listings should drop out of discovery and the sitemap, and their detail route should return `404`. When adding caching, verify that invalidation covers all three surfaces. Before enabling organisation publishing on the web, require renewed review when approved content changes materially.
