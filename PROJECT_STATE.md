# Krid.ai project state

Branch `sports-talent-mvp`, created from original `master` at `519c11d`. The MVP implementation milestone is `4905032`. Goal is a meeting-ready grassroots athlete assessment workspace with a working on-device computer vision demonstration.

The public entry was replaced with the independent field workspace. Assessment catalogue, athlete passports, campaign rounds, manual capture, pilot proposal, synthetic programme metrics and real MediaPipe inference are implemented. Legacy code is retained in the branch and excluded from the application entry.

The clean install, TypeScript check, nine unit tests, production build and browser workflow passed. A virtual-camera test exercised the 45-second timer, permission states, controls and stream release. The physical phone matrix and paired field-reference measurements remain for the proposed pilot. See `TEST_RESULTS.md` for observed output and reproducible commands.

From `sportsync-frontend`, run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `node scripts/serve-demo.mjs`. The standalone server serves the verified production build at `http://127.0.0.1:4173/`. Run `node tests/browser-demo.mjs` in a second terminal.

AWS deployment was scoped to local only at the user’s direction after the configured profile reported an expired session. No AWS resources were provisioned.
