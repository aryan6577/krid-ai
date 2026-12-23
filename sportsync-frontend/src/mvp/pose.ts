export type Landmark = { x: number; y: number; visibility?: number; presence?: number }
type Point = { x: number; y: number }
export type Pose = { torso: number; hip: number; knee: number; elbow: number | null; line: number }

export const confidence = (point?: Landmark) =>
  point && Number.isFinite(point.x) && Number.isFinite(point.y)
    ? Math.min(point.visibility ?? 0, point.presence ?? 1)
    : 0

/** Same vector-angle calculation as the legacy tracker, with an explicit pixel coordinate contract. */
export function jointAngle(a: Point, b: Point, c: Point) {
  const ax = a.x - b.x
  const ay = a.y - b.y
  const cx = c.x - b.x
  const cy = c.y - b.y
  const length = Math.hypot(ax, ay) * Math.hypot(cx, cy)
  if (!length) return null
  return (Math.acos(Math.max(-1, Math.min(1, (ax * cx + ay * cy) / length))) * 180) / Math.PI
}

const sides = [
  [11, 13, 15, 23, 25, 27],
  [12, 14, 16, 24, 26, 28],
]
export function measurePose(
  points: Landmark[],
  width: number,
  height: number,
  needsArms: boolean,
  side: number | null,
) {
  if (!width || !height) return null
  const scores = sides.map((indices) =>
    Math.min(
      ...indices
        .filter((_, i) => needsArms || (i !== 1 && i !== 2))
        .map((index) => confidence(points[index])),
    ),
  )
  const selected = side ?? (scores[0] >= scores[1] ? 0 : 1)
  if (scores[selected] < 0.55) return null
  const [shoulder, elbow, wrist, hip, knee, ankle] = sides[selected].map((index) => ({
    x: points[index]?.x * width,
    y: points[index]?.y * height,
  }))
  const hipAngle = jointAngle(shoulder, hip, knee)
  const kneeAngle = jointAngle(hip, knee, ankle)
  const bodyAngle = jointAngle(shoulder, hip, ankle)
  const elbowAngle = needsArms ? jointAngle(shoulder, elbow, wrist) : null
  if (hipAngle === null || kneeAngle === null || bodyAngle === null || (needsArms && elbowAngle === null))
    return null
  const torso = (Math.atan2(Math.abs(shoulder.y - hip.y), Math.abs(shoulder.x - hip.x)) * 180) / Math.PI
  return {
    side: selected,
    pose: { torso, hip: hipAngle, knee: kneeAngle, elbow: elbowAngle, line: bodyAngle } satisfies Pose,
  }
}

export function torsoX(points: Landmark[]) {
  const selected = [11, 12, 23, 24].filter((i) => confidence(points[i]) >= 0.55)
  if (!selected.some((i) => i < 23) || !selected.some((i) => i >= 23)) return null
  return selected.reduce((sum, i) => sum + points[i].x, 0) / selected.length
}
