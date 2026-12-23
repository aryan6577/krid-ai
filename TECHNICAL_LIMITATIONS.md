# Technical limitations

## National protocol references

The KHOJ inspiration is the ten-test battery published in the programme preview. The UAT URL supplied for this task could not be read through the research tool. The accessible QA/DEV material was checked against the SAI indicative Khelo India Centre circular and the published SAI school assessment manual, plus Fit India age guidance. The QA preview says final equipment, protocols and norms are notified by SAI. Related SAI documents use variations such as a box sit-and-reach, 30-second partial curl-up, 50 m dash, 600 m run/walk and age-specific endurance distances. The app documents the differences at the relevant station and keeps official norms and scores out of the local workflow.

- [KHOJ preview tests](https://khoj-qa.nsde.in/tests)
- [SAI Khelo India Centre indicative protocols](https://sportsauthorityofindia.nic.in/sai_new/public/assets/uploads/circulars/1700479915_Circular%207.pdf)
- [SAI school test administration manual](https://schoolfitness.kheloindia.gov.in/UploadedFiles/SampleData/AdminManual.pdf)
- [Fit India age 5–18 guidance](https://fitness.kheloindia.gov.in/Files/Fitness%20Protocols%20for%20Age%2005-18%20Years%20v1%20%28English%29.pdf)

## Measurement decisions

| Test | Measurement in this demo | Field limitation |
| --- | --- | --- |
| Height, weight | Stadiometer and scale entered by a coach | Phone video has no reliable scale for stature and no direct mass measurement. |
| Sit and reach | Tape or separately labelled box reading, converted to heel/footplate zero | Setup and zero must match for comparison. |
| Standing vertical jump | Jump reach minus standing reach | Flight time and reach difference are different quantities. |
| Standing broad jump | Tape to closest valid heel mark | Assessors determine takeoff and landing validity. |
| Backward overhead medicine ball throw | Tape to first contact, with mass and trials in notes | Ball flight and landing might not share the frame. |
| 30 m sprint, 4 × 10 m shuttle, 800 m endurance | Reference timing entered by a coach | Start cues, touches, laps and equipment need field supervision. |
| 45-second sit-ups | Experimental pose count or coach count | Torso and knees are visible proxies. The system cannot verify contacts, hand position, support or official rep validity. |
| Push-ups, squats, forearm plank | Supplemental experimental pose tracking | Side-on thresholds are technique-sensitive and require suitable lighting and framing. |
| Single-leg balance | Coach-timed stance | Foot contact and external support can be occluded. |
| Sprint lab | One or two visible line crossings in a clip | A finish timestamp is not a full sprint time. There is no distance calibration or camera synchronisation. |

Tracking coverage is the proportion of **sampled** frames meeting landmark criteria. It is not an accuracy score. Brief missing landmarks stop phase confirmation; gaps over 400 ms discard a pending exercise cycle. Pauses interrupt measurement continuity. Mirroring, background people, perspective, clothing, camera vibration and frame rate may change results.

Timing uses video presentation timestamps when the browser supports them, with current-time fallback. A crossing bracket gives sample spacing rather than empirical error. Browser decoding, sensor exposure and clock provenance differ from external gates and native capture APIs. [Browser video frame callbacks](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback) · [Android Camera2 capture timestamps](https://developer.android.com/reference/android/hardware/camera2/CaptureResult#SENSOR_TIMESTAMP)

Offline operation is available through the locally served package. A first visit to a remote static host requires downloading dependencies and model files. The demo has no sync, managed accounts or guaranteed offline caching for remote origins. It is limited to one browser profile and origin. Clearing browser data removes local changes.

Professional-grade accuracy, Android device coverage, fairness across age groups and talent identification outcomes require empirical validation. The system records per-test results and leaves evaluation and referrals with trained people.
