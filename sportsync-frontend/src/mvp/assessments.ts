export const references = {
  khoj: 'https://khoj-qa.nsde.in/tests',
  uat: 'https://khoj-uat.nsde.in/',
  handbook: 'https://www.gsrmaths.in/2026/12/ap-khoj-programme-2026-guidelines-tests-handbook.html',
  sai: 'https://sportsauthorityofindia.nic.in/sai_new/public/assets/uploads/circulars/1700479915_Circular%207.pdf',
  school: 'https://schoolfitness.kheloindia.gov.in/UploadedFiles/SampleData/AdminManual.pdf',
  fit: 'https://fitness.kheloindia.gov.in/Files/Fitness%20Protocols%20for%20Age%2005-18%20Years%20v1%20%28English%29.pdf',
  sportathon: 'https://www.sportathonfoundation.org/index.html',
  sample: 'https://commons.wikimedia.org/wiki/File:Situps-tokyoarea-2018.webm',
  sprintSample: 'https://www.dvidshub.net/video/699154/straight-leg-shuffle-sprint',
}

export type Exercise = 'situps' | 'pushups' | 'squats' | 'plank'
export type Assessment = {
  id: string
  name: string
  group: string
  unit: string
  mode: 'Manual' | 'Experimental pose'
  protocol: string
  method: string
  equipment: string
  validation: string
  limits: string
  measure: string
  min: number
  max: number
  step: string
  duration?: number
  exercise?: Exercise
  camera?: string
  instructions?: string
  lowerIsBetter?: boolean
}

