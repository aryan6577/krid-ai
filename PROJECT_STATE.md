# Krid.ai project state

Branch `sports-talent-mvp`, created from original `master` at `519c11d`. Goal is a meeting-ready grassroots athlete assessment workspace with a working on-device computer vision demonstration.

The public entry was replaced with the independent field workspace. Assessment catalogue, athlete passports, campaign rounds, manual capture, pilot proposal, synthetic programme metrics and real MediaPipe inference are implemented. Legacy code is retained in the branch and excluded from the application entry.

Current verification is in progress. From `sportsync-frontend`, run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run preview -- --host 127.0.0.1 --port 4173`. Next, run the production browser workflow and record results in `TEST_RESULTS.md`.

AWS deployment was scoped to local only at the user’s direction after the configured profile reported an expired session. No AWS resources were provisioned.
