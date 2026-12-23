import type { Exercise } from './assessments.ts'
import { measurePose } from './pose.ts'
import type { Landmark, Pose } from './pose.ts'

type Phase =
  | 'Find start'
  | 'Ready'
  | 'Rising'
  | 'Lowering'
  | 'Top'
  | 'Bottom'
  | 'Hold'
  | 'Adjust'
  | 'Tracking lost'
const maxGap = 400
const dwell = 95
const settings = {
  situps: { metric: 'torso', label: 'Torso incline', low: 34, high: 55, invert: false },
  pushups: { metric: 'elbow', label: 'Elbow angle', low: 105, high: 151, invert: true },
  squats: { metric: 'knee', label: 'Knee angle', low: 112, high: 154, invert: true },
  plank: { metric: 'line', label: 'Body-line angle', low: 0, high: 0, invert: false },
} as const

export class ExerciseEngine {
  readonly exercise: Exercise
  readonly config: (typeof settings)[Exercise]
  reps = 0
  longestHoldMs = 0
  tracked = 0
  sampled = 0
  phase: Phase = 'Find start'
  cue = 'Move into the starting position.'
  angle: number | null = null
  minAngle = Infinity
  maxAngle = -Infinity
  private smoothed: number | null = null
  private side: number | null = null
  private lastGood: number | null = null
  private lastInput = -Infinity
  private state: 'find' | 'start' | 'target' = 'find'
  private candidate: { key: string; since: number } | null = null
  private holdStart: number | null = null
  private cycleStart = 0

  constructor(exercise: Exercise) {
    this.exercise = exercise
    this.config = settings[exercise]
  }

  frame(points: Landmark[], width: number, height: number, time: number) {
    if (this.lastGood !== null && time - this.lastGood > maxGap) this.interrupt()
    const measurement = measurePose(
      points,
      width,
      height,
      this.exercise === 'pushups' || this.exercise === 'plank',
      this.side,
    )
    if (measurement) this.side = measurement.side
    this.sample(measurement?.pose ?? null, time)
  }

  sample(pose: Pose | null, time: number) {
    if (!Number.isFinite(time) || time <= this.lastInput) return
    this.lastInput = time
    this.sampled++
    if (this.lastGood !== null && time - this.lastGood > maxGap) this.interrupt()
    const value = pose?.[this.config.metric]
    if (!pose || value == null || !Number.isFinite(value)) {
      this.phase = 'Tracking lost'
      this.cue = 'Bring your full body into view and return to the starting position if tracking stays lost.'
      this.angle = null
      this.candidate = null
      this.holdStart = null
      return
    }
    this.tracked++
    this.lastGood = time
    this.smoothed = this.smoothed === null ? value : this.smoothed * 0.35 + value * 0.65
    this.angle = Math.round(this.smoothed)
    this.minAngle = Math.min(this.minAngle, this.angle)
    this.maxAngle = Math.max(this.maxAngle, this.angle)

    if (this.exercise === 'plank') {
      const aligned =
        this.angle >= 160 && pose.torso <= 24 && pose.elbow !== null && pose.elbow >= 52 && pose.elbow <= 121
      this.holdStart = aligned ? (this.holdStart ?? time) : null
      if (this.holdStart !== null) this.longestHoldMs = Math.max(this.longestHoldMs, time - this.holdStart)
      this.phase = aligned ? 'Hold' : 'Adjust'
      this.cue = aligned
        ? 'Hold the position steadily.'
        : 'Line up shoulders, hips and ankles with elbows bent.'
      return
    }

    const low = this.smoothed <= this.config.low
    const high = this.smoothed >= this.config.high
    const atStart = this.config.invert ? high : low
    const atTarget = this.config.invert ? low : high
    const kneesBent = pose.knee >= 35 && pose.knee <= 145
    if (this.exercise === 'situps' && !kneesBent) {
      this.candidate = null
      this.cue = 'Keep knees bent and visible from the side.'
      return
    }

    if (this.state === 'find' && this.sustained(atStart, 'start', time)) {
      this.state = 'start'
      this.cycleStart = time
    } else if (this.state === 'start' && this.sustained(atTarget, 'target', time)) {
      this.state = 'target'
    } else if (
      this.state === 'target' &&
      this.sustained(atStart, 'return', time) &&
      time - this.cycleStart >= 450
    ) {
      this.reps++
      this.cycleStart = time
      this.state = 'start'
    }

    const descentFirst = this.config.invert
    if (this.state === 'find') {
      this.phase = 'Find start'
      this.cue = descentFirst ? 'Start in an extended position.' : 'Start lying back with knees bent.'
    } else if (this.state === 'target') {
      this.phase = atTarget ? (descentFirst ? 'Bottom' : 'Top') : descentFirst ? 'Rising' : 'Lowering'
      this.cue = descentFirst ? 'Return to extension.' : 'Lower back to the starting position.'
    } else {
      this.phase = atStart ? 'Ready' : descentFirst ? 'Lowering' : 'Rising'
      this.cue = descentFirst ? 'Lower with control.' : 'Rise with control, then return to the mat.'
    }
    if (this.exercise === 'pushups' && pose.line < 156)
      this.cue = 'Try to maintain a straight shoulder–hip–ankle line.'
  }

  private sustained(condition: boolean, key: string, time: number) {
    if (!condition) {
      if (this.candidate?.key === key) this.candidate = null
      return false
    }
    if (this.candidate?.key !== key) this.candidate = { key, since: time }
    return time - this.candidate.since >= dwell
  }

  interrupt() {
    this.state = 'find'
    this.candidate = null
    this.smoothed = null
    this.holdStart = null
    this.lastGood = null
    this.side = null
    this.angle = null
    this.phase = 'Find start'
    this.cue = 'Return to the starting position.'
  }

  snapshot() {
    return {
      reps: this.reps,
      hold: Math.round(this.longestHoldMs / 100) / 10,
      phase: this.phase,
      cue: this.cue,
      angle: this.angle,
      angleLabel: this.config.label,
      minAngle: Number.isFinite(this.minAngle) ? this.minAngle : null,
      maxAngle: Number.isFinite(this.maxAngle) ? this.maxAngle : null,
      tracked: this.tracked,
      sampled: this.sampled,
    }
  }
}

export type ExerciseSnapshot = ReturnType<ExerciseEngine['snapshot']>

export class CrossingEngine {
  start: { time: number; bracket: number } | null = null
  finish: { time: number; bracket: number } | null = null
  private previous: { x: number; time: number } | null = null
  readonly startLine: number | null
  readonly finishLine: number
  readonly direction: 1 | -1

  constructor(startLine: number | null, finishLine: number, direction: 1 | -1) {
    this.startLine = startLine
    this.finishLine = finishLine
    this.direction = direction
  }

  frame(x: number | null, time: number) {
    if (this.finish) return
    const previous = this.previous
    this.previous = x === null ? null : { x, time }
    if (x === null || !previous || time <= previous.time || time - previous.time > 300) return
    const crossed = (line: number) =>
      (previous.x - line) * this.direction < 0 && (x - line) * this.direction >= 0
    const crossing = (line: number) => ({
      bracket: time - previous.time,
      time: previous.time + ((time - previous.time) * (line - previous.x)) / (x - previous.x),
    })
    if (this.startLine !== null && !this.start && crossed(this.startLine))
      this.start = crossing(this.startLine)
    if ((this.startLine === null || this.start) && crossed(this.finishLine))
      this.finish = crossing(this.finishLine)
  }
}
