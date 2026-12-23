import test from 'node:test'
import assert from 'node:assert/strict'
import { jointAngle, measurePose, torsoX } from '../src/mvp/pose.ts'
import { CrossingEngine, ExerciseEngine } from '../src/mvp/engine.ts'
import { compare, seed, summarize } from '../src/mvp/data.ts'

const pose = { torso: 10, hip: 100, knee: 90, elbow: 95, line: 173 }
const fill = (engine, start, poses) => {
  let time = start
  for (const item of poses) {
    for (let i = 0; i < 5; i++, time += 60) engine.sample(item, time)
  }
  return time
}

test('joint angle handles a right angle, straight joint and collapsed points', () => {
  const origin = { x: 0, y: 0 }
  assert.equal(jointAngle({ x: 1, y: 0 }, origin, { x: 0, y: 7 }), 90)
  assert.equal(jointAngle({ x: -1, y: 0 }, origin, { x: 1, y: 0 }), 180)
  assert.equal(jointAngle(origin, origin, { x: 0, y: 7 }), null)
})

test('pose extraction uses pixel aspect ratio and rejects missing and low-confidence points', () => {
  const pts = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }))
  const set = (id, x, y) => {
    pts[id] = { x, y, visibility: 0.9, presence: 0.8 }
  }
  set(11, 0.35, 0.3)
  set(23, 0.45, 0.5)
  set(25, 0.55, 0.3)
  set(27, 0.65, 0.5)
  assert.equal(Math.round(measurePose(pts, 200, 100, false, null).pose.torso), 45)
  assert.equal(measurePose(pts, 200, 100, true, null), null)
  assert.equal(measurePose([], 200, 100, false, null), null)
  pts[27].presence = 0.3
  assert.equal(measurePose(pts, 200, 100, false, null), null)
  assert.equal(torsoX([]), null)
})

test('sit-up state requires a sustained low-high-low sequence', () => {
  const engine = new ExerciseEngine('situps')
  const tall = { ...pose, torso: 70 }
  let t = fill(engine, 0, [tall, pose, { ...pose, torso: 35 }, pose])
  assert.equal(engine.snapshot().reps, 0)
  t = fill(engine, t, [tall])
  assert.equal(engine.snapshot().phase, 'Top')
  assert.equal(engine.snapshot().reps, 0)
  fill(engine, t, [pose, pose])
  assert.equal(engine.snapshot().reps, 1)
})

test('missing landmarks interrupt sit-up cycles and reset creates an empty attempt', () => {
  const engine = new ExerciseEngine('situps')
  const t = fill(engine, 0, [pose, { ...pose, torso: 70 }])
  engine.sample(null, t)
  assert.equal(engine.snapshot().phase, 'Tracking lost')
  fill(engine, t + 900, [pose])
  assert.equal(engine.snapshot().reps, 0)
  assert.equal(new ExerciseEngine('situps').snapshot().sampled, 0)
})

test('push-up and squat use high-low-high cycles', () => {
  for (const [exercise, joint] of [
    ['pushups', 'elbow'],
    ['squats', 'knee'],
  ]) {
    const engine = new ExerciseEngine(exercise)
    fill(engine, 0, [
      { ...pose, [joint]: 170 },
      { ...pose, [joint]: 80 },
      { ...pose, [joint]: 170 },
    ])
    assert.equal(engine.snapshot().reps, 1)
  }
})

test('plank keeps longest continuous hold and does not extend it through a pause', () => {
  const engine = new ExerciseEngine('plank')
  const t = fill(engine, 0, [pose, pose, pose])
  const before = engine.snapshot().hold
  assert.ok(before > 0.5)
  engine.interrupt()
  fill(engine, t + 1300, [pose])
  assert.equal(engine.snapshot().hold, before)
})

test('timing uses media time interpolation and rejects occlusion gaps', () => {
  const engine = new CrossingEngine(0.2, 0.8, 1)
  engine.frame(0.1, 0)
  engine.frame(0.3, 100)
  engine.frame(0.7, 200)
  engine.frame(0.9, 300)
  assert.ok(Math.abs(engine.start.time - 50) < 0.001)
  assert.ok(Math.abs(engine.finish.time - 250) < 0.001)
  assert.equal(engine.finish.bracket, 100)
  const finishOnly = new CrossingEngine(null, 0.4, -1)
  finishOnly.frame(0.6, 0)
  finishOnly.frame(null, 60)
  finishOnly.frame(0.2, 110)
  assert.equal(finishOnly.finish, null)
  finishOnly.frame(0.8, 180)
  finishOnly.frame(0.2, 260)
  assert.equal(finishOnly.start, null)
  assert.ok(finishOnly.finish)
})

test('campaign denominators use unique rostered slots and exclude practice', () => {
  const campaign = seed.campaigns[0]
  const observed = summarize(campaign, seed.results)
  const extra = { ...seed.results[0], id: 'practice', origin: 'Practice clip' }
  const duplicate = { ...seed.results[1], id: 'repeat' }
  const withPractice = summarize(campaign, [...seed.results, extra, duplicate])
  assert.equal(observed.participants, 4)
  assert.equal(observed.complete, 3)
  assert.equal(observed.returning, 2)
  assert.equal(withPractice.recorded.length, observed.recorded.length)
})

test('comparison excludes method changes and returns matched baseline and follow-up', () => {
  const athleteResults = seed.results.filter((result) => result.athleteId === 'KR-001')
  const rows = compare(athleteResults, 'school-term')
  assert.equal(rows.find((row) => row.test.id === 'situps').delta, 4)
  const changed = athleteResults.map((r) => (r.round === 'followup' ? { ...r, method: 'Alternate' } : r))
  assert.equal(compare(changed, 'school-term').find((row) => row.test.id === 'situps').delta, null)
})