export const battery: Assessment[] = [
  {
    id: 'height',
    name: 'Height',
    group: 'Growth',
    unit: 'cm',
    mode: 'Manual',
    measure: 'Standing stature',
    min: 50,
    max: 250,
    step: '0.1',
    protocol:
      'Measure standing stature without shoes, heels down and gaze level, using a stadiometer and lowered headpiece. The SAI school manual describes standing height measurement as well.',
    method: 'Coach enters the measured stature in centimetres.',
    equipment: 'Level floor, stadiometer, recording device.',
    validation: 'Check stadiometer against a known length and repeat with a second trained assessor.',
    limits:
      'Posture, head position and hair affect the reading. An uncalibrated camera cannot recover stature reliably.',
  },
  {
    id: 'weight',
    name: 'Weight',
    group: 'Growth',
    unit: 'kg',
    mode: 'Manual',
    measure: 'Body mass',
    min: 5,
    max: 300,
    step: '0.1',
    protocol:
      'With shoes removed, stand centrally and still on the scale. Read settled body mass. The SAI school manual also specifies weighing on a scale.',
    method: 'Coach enters the stable reading in kilograms.',
    equipment: 'Zeroed digital scale on a hard, flat surface.',
    validation: 'Verify zero, check calibration weights and repeat under consistent conditions.',
    limits:
      'Clothing, surfaces and time of day affect readings. Body mass is not observable from camera landmarks.',
  },
  {
    id: 'reach',
    name: 'Sit and reach',
    group: 'Flexibility',
    unit: 'cm',
    mode: 'Manual',
    measure: 'Forward reach',
    min: -40,
    max: 90,
    step: '0.1',
    protocol:
      'The KHOJ preview uses a floor tape with heels spread about 30 cm and aligned to its 23 cm mark. Reach forward with legs straight, hold for two seconds and take three attempts. The SAI school manual uses a box variant.',
    method:
      'Coach enters the signed reach relative to the heels. Subtract 23 cm from the KHOJ-style floor-tape reading or subtract the box footplate offset for the separate box variant. Record the setup.',
    equipment:
      'Marked floor tape, mat and level floor. A marked box is used only for the separate box variant.',
    validation:
      'Verify tape or scale zero. Check agreement at fixed knee position and repeat reach under the same setup.',
    limits: 'The floor and box setups differ. Limb proportions, knee bend and bouncing affect results.',
  },
  {
    id: 'vertical',
    name: 'Standing vertical jump',
    group: 'Power',
    unit: 'cm',
    mode: 'Manual',
    measure: 'Jump reach minus standing reach',
    min: 0,
    max: 160,
    step: '0.1',
    protocol:
      'Take a standing reach with heels down. Jump from the spot, reach to mark maximum touch height and subtract standing reach. SAI Centre guidance lists standing vertical jump.',
    method:
      'Coach enters best valid jump reach minus standing reach, recording apparatus and trial rule in notes.',
    equipment: 'Wall scale and chalk or a jump-reach device, safe landing area.',
    validation: 'Compare marks against a calibrated reach device and repeat across trials and assessors.',
    limits:
      'One 2D camera cannot consistently resolve peak fingertip reach. Flight time and reach difference are distinct measures.',
  },
  {
    id: 'broad',
    name: 'Standing broad jump',
    group: 'Power',
    unit: 'cm',
    mode: 'Manual',
    measure: 'Horizontal jump distance',
    min: 0,
    max: 500,
    step: '0.1',
    protocol:
      'Start behind a line and take off with both feet. The portal describes three attempts. Use the nearest heel mark on a valid landing to measure from the takeoff line. SAI Centre guidance lists this test.',
    method: 'Coach enters the best valid taped distance in centimetres and notes fouls or apparatus.',
    equipment: 'Tape measure, starting line, level non-slip landing area.',
    validation: 'Confirm tape zero and landing mark with a second observer across repeated trials.',
    limits:
      'A backward step or hand touch changes validity. Perspective and heel occlusion bias uncalibrated video.',
  },
  {
    id: 'throw',
    name: 'Backward overhead medicine ball throw',
    group: 'Power',
    unit: 'm',
    mode: 'Manual',
    measure: 'First landing distance',
    min: 0,
    max: 40,
    step: '0.01',
    protocol:
      'Face away from the throwing area with heels at the line. Swing and release the ball overhead behind you. SAI Centre guidance lists a medicine-ball test. Confirm the KHOJ ball mass and rules with the assessor.',
    method:
      'Coach enters the best valid taped distance from the line to first contact and logs ball mass and trial rules.',
    equipment: 'Assessor-specified medicine ball, tape, marked line, cleared throwing sector and spotter.',
    validation: 'Fix ball mass and surface. Compare first-contact mark and tape reading across observers.',
    limits: 'Bounce, field of view and landing occlusion prevent reliable single-phone distance.',
  },
  {
    id: 'sprint',
    name: '30 m sprint',
    group: 'Speed',
    unit: 's',
    mode: 'Manual',
    measure: 'Elapsed time over 30 m',
    min: 1,
    max: 120,
    step: '0.01',
    lowerIsBetter: true,
    protocol:
      'The KHOJ portal describes a standing start on a cue, running through a 30 m finish and two trials. SAI Centre guidance lists a 30 m standing-start test.',
    method:
      'Coach enters the best valid time from gates or stopwatch, with start trigger and timing method documented. A separate video feasibility lab uses visible line crossings.',
    equipment: 'Measured 30 m lane and runoff, markers, timing gates or stopwatch.',
    validation:
      'Compare matched events against reference gates. Assess human reaction time and start definitions separately.',
    limits: 'A single view may miss the start. Timing devices and start triggers produce different readings.',
  },
  {
    id: 'shuttle',
    name: '4 × 10 m shuttle run',
    group: 'Agility',
    unit: 's',
    mode: 'Manual',
    measure: 'Elapsed time over four lengths',
    min: 2,
    max: 240,
    step: '0.01',
    lowerIsBetter: true,
    protocol:
      'Complete four 10 m lengths. The KHOJ preview describes touching the lines by hand at turns and running across the start line to finish. SAI Centre guidance lists this distance.',
    method:
      'Coach checks turn touches and enters elapsed time. Record timing device, surface and any retest.',
    equipment: 'Two measured lines 10 m apart, non-slip surface, stopwatch or timing gates, assessor.',
    validation:
      'Check distance and turn validity with a second assessor and compare timing against a suitable reference.',
    limits:
      'Hand touches and lane positions are easily occluded. A timing-only sensor cannot judge turn validity.',
  },
  {
    id: 'situps',
    name: 'Sit-ups in 45 seconds',
    group: 'Core endurance',
    unit: 'reps',
    mode: 'Experimental pose',
    measure: 'Full movement cycles in 45 seconds',
    min: 0,
    max: 150,
    step: '1',
    duration: 45,
    exercise: 'situps',
    protocol:
      'The KHOJ preview describes a 45-second test with bent knees, feet held by a partner and hands clasped behind the neck. Elbows reach the knees on each ascent and return to the mat. The SAI school test is a separate 30-second partial curl-up. Confirm the final rules with the assessor.',
    method:
      'Browser pose tracks torso inclination and a bent knee from the clearer side. A sustained low → high → low cycle counts once. A coach may instead enter a conventional 45-second count.',
    equipment:
      'Mat, stable side-on phone or webcam, clear floor, even light and a coach with stopwatch for reference.',
    validation:
      'Compare with two independent observers counting full reps in the same 45-second window. Reconcile disagreements and measure test–retest repeatability.',
    limits:
      'Torso inclination is a proxy. It cannot verify hand placement, contact with knees or mat, or external assistance. Occlusion and out-of-plane motion can miss reps.',
    camera:
      'Place the camera side-on near mat height. Keep shoulders, hips, knees and ankles in frame. Use a level camera and even lighting.',
    instructions:
      'Begin lying back, with knees bent and feet down. Rise and return with control. The coach supervises range and safe technique.',
  },
  {
    id: 'endurance',
    name: '800 m endurance run',
    group: 'Endurance',
    unit: 's',
    mode: 'Manual',
    measure: 'Elapsed time over 800 m',
    min: 30,
    max: 3600,
    step: '0.1',
    lowerIsBetter: true,
    protocol:
      'The KHOJ preview describes one 800 m attempt after warming up, from a standing start on a cue, with walking permitted. Time to the finish. The SAI school manual describes a 600 m run/walk and SAI Centre distances differ by age.',
    method: 'Coach enters stopwatch or transponder time after counting laps. Record course and timing setup.',
    equipment: 'Measured course, lap counter, stopwatch or timing system, supervising coach.',
    validation:
      'Verify distance and laps, record environmental conditions and compare timing with an independent reference.',
    limits:
      'One phone cannot reliably observe an entire course. Surface, pacing and weather affect comparisons.',
  },
]

