# Krid.ai test results

Verified on 23 December 2026 with Node.js 24 and Chrome on Windows. The production build served its media, model, fonts and WASM from localhost.

| Test | Observed evidence |
| --- | --- |
| Clean installation, TypeScript and production build | `npm ci`, type checking and Vite production build completed. `npm audit` reported zero known dependency vulnerabilities at verification time. |
| Unit tests | Nine passed, covering joint angles, confidence, repetition phases, tracking interruption, plank hold timing, crossing interpolation, campaign denominators and matched-method comparisons. |
| Sit-up sample | Two browser runs detected 2 and 4 experimental cycles in the same 9.8-second clip. The first tracked 92 of 129 samples and flagged the result for review. The second tracked 110 of 135. The sample is prerecorded practice without a reference count. |
| Full camera assessment | Real browser pose inference on a prerecorded virtual camera input ran to automatic completion at 45.0 s. One run produced 11 cycles and tracked 337 of 483 sample frames. Permission denial, permission grant, pause, resume, reset and track release were exercised. |
| Push-ups | A licensed clip produced 5 detected reps in the first 45.0 s, with 669 tracked samples in one run. |
| Bodyweight squat | A licensed single-cycle clip with the first and last frames held 0.6 s produced 1 detected rep. All 35 analysed frames tracked in that run. |
| Forearm plank | A public-domain training clip produced an 8.9-second longest aligned hold and tracked 149 of 158 sampled frames. |
| Sprint feasibility | The bundled running drill returned a 5.03 s finish media timestamp and 2.55 s between image markers on the final browser run. The finish bracket was 66 ms and the mean model runtime was 50 ms. A prior run with hand-set equivalent markers yielded 2.61 s and a 33 ms bracket. The interval has no surveyed length or gate reference. |
| Coach workflow | Registered a fictional athlete, created a campaign, recorded a manual broad-jump result, revised its quality label, and confirmed that the programme summary updated. Recorded a referral with rationale and destination. |
| Reports and refresh | Saved a practice report with coach notes, downloaded JSON, refreshed the route and verified passport history and baseline/follow-up values. |
| Browser and responsive layout | Desktop Chrome and Pixel 7 emulation exercised. Both mobile pages fit the device viewport width without horizontal page scrolling. The browser workflow observed no off-origin requests and no application console errors. MediaPipe reported an informational XNNPACK startup message through stderr. |

Actual rep and hold results can vary with device performance, sampling and framing. The values above show real model execution. They are neither a comparison to a ground-truth tally nor physiological measurements for the fictional athletes. Physical phone testing, field equipment, paired reference errors, test–retest reliability and professional accuracy remain open. Docker could not be started on this machine because the CLI is absent. AWS was scoped to local at the user's direction and no cloud resources were used.

## Reproduce

From `sportsync-frontend`, run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `node scripts/serve-demo.mjs`. In a second terminal, run `node tests/browser-demo.mjs`. Set `KRID_EVIDENCE` to a writable folder for screenshots and `KRID_RECORD=1` after `npx playwright install ffmpeg` to record the browser run. Use `KRID_BASE_URL` to test a different local origin.

For virtual-camera QA, convert the bundled practice file to Y4M with FFmpeg at 480 × 270, 20 fps, YUV 4:2:0, and run `node tests/camera-demo.mjs <path-to-y4m>` in Chrome. Chromium loops the fixture on the virtual camera. The supplemental QA footage was used locally for engineering checks. [Interval Push-ups, Taco Fleur, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Interval_Push-ups.webm) · [Bodyweight Squats, Danielflefil, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Bodyweight_Squats.gif) · [Get Fit: Improving Your Plank Form, Parker Dummer, DVIDS](https://www.dvidshub.net/video/1000181/get-fit-improving-your-plank-form)
