import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  ClipboardCheck,
  Gauge,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { assessmentById, battery, references } from './assessments.ts'
import { compare, formatValue, summarize } from './data.ts'
import type { Workspace } from './data.ts'
import { PageTitle, SourceLink } from './ui.tsx'

const percentage = (num: number, den: number) => (den ? Math.round((num * 100) / den) : 0)
const rate = (num: number, den: number) => (den ? `${percentage(num, den)}%` : '—')

export function Impact({ data }: { data: Workspace }) {
  const [params, setParams] = useSearchParams()
  const campaign = data.campaigns.find((c) => c.id === params.get('campaign')) ?? data.campaigns[0]
  if (!campaign)
    return (
      <PageTitle title="Programme impact" subtitle="Create a demo campaign to see coverage and completion." />
    )
  const stats = summarize(campaign, data.results)
  const paired = campaign.roster.flatMap((athleteId) =>
    compare(
      stats.recorded.filter((r) => r.athleteId === athleteId),
      campaign.id,
    ),
  )
  const counts = [
    {
      label: 'Baseline participation',
      value: rate(stats.participants, campaign.roster.length),
      detail: `${stats.participants} starting baseline / ${campaign.roster.length} rostered`,
      icon: Users,
    },
    {
      label: 'Baseline completion',
      value: rate(stats.complete, stats.participants),
      detail: `${stats.complete} completing 10 tests / ${stats.participants} started`,
      icon: CalendarCheck,
    },
    {
      label: 'Reassessment rate',
      value: rate(stats.returning, stats.participants),
      detail: `${stats.returning} returning / ${stats.participants} baseline participants`,
      icon: Gauge,
    },
    {
      label: 'Test-slot coverage',
      value: rate(stats.recorded.length, campaign.roster.length * battery.length * 2),
      detail: `${stats.recorded.length} recorded / ${campaign.roster.length * battery.length * 2} slots across both rounds`,
      icon: BarChart3,
    },
    {
      label: 'Coach-checked',
      value: rate(stats.reviewed, stats.recorded.length),
      detail: `${stats.reviewed} checked / ${stats.recorded.length} recorded slots`,
      icon: ClipboardCheck,
    },
  ]
  return (
    <>
      <PageTitle
        title="Programme impact"
        eyebrow="Synthetic data"
        subtitle="Inspect participation, follow-up and measurement quality for a fictional cohort."
        action={
          <label className="field">
            Campaign
            <select value={campaign.id} onChange={(event) => setParams({ campaign: event.target.value })}>
              {data.campaigns.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        }
      />
      <div className="impact-kpis">
        {counts.map(({ icon: Icon, ...item }) => (
          <article className="panel kpi" key={item.label}>
            <span className="icon-tile lilac">
              <Icon size={19} />
            </span>
            <p>{item.label}</p>
            <strong>{item.value}</strong>
            <small>{item.detail}</small>
          </article>
        ))}
      </div>
      <div className="impact-grid">
        <section className="panel impact-coverage">
          <div className="panel-head">
            <div>
              <h2>Assessment coverage</h2>
              <p>Unique athletes with a recorded result per round</p>
            </div>
          </div>
          <div className="chart-legend">
            <span>
              <i /> Baseline
            </span>
            <span>
              <i /> Follow-up
            </span>
          </div>
          {battery.map((test) => {
            const baseline = stats.baseline.filter((r) => r.testId === test.id).length
            const followup = stats.followup.filter((r) => r.testId === test.id).length
            return (
              <div className="coverage-row" key={test.id}>
                <span>{test.name}</span>
                <div>
                  <div className="mini-bar" aria-label={`${baseline} baseline`}>
                    <i style={{ width: `${percentage(baseline, campaign.roster.length)}%` }} />
                  </div>
                  <div className="mini-bar" aria-label={`${followup} follow-up`}>
                    <i style={{ width: `${percentage(followup, campaign.roster.length)}%` }} />
                  </div>
                </div>
                <strong>
                  {baseline} / {followup}
                </strong>
              </div>
            )
          })}
        </section>
        <div className="stack">
          <section className="panel impact-coverage">
            <div className="panel-head">
              <div>
                <h2>Measured change</h2>
                <p>Mean follow-up minus baseline for coach-checked, same-method pairs</p>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Physical metric</th>
                    <th>Mean Δ</th>
                    <th>Pairs</th>
                  </tr>
                </thead>
                <tbody>
                  {['situps', 'sprint', 'broad', 'reach', 'shuttle', 'endurance'].map((id) => {
                    const changes = paired
                      .filter((row) => row.test.id === id && row.delta !== null)
                      .map((row) => row.delta!)
                    const average = changes.reduce((sum, value) => sum + value, 0) / changes.length
                    return (
                      <tr key={id}>
                        <th scope="row">{assessmentById[id].name}</th>
                        <td>
                          {changes.length ? `${average > 0 ? '+' : ''}${formatValue(average, id)}` : '—'}
                        </td>
                        <td>{changes.length}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="small">
              Synthetic differences illustrate reporting. They cannot establish training effects or talent
              identification accuracy.
            </p>
          </section>
          <section className="panel impact-coverage">
            <div className="panel-head">
              <div>
                <h2>Measurement quality</h2>
                <p>Latest result per athlete, test and round</p>
              </div>
            </div>
            <div className="quality-list">
              {(['Coach checked', 'Tracked', 'Review needed'] as const).map((label) => {
                const num = stats.recorded.filter((result) => result.quality === label).length
                return (
                  <div key={label}>
                    <span>{label}</span>
                    <progress aria-label={label} value={num} max={Math.max(1, stats.recorded.length)} />
                    <strong>{num}</strong>
                  </div>
                )
              })}
            </div>
            <p className="small">
              Tracked means a pose result met the demo’s coverage threshold. Coach checked means a human
              recorded or reviewed the result. Practice clips are excluded.
            </p>
          </section>
        </div>
      </div>
    </>
  )
}

const programme = [
  {
    name: 'Project CHAK DE',
    label: 'Primary pilot setting',
    description:
      'Sportathon describes a school sports education programme with structured PE, youth educators and fitness tracking.',
    proposal:
      'A PE educator runs a rostered baseline, adds coach observations and repeats the agreed tests at a follow-up session.',
    url: '/campaigns/school-term',
    action: 'View school workflow',
  },
  {
    name: 'Super 30',
    label: 'Athlete development',
    description:
      'Sportathon describes coaching, support and competition pathways for talented children from marginalised backgrounds.',
    proposal:
      'Coaches review an individual passport over time and document a shortlist or referral for further observation.',
    url: '/athletes/KR-001',
    action: 'View an athlete passport',
  },
  {
    name: 'Super Slum',
    label: 'Affordable field setup',
    description: 'Sportathon describes structured sport and youth leadership in underserved communities.',
    proposal:
      'A shared phone and mat support the camera station. Bundle the app and model locally, use manual fallback and plan for device charging and intermittent connectivity.',
    url: '/assessments/situps',
    action: 'Open the smartphone assessment',
  },
  {
    name: 'Sports For Impact Fellowship',
    label: 'Educator-led delivery',
    description:
      'Sportathon describes a year-long youth leadership programme that prepares educators to use sport in schools and communities.',
    proposal:
      'Trained educators run stations, review quality flags, compare against field equipment and document exceptions.',
    url: '/athletes',
    action: 'Open coach dashboard',
  },
]

const validation = [
  [
    'Rep counting error',
    'Compare the 45-second count with two independent coach counts. Report signed and absolute rep error and missed or extra repetitions.',
  ],
  [
    'Timing error',
    'Compare matched start and finish definitions against timing gates where available. Report signed and absolute error and the fraction of usable clips.',
  ],
  [
    'Distance error',
    'Have a second assessor take an independent calibrated tape reading for jumps or throws. Record differences and setup. Any later camera estimate must be paired with the same reference.',
  ],
  [
    'Test–retest reliability',
    'Repeat on a short interval under the same conditions after familiarisation. Report paired readings, typical error and a confidence interval if the cohort supports it.',
  ],
  [
    'Completion time',
    'Measure registration-to-saved-result and station time, including retries and manual fallback.',
  ],
  [
    'Coach usability',
    'Observe independent station setup, test entry and quality review. Record task success, friction and a brief post-session survey.',
  ],
  [
    'Device compatibility',
    'Log phone model, OS, browser, frame coverage, lag, battery use, camera permission and offline availability per device.',
  ],
  [
    'Cost per assessment',
    'Divide educator time, amortised device and equipment cost, and hosting or data costs by the number of completed assessments.',
  ],
]

export function Pilot() {
  return (
    <>
      <PageTitle
        title="Proposed pilot"
        eyebrow="Institutional discussion"
        subtitle="A small, coach-supervised validation pilot for one school or community centre, subject to Sportathon’s interest and site approval."
        action={
          <Link className="button primary" to="/assessments/situps?athlete=KR-001">
            <ArrowRight size={17} /> Try the sit-up station
          </Link>
        }
      />
      <div className="pilot-banner panel">
        <div className="icon-tile peach">
          <MapPin size={23} />
        </div>
        <div>
          <h2>Start with one CHAK DE site</h2>
          <p>
            Discuss 12–20 consented participants, one lead coach and one reference assessor. Focus on the
            sit-up station and a small set of reference measurements before agreeing to any expansion.
          </p>
        </div>
        <span className="pill experimental">Proposal for discussion</span>
      </div>
      <section className="overview-section">
        <div className="section-head">
          <div>
            <h2>Where the workflow could fit</h2>
            <p>Programme descriptions are based on Sportathon Foundation’s public materials.</p>
          </div>
          <SourceLink href={references.sportathon}>Sportathon Foundation programmes</SourceLink>
        </div>
        <div className="pilot-grid">
          {programme.map((item) => (
            <article className="panel pilot-card" key={item.name}>
              <p className="eyebrow">{item.label}</p>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <p>{item.proposal}</p>
              <Link className="card-link" to={item.url}>
                {item.action} <ArrowRight size={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>
      <section className="panel impact-coverage pilot-flow">
        <div className="panel-head">
          <div>
            <h2>Pilot sequence</h2>
            <p>Site setup, paired measurement and a joint review</p>
          </div>
          <ShieldCheck size={23} />
        </div>
        <ol>
          <li>
            <strong>Agree a site and safeguards.</strong> Name a safeguarding lead and approve assent,
            guardian consent, supervised space, pseudonyms, access controls, retention and withdrawal. Provide
            a manual-only path.
          </li>
          <li>
            <strong>Train and measure.</strong> Rehearse with adult volunteers, standardise instructions and
            equipment, then capture coach reference observations alongside on-device predictions.
          </li>
          <li>
            <strong>Repeat and review.</strong> Use matched conditions at a short retest. Log dropouts,
            unavailable devices and invalid attempts. Agree thresholds before collection and review
            discrepancies before any scale-up.
          </li>
          <li>
            <strong>Plan follow-up.</strong> If the setup is acceptable, schedule periodic CHAK DE
            reassessments and assess whether a Super 30 coach-led referral workflow is useful.
          </li>
        </ol>
      </section>
      <section className="panel impact-coverage">
        <div className="panel-head">
          <div>
            <h2>Validation measurements</h2>
            <p>Collect paired evidence before assessing suitability for broader deployment.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Field method</th>
              </tr>
            </thead>
            <tbody>
              {validation.map(([label, method]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="notice reference-note">
        Krid.ai is an independent, unregistered initiative exploring a pilot. Sportathon’s public materials
        provide programme context. Professional measurement accuracy and talent identification outcomes remain
        unvalidated.
      </div>
    </>
  )
}
