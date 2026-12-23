# Krid.ai

Krid.ai is an independent, unregistered grassroots sports technology initiative. The demonstration lets school and community coaches organise physical assessments, review measurements and track individual progress. It uses fictional athlete records and gives coaches control of shortlisting and referrals.

## Run the demonstration

Use Node.js 24 on this checkout.

```powershell
git switch sports-talent-mvp
cd sportsync-frontend
npm ci
npm run typecheck
npm test
npm run build
node scripts/serve-demo.mjs
```

Open [Krid.ai on localhost](http://127.0.0.1:4173/) in Chrome or Edge. To develop with hot reload, use `npm run dev`. The production bundle serves the model, WASM, fonts and prerecorded clip locally. It works without internet after installing dependencies and building, or when using the extracted production demo package.

Choose **Launch sit-up demo**, **Load demo footage**, then **Analyse footage**. Review the count and save the practice report to the fictional athlete’s passport. Use the manual reference option for a conventional coach count. A live camera attempt requires on-screen consent, browser permission and a coach-supervised setup.

## Workspace

- The KHOJ-inspired centre covers ten tests with reference instructions, equipment, methods, validation requirements and limits. Nine default to a coach-entered reading from conventional equipment. The 45-second sit-up station also supports experimental pose tracking.
- Push-ups, squats and forearm plank are supplemental pose stations. Single-leg balance is a supplemental manual station. The sprint lab examines visible crossings in recorded video with frame timing and processing diagnostics.
- Campaigns support rosters, baseline and follow-up rounds. Passports retain source, method, quality and review history. The fictional programme dashboard reports participation, coverage, completion, reassessment, comparable changes and measurement quality.
- The proposed Sportathon pilot uses publicly documented programme descriptions. Krid.ai has no institutional endorsement, integration or partnership to report.

The Vite entry and production Dockerfile serve the assessment workspace. Legacy booking, social, matchmaking and marketplace routes were retired from the demo entry. The original code and history remain available in the repository.

## Deployment

The meeting deployment is local. The configured AWS profile had expired, and the workspace proceeded locally at the user's direction. No cloud resources were created and account credit eligibility was unverified.

For a future authorised Amplify Hosting deployment, build first and create a ZIP whose root contains `index.html`, `assets/`, `models/`, `pose-runtime/` and `media/`.

```powershell
cd sportsync-frontend
npm ci
npm run build
Compress-Archive -Path dist/* -DestinationPath krid-amplify.zip -Force
```

Confirm the target account, IAM permissions, applicable credit balance and storage and transfer rates. In Amplify Hosting, choose **Create new app → Deploy without Git**, provide the app and branch names, and upload that ZIP. Use the HTTPS URL returned by Amplify. Open a hash route such as `/#/assessments/situps`, refresh it, verify the WASM and model requests, run a sample attempt, and verify camera permission on the deployed origin. See [AWS manual deploys](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html) and [AWS Amplify pricing](https://aws.amazon.com/amplify/pricing/).

## Project notes

[Architecture](ARCHITECTURE.md) · [Meeting demo](DEMO_GUIDE.md) · [Tests](TEST_RESULTS.md) · [Technical limits](TECHNICAL_LIMITATIONS.md) · [Pilot roadmap](PILOT_ROADMAP.md) · [Project state](PROJECT_STATE.md)
