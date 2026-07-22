#!/usr/bin/env bash
# Create KinCare hackathon subissues in the current GitLab repo.
# Run with: bash scripts/create-issues.sh
# Delete this script after the issues are created.

set -euo pipefail

glab issue create -y -t "Subissue: Replace mock AI with real or richer mocked Workers AI" -d "$(cat <<'EOF'
## Scope
The skeleton currently uses hard-coded string matching in `src/server/ai/mock.ts` for phishing detection and fact extraction. Replace or enhance this with real Cloudflare Workers AI calls (or a richer mock) so inbound emails are parsed more realistically.

## Acceptance criteria
- `analyzeEmail` calls `env.AI.run(...)` for classification and extraction, or a deterministic mock that returns structured JSON.
- `assistForm` and `summarizeHealth` use patient facts/logs to generate useful output.
- Graceful fallback when AI is unavailable.

## Files to touch
- `src/server/ai/mock.ts` (rename or extend)
- `src/server/routes/emails.ts`
- `src/server/routes/assistance.ts`
- `src/server/routes/exports.ts`
EOF
)"

glab issue create -y -t "Subissue: Implement Cloudflare Email Routing or realistic email receive endpoint" -d "$(cat <<'EOF'
## Scope
Email is currently simulated via `POST /api/emails/inbound`. For the hackathon demo we can keep this endpoint, but make it realistic enough that it could be wired to Cloudflare Email Routing.

## Acceptance criteria
- Inbound email handler validates sender, recipient, and body.
- Suspicious detection flag is surfaced in the UI.
- Extracted facts are persisted to `supermemory_facts`.
- Document how to connect a real Email Routing worker in `wrangler.jsonc`.

## Files to touch
- `src/server/routes/emails.ts`
- `wrangler.jsonc`
- `src/client/pages/EmailDemo.tsx`
EOF
)"

glab issue create -y -t "Subissue: Add voice recording upload/playback via R2" -d "$(cat <<'EOF'
## Scope
`HealthLog` has a `recording_key` column but the skeleton does not record or play audio. Add a browser-based voice recorder that uploads to R2 and a player for existing recordings.

## Acceptance criteria
- Patient can record from the health log page.
- Recording is uploaded to `env.RECORDINGS` with a unique key.
- `recording_key` is stored on the health log row.
- Existing recordings can be played back in the patient view.

## Files to touch
- `src/client/pages/HealthLogPage.tsx`
- `src/client/pages/PatientView.tsx`
- `src/server/routes/healthlogs.ts`
- `wrangler.jsonc`
EOF
)"

glab issue create -y -t "Subissue: Patient accessibility UI polish" -d "$(cat <<'EOF'
## Scope
The MVP persona includes frail elderly patients. The patient view needs larger text, high contrast, and simple navigation.

## Acceptance criteria
- Patient view respects profile preferences (font size, contact preference).
- Large touch targets and clear call-to-action buttons.
- Today's reminders are prominently displayed.
- Reduce cognitive load by limiting cards per screen.

## Files to touch
- `src/client/pages/PatientView.tsx`
- `src/client/theme.ts`
- `src/client/components/Layout.tsx`
EOF
)"

glab issue create -y -t "Subissue: Carer multi-patient analytics dashboard" -d "$(cat <<'EOF'
## Scope
The innovation angle is "individual patient fingerprinting + multi-patient analytics for carers." The dashboard currently only lists carees. Add lightweight analytics.

## Acceptance criteria
- Dashboard shows aggregate stats across all carees (upcoming reminders, recent logs, alerts).
- Per-patient fingerprint card is visible and clickable.
- Highlight patients with overdue reminders or suspicious emails.

## Files to touch
- `src/client/pages/Dashboard.tsx`
- `src/server/routes/patients.ts`
- `src/server/routes/carecircles.ts`
EOF
)"

glab issue create -y -t "Subissue: Authentication and actor/patient switching" -d "$(cat <<'EOF'
## Scope
The demo currently hardcodes Sarah as the carer and allows direct patient links. Add a simple way to switch actors and protect routes.

## Acceptance criteria
- Login/select page to choose Sarah (carer) or a patient.
- Patient routes require the selected actor to be the patient or have care circle access.
- Carer routes show only their carees.

## Files to touch
- `src/client/App.tsx`
- `src/client/components/Layout.tsx`
- `src/server/routes/actors.ts`
- `src/server/routes/carecircles.ts`
EOF
)"

glab issue create -y -t "Subissue: Real PDF export generation" -d "$(cat <<'EOF'
## Scope
The export endpoint accepts a `pdf` format but currently returns plain text. Generate a real PDF summary and store it in `env.EXPORTS`.

## Acceptance criteria
- `POST /api/exports/:patientId?format=pdf` returns a downloadable PDF.
- PDF includes patient name, known facts, recent health logs, and reminders.
- PDF is stored in R2 under `exports/`.

## Files to touch
- `src/server/routes/exports.ts`
- `src/client/pages/ExportPage.tsx`
- `package.json` (add a PDF library if needed; ask before adding)
EOF
)"

glab issue create -y -t "Subissue: Idempotent seeding and demo reset flow" -d "$(cat <<'EOF'
## Scope
`migrations/seed.sql` is treated as a migration and uses destructive `DELETE FROM` statements. Separate seed data from schema migrations and provide a reset command.

## Acceptance criteria
- Move seed data out of `migrations/` into a `seed/` directory or script.
- `pnpm db:seed` is idempotent (or drops and recreates safely for demos).
- Add `pnpm demo:reset` for one-command local reset.

## Files to touch
- `migrations/seed.sql`
- `package.json`
- New `seed/` directory or script
EOF
)"

glab issue create -y -t "Subissue: Error handling, loading states, and tests" -d "$(cat <<'EOF'
## Scope
The skeleton has minimal error handling and no tests. Add UI feedback and basic verification.

## Acceptance criteria
- All async UI operations show loading states and error messages.
- Backend returns structured error responses.
- Add at least smoke tests for the main API routes and a frontend render test.

## Files to touch
- `src/client/pages/*`
- `src/client/api.ts`
- `src/server/routes/*`
- New test files
EOF
)"

glab issue create -y -t "Subissue: Production deployment config" -d "$(cat <<'EOF'
## Scope
`wrangler.jsonc` contains placeholder values (`<your-database-id>`) and a local account ID. Prepare it for real deployment.

## Acceptance criteria
- Replace `<your-database-id>` with a real D1 database ID (or env var).
- Confirm `account_id` matches the deployment account.
- Create/configure R2 buckets `kincare-recordings` and `kincare-exports`.
- Document `pnpm deploy` steps and any required env vars.

## Files to touch
- `wrangler.jsonc`
- `.env` or `.dev.vars` example
- `package.json`
EOF
)"