export const supplemental: Assessment[] = [
  {
    id: 'pushups',
    name: 'Push-ups',
    group: 'Upper-body endurance',
    unit: 'reps',
    mode: 'Experimental pose',
    measure: 'Completed repetitions in up to 45 seconds',
    min: 0,
    max: 150,
    step: '1',
    duration: 45,
    exercise: 'pushups',
    protocol:
      'Supplemental Krid.ai variant. SAI school guidance has push-up and modified push-up variants with their own rules.',
    method:
      'Side-view elbow angle detects extended → bent → extended cycles. Shoulder–hip–ankle alignment supplies a form cue.',
    equipment: 'Non-slip floor, stable side-on phone, even light.',
    validation: 'Compare with two observers using the same variant and range.',
    limits: 'Hands, elbows and floor contact can be occluded. Modified variants require separate validation.',
    camera: 'Keep wrist, elbow, shoulder, hip and ankle visible from the side.',
    instructions: 'Start with arms extended and body aligned. Lower under control, then return to extension.',
  },
  {
    id: 'squats',
    name: 'Bodyweight squats',
    group: 'Lower-body endurance',
    unit: 'reps',
    mode: 'Experimental pose',
    measure: 'Completed repetitions in up to 45 seconds',
    min: 0,
    max: 150,
    step: '1',
    duration: 45,
    exercise: 'squats',
    protocol: 'Supplemental Krid.ai bodyweight squat practice assessment.',
    method:
      'Side-view knee angle detects standing → bent → standing cycles. The torso position adds a framing cue.',
    equipment: 'Clear non-slip area and stable side-on phone.',
    validation: 'Compare poses and rep counts across coaches, angles and squat depths.',
    limits:
      'Knee angle is a coarse range cue and cannot assess knee tracking across planes or diagnose issues.',
    camera: 'Set the phone side-on, with shoulders and feet in view throughout.',
    instructions: 'Start standing. Bend at the hips and knees with control and return to standing.',
  },
  {
    id: 'plank',
    name: 'Forearm plank',
    group: 'Core endurance',
    unit: 's',
    mode: 'Experimental pose',
    measure: 'Longest tracked aligned hold in up to 90 seconds',
    min: 0,
    max: 90,
    step: '0.1',
    duration: 90,
    exercise: 'plank',
    protocol: 'Supplemental Krid.ai forearm plank practice assessment.',
    method:
      'Times continuous segments where shoulder, hip and ankle are aligned, torso is near horizontal and elbow stays bent.',
    equipment: 'Mat, stable side-on phone and stopwatch for reference.',
    validation: 'Compare longest holds with coach-timed valid intervals.',
    limits: 'Pose loss can split a hold. 2D angles cannot verify full body position or load.',
    camera: 'Set the phone beside the mat. Keep elbow, wrist, shoulder, hip and ankle visible.',
    instructions: 'Set elbows under shoulders, extend legs and hold a straight body line.',
  },
  {
    id: 'balance',
    name: 'Single-leg balance',
    group: 'Balance',
    unit: 's',
    mode: 'Manual',
    measure: 'Time until balance is lost',
    min: 0,
    max: 600,
    step: '0.1',
    protocol:
      'Supplemental coach-timed variant. The SAI school manual describes Flamingo Balance with its own equipment and scoring.',
    method:
      'Coach times the chosen fixed stance until a foot touches down or setup changes. Note stance, footwear and time cap.',
    equipment: 'Level non-slip area, stopwatch and spotter.',
    validation: 'Assess repeatability by leg and stance, with criteria fixed before testing.',
    limits: 'Surface and stance change scores. A single camera may miss contact or support.',
  },
]

export const assessments = [...battery, ...supplemental]
export const assessmentById = Object.fromEntries(assessments.map((test) => [test.id, test]))
