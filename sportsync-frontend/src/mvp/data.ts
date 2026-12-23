import { assessmentById, battery } from './assessments.ts'

export type Round = 'baseline' | 'followup'
export type Review = 'Monitoring' | 'Shortlisted' | 'Referred'
export type Athlete = {
  id: string
  name: string
  age: string
  institution: string
  sports: string
  gender?: string
  height?: number
  weight?: number
  review: Review
  observations: { at: string; note: string; status: Review }[]
}
export type Campaign = {
  id: string
  name: string
  institution: string
  baseline: string
  followup: string
  roster: string[]
}
export type Quality = 'Coach checked' | 'Review needed' | 'Tracked'
export type Result = {
  id: string
  athleteId: string
  testId: string
  campaignId?: string
  round: Round
  date: string
  value: number
  method: string
  quality: Quality
  notes: string
  origin: 'Synthetic history' | 'Local demo' | 'Practice clip'
  duration?: number
  angles?: string
  tracked?: number
  sampled?: number
  inferenceMs?: number
  observations?: string
}
export type Workspace = { athletes: Athlete[]; campaigns: Campaign[]; results: Result[] }

export const school = 'Riverbend Public School'
export const community = 'Udaan Community Centre'
export const ageGroups = ['12–14', '15–16', '17–18', 'Adult / demo']
export const demoAthleteId = 'KR-001'
export const manualMethods = (id: string) => {
  if (['sprint', 'shuttle', 'endurance'].includes(id)) return ['Stopwatch', 'Timing gates', 'Transponder']
  if (id === 'reach') return ['Floor tape (heel zero)', 'Reach box (footplate zero)']
  return [
    {
      height: 'Stadiometer',
      weight: 'Digital scale',
      vertical: 'Wall reach scale',
      broad: 'Tape measure',
      throw: 'Tape measure',
      balance: 'Coach stopwatch',
    }[id] ?? 'Coach count',
  ]
}

const seedAthletes: Athlete[] = [
  {
    id: 'KR-001',
    name: 'Asha R.',
    age: '12–14',
    institution: school,
    sports: 'Athletics, Kho-kho',
    review: 'Monitoring',
    observations: [
      {
        at: '2026-11-25T09:30:00+05:30',
        note: 'Consistent effort across both sessions. Repeat broad jump after the next practice block.',
        status: 'Monitoring',
      },
    ],
  },
  {
    id: 'KR-002',
    name: 'Dev M.',
    age: '15–16',
    institution: school,
    sports: 'Football',
    review: 'Shortlisted',
    observations: [
      {
        at: '2026-11-25T10:30:00+05:30',
        note: 'Invite to a coach-observed speed and agility session.',
        status: 'Shortlisted',
      },
    ],
  },
  {
    id: 'KR-003',
    name: 'Meera K.',
    age: '12–14',
    institution: school,
    sports: 'Badminton',
    review: 'Monitoring',
    observations: [],
  },
  {
    id: 'KR-004',
    name: 'Ishaan S.',
    age: '15–16',
    institution: school,
    sports: 'Basketball',
    review: 'Monitoring',
    observations: [],
  },
  {
    id: 'KR-005',
    name: 'Tara N.',
    age: '17–18',
    institution: school,
    sports: 'Volleyball',
    review: 'Monitoring',
    observations: [],
  },
  {
    id: 'KR-006',
    name: 'Kabir P.',
    age: '12–14',
    institution: community,
    sports: 'Kabaddi',
    review: 'Monitoring',
    observations: [],
  },
  {
    id: 'KR-007',
    name: 'Zoya A.',
    age: '15–16',
    institution: community,
    sports: 'Athletics',
    review: 'Monitoring',
    observations: [],
  },
  {
    id: 'KR-008',
    name: 'Rohan V.',
    age: '17–18',
    institution: community,
    sports: 'Football',
    review: 'Monitoring',
    observations: [],
  },
]
const seedCampaigns: Campaign[] = [
  {
    id: 'school-term',
    name: 'School fitness cycle',
    institution: school,
    baseline: '2026-10-14',
    followup: '2026-11-25',
    roster: seedAthletes.slice(0, 5).map((a) => a.id),
  },
  {
    id: 'community-day',
    name: 'Community assessment day',
    institution: community,
    baseline: '2026-10-30',
    followup: '2026-12-11',
    roster: seedAthletes.slice(5).map((a) => a.id),
  },
]
const base = [151.4, 42.1, 6.2, 24, 148, 4.12, 5.48, 12.84, 18, 247]
const change = [0.4, 0.2, 1.8, 3, 9, 0.31, -0.21, -0.35, 4, -12]
const variation = [2.5, 2.5, 0.7, 1, 4, 0.12, 0.11, 0.25, 1, 6]
const waves = [
  [10, 10],
  [10, 8],
  [10, 0],
  [7, 0],
  [0, 0],
  [10, 9],
  [6, 0],
  [0, 0],
]
const rounds: Round[] = ['baseline', 'followup']
const seedResults = seedAthletes.flatMap((athlete, index) => {
  const campaign = seedCampaigns[index < 5 ? 0 : 1]
  return rounds.flatMap((round, wave) =>
    battery.slice(0, waves[index][wave]).map(
      (test, i): Result => ({
        id: `${athlete.id}-${test.id}-${round}`,
        athleteId: athlete.id,
        campaignId: campaign.id,
        round,
        testId: test.id,
        date: `${campaign[round]}T09:00:00+05:30`,
        value: Number((base[i] + index * variation[i] + wave * change[i]).toFixed(2)),
        method: manualMethods(test.id)[0],
        origin: 'Synthetic history',
        quality: (index + i + wave) % 11 === 10 ? 'Review needed' : 'Coach checked',
        notes:
          test.id === 'situps' && index === 0
            ? 'Synthetic coach observation. Counted using a 45-second stopwatch window.'
            : '',
      }),
    ),
  )
})

