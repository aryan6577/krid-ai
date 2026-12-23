# Architecture

The MVP is a static React 19 and TypeScript interface built by Vite. It uses hash routes so an assessment or report can be refreshed on a basic static host. The Node loopback server serves static assets and video byte ranges. The application needs no server API, server GPU, login or database.

## Measurement path

1. The operator gives camera consent, selects a camera facing preference or selects a local video. The UI keeps the media in the browser using `MediaStream` or a local object URL.
2. The tracking station lazily loads the bundled MediaPipe Pose Landmarker Lite, its JavaScript runtime and CPU WASM variant. The main-thread loop draws visible connections using the model’s normalized coordinates and calculates 2D joint angles in pixel coordinates.
3. Per-exercise rules filter the required landmarks, smooth the measured angle, require a sustained phase and count complete cycles. The sit-up signal is torso inclination with bent-knee gating. Push-ups and squats use elbow and knee flexion respectively. Plank records the longest continuous aligned interval.
4. The camera assessment uses an active monotonic 45-second window for sit-ups. Uploaded clips are measured against their media timeline up to the window limit. A pause, early stop or prerecorded input marks the attempt as practice. The sprint lab uses media-time observations and returns a timestamp or two-line transit estimate.
5. The report retains summary values, method, source, quality and notes. The app stores those fields in browser `localStorage` under a versioned key. Raw frames, face templates and per-frame landmarks are absent from stored records. Manual station recording bypasses the model.

The prior frontend angle calculation was retained in typed form. Its rep tracker and the Python service supplied context for thresholds and failure handling. The existing Railway-style root Dockerfile now builds and serves the static workspace; the legacy backends are outside that entry point.

## Pose engine choice

| Option | Fit for the meeting |
| --- | --- |
| MediaPipe Pose Landmarker Lite | Chosen for 33 landmarks with visibility and a same-origin browser WASM build. CPU avoids a hard GPU dependency. Browser initialization and inference were exercised on the production bundle. |
| TensorFlow.js MoveNet | A reasonable future benchmark. Its 17-keypoint model supports browser inference, with fewer landmarks than MediaPipe and a different runtime. No local head-to-head latency or accuracy benchmark was run. |
| Existing YOLOv8n pose | Repository inference uses Ultralytics and OpenCV in Python, decodes video or JPEG frames, and samples at the service. The meeting build uses local browser inference to avoid frame transfer, connectivity and service startup dependencies. |

[MediaPipe web reference](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web) · [TensorFlow.js pose models](https://github.com/tensorflow/tfjs-models/tree/master/pose-detection)

## Institutional interfaces

Keep the versioned measurement record separable from identity. An authenticated API could associate a pseudonymous athlete ID with a school or programme role issued by Cognito. API Gateway and Lambda could enforce per-site authorisation and idempotent result submission. Optional consented clips could use short-lived S3 uploads with a defined deletion timetable. Use Lakebase for operational records or approved analytics replication and Delta Lake for de-identified longitudinal analytics if needed. Native Android and external timing devices should pass event time, clock source, calibration, equipment ID, method version, reference reading and uncertainty into the same record. Each needs explicit design and review before use.