export const storageKey = 'krid-field-workspace-v1'
export const seed: Workspace = { athletes: seedAthletes, campaigns: seedCampaigns, results: seedResults }
export function readWorkspace(): Workspace {
  try {
    const saved = localStorage.getItem(storageKey)
    if (!saved) return seed
    const parsed = JSON.parse(saved)
    if (Array.isArray(parsed.athletes) && Array.isArray(parsed.campaigns) && Array.isArray(parsed.results))
      return parsed
  } catch {
    /* Private storage may be disabled. Start with demonstration records. */
  }
  return seed
}

export function latestResults(results: Result[]) {
  const latest = new Map<string, Result>()
  for (const result of results) {
    if (result.origin === 'Practice clip') continue
    const key = `${result.campaignId ?? 'individual'}/${result.athleteId}/${result.testId}/${result.round}`
    const previous = latest.get(key)
    if (!previous || new Date(result.date) >= new Date(previous.date)) latest.set(key, result)
  }
  return [...latest.values()]
}

export function compare(results: Result[], campaignId: string | undefined) {
  const compared = latestResults(results.filter((result) => result.campaignId === campaignId))
  return battery.map((test) => {
    const baseline = compared.find((r) => r.testId === test.id && r.round === 'baseline')
    const followup = compared.find((r) => r.testId === test.id && r.round === 'followup')
    const comparable =
      baseline &&
      followup &&
      baseline.method === followup.method &&
      baseline.quality === 'Coach checked' &&
      followup.quality === 'Coach checked' &&
      !baseline.method.includes('Experimental')
    const delta = comparable ? Number((followup.value - baseline.value).toFixed(2)) : null
    return { test, baseline, followup, delta }
  })
}

export function summarize(campaign: Campaign, results: Result[]) {
  const eligible = results.filter(
    (r) =>
      r.campaignId === campaign.id &&
      campaign.roster.includes(r.athleteId) &&
      battery.some((test) => test.id === r.testId),
  )
  const recorded = latestResults(eligible)
  const baseline = recorded.filter((r) => r.round === 'baseline')
  const followup = recorded.filter((r) => r.round === 'followup')
  const participants = new Set(baseline.map((r) => r.athleteId))
  const returning = new Set(followup.filter((r) => participants.has(r.athleteId)).map((r) => r.athleteId))
  const complete = [...participants].filter(
    (id) => baseline.filter((r) => r.athleteId === id).length === battery.length,
  ).length
  const reviewed = recorded.filter((r) => r.quality === 'Coach checked').length
  return {
    recorded,
    baseline,
    followup,
    participants: participants.size,
    returning: returning.size,
    complete,
    reviewed,
  }
}

export const formatValue = (value: number, testId: string) =>
  `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)} ${assessmentById[testId]?.unit ?? ''}`.trim()
export const displayRound = (round: Round) => (round === 'baseline' ? 'Baseline' : 'Follow-up')
export const dateLabel = (value: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(value),
  )
