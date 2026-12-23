import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Flag,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { assessments, assessmentById, battery } from './assessments.ts'
import { ageGroups, compare, dateLabel, displayRound, formatValue, summarize } from './data.ts'
import type { Athlete, Campaign, Review, Round } from './data.ts'
import type { WorkspaceProps } from './App.tsx'
import { PageTitle, TestIcon } from './ui.tsx'

const statuses: Review[] = ['Monitoring', 'Shortlisted', 'Referred']
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.slice(0, 1))
    .join('')
    .toUpperCase()
const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b))
const path = (actor: string, test: string, round: Round, campaign?: string) =>
  `/assessments/${test}?${new URLSearchParams({ athlete: actor, round, ...(campaign && { campaign }) })}`

function AthleteForm({ update, cancel }: { update: WorkspaceProps['update']; cancel: () => void }) {
  const navigate = useNavigate()
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const get = (key: string) => String(fields.get(key) ?? '').trim()
    const athlete: Athlete = {
      id: `KR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      name: get('name'),
      institution: get('institution'),
      age: get('age'),
      sports: get('sports'),
      gender: get('gender') || undefined,
      height: get('height') ? Number(get('height')) : undefined,
      weight: get('weight') ? Number(get('weight')) : undefined,
      review: 'Monitoring',
      observations: [],
    }
    if (!athlete.name || !athlete.institution) return
    update((previous) => ({ ...previous, athletes: [...previous.athletes, athlete] }))
    navigate(`/athletes/${athlete.id}`)
  }
  return (
    <form className="panel form-panel" onSubmit={save}>
      <h2>Register a demo athlete</h2>
      <p>Use a fictional alias and institution for this workspace.</p>
      <div className="form-grid">
        <label className="field">
          Athlete alias
          <input name="name" maxLength={40} required pattern=".*\S.*" placeholder="Demo athlete name" />
        </label>
        <label className="field">
          Age group
          <select name="age">
            {ageGroups.map((age) => (
              <option key={age}>{age}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Fictional school or community centre
          <input name="institution" maxLength={80} required pattern=".*\S.*" />
        </label>
        <label className="field">
          Preferred sports
          <input name="sports" maxLength={80} placeholder="Optional" />
        </label>
        <label className="field">
          Gender category
          <select name="gender">
            <option value="">Prefer to leave blank</option>
            <option>Girls / women</option>
            <option>Boys / men</option>
            <option>Self-described / other</option>
          </select>
        </label>
        <label className="field">
          Height (cm)
          <input name="height" type="number" min="50" max="250" step="0.1" placeholder="Optional" />
        </label>
        <label className="field">
          Weight (kg)
          <input name="weight" type="number" min="5" max="300" step="0.1" placeholder="Optional" />
        </label>
      </div>
      <div className="actions">
        <button className="button primary">Create athlete</button>
        <button className="button quiet" type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export function Athletes({ data, update }: WorkspaceProps) {
  const [filter, setFilter] = useState({ search: '', age: '', institution: '', test: '', status: '' })
  const [register, setRegister] = useState(false)
  const set = (name: keyof typeof filter, value: string) =>
    setFilter((previous) => ({ ...previous, [name]: value }))
  const roster = data.athletes.filter(
    (a) =>
      `${a.name} ${a.id}`.toLowerCase().includes(filter.search.trim().toLowerCase()) &&
      (!filter.age || a.age === filter.age) &&
      (!filter.institution || a.institution === filter.institution) &&
      (!filter.status || a.review === filter.status) &&
      (!filter.test ||
        data.results.some(
          (r) => r.athleteId === a.id && r.testId === filter.test && r.origin !== 'Practice clip',
        )),
  )
  return (
    <>
      <PageTitle
        title="Coach dashboard"
        eyebrow="Athlete development"
        subtitle="Review athlete passports, observations and coach-led referrals."
        action={
          <button className="button primary" onClick={() => setRegister((value) => !value)}>
            <Plus size={18} /> Register demo athlete
          </button>
        }
      />
      {register && <AthleteForm update={update} cancel={() => setRegister(false)} />}
      <section className="panel roster">
        <div className="panel-head">
          <div>
            <h2>Athlete roster</h2>
            <p>
              {roster.length} of {data.athletes.length} fictional athletes
            </p>
          </div>
          <span className="pill synthetic">
            <i /> Synthetic profiles
          </span>
        </div>
        <div className="filter-grid">
          <label className="field">
            Search{' '}
            <div className="search-box">
              <Search size={16} />
              <input
                placeholder="Alias or athlete ID"
                value={filter.search}
                onChange={(event) => set('search', event.target.value)}
              />
            </div>
          </label>
          <label className="field">
            Age group
            <select value={filter.age} onChange={(event) => set('age', event.target.value)}>
              <option value="">All ages</option>
              {ageGroups.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Institution
            <select value={filter.institution} onChange={(event) => set('institution', event.target.value)}>
              <option value="">All institutions</option>
              {unique(data.athletes.map((a) => a.institution)).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Assessment
            <select value={filter.test} onChange={(event) => set('test', event.target.value)}>
              <option value="">All assessments</option>
              {assessments.map((test) => (
                <option key={test.id} value={test.id}>
                  {test.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Coach status
            <select value={filter.status} onChange={(event) => set('status', event.target.value)}>
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
        {roster.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Athlete</th>
                  <th>Age group</th>
                  <th>Institution</th>
                  <th>Assessments</th>
                  <th>Coach status</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {roster.map((athlete) => {
                  const count = data.results.filter(
                    (r) =>
                      r.athleteId === athlete.id &&
                      r.origin !== 'Practice clip' &&
                      (!filter.test || r.testId === filter.test),
                  ).length
                  return (
                    <tr key={athlete.id}>
                      <th scope="row">
                        <Link className="athlete-cell" to={`/athletes/${athlete.id}`}>
                          <span className="avatar">{initials(athlete.name)}</span>
                          <span>
                            {athlete.name}
                            <small>{athlete.id}</small>
                          </span>
                        </Link>
                      </th>
                      <td>{athlete.age}</td>
                      <td>{athlete.institution}</td>
                      <td>{count}</td>
                      <td>
                        <span className={`pill ${athlete.review === 'Monitoring' ? '' : 'good'}`}>
                          {athlete.review}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="icon-link"
                          aria-label={`Open ${athlete.name} passport`}
                          to={`/athletes/${athlete.id}`}
                        >
                          <ChevronRight size={18} />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            No athletes match these filters.{' '}
            <button
              className="text-link"
              onClick={() => setFilter({ search: '', age: '', institution: '', test: '', status: '' })}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </>
  )
}

export function Campaigns({ data, update }: WorkspaceProps) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [institution, setInstitution] = useState(data.athletes[0]?.institution ?? '')
  const navigate = useNavigate()
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name')).trim()
    const baseline = String(fields.get('baseline'))
    const followup = String(fields.get('followup'))
    if (!name || !baseline || !followup || followup <= baseline) {
      setError('Choose a name and a follow-up date after the baseline.')
      return
    }
    const roster = fields.getAll('roster').map(String)
    if (!roster.length) {
      setError('Select at least one fictional athlete for the campaign.')
      return
    }
    const campaign: Campaign = { id: crypto.randomUUID(), name, institution, baseline, followup, roster }
    update((previous) => ({ ...previous, campaigns: [...previous.campaigns, campaign] }))
    navigate(`/campaigns/${campaign.id}`)
  }
  return (
    <>
      <PageTitle
        title="Assessment campaigns"
        eyebrow="School & community"
        subtitle="Build a roster, run the test battery and schedule reassessments."
        action={
          <button className="button primary" onClick={() => setOpen((value) => !value)}>
            <Plus size={18} /> New campaign
          </button>
        }
      />
      {open && (
        <form className="panel form-panel" onSubmit={create}>
          <h2>Set up a demonstration campaign</h2>
          <div className="form-grid">
            <label className="field">
              Campaign name
              <input name="name" required maxLength={80} />
            </label>
            <label className="field">
              Institution
              <select value={institution} onChange={(event) => setInstitution(event.target.value)}>
                {unique(data.athletes.map((a) => a.institution)).map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Baseline date
              <input type="date" name="baseline" required />
            </label>
            <label className="field">
              Follow-up date
              <input type="date" name="followup" required />
            </label>
          </div>
          <fieldset className="roster-checks">
            <legend>Roster</legend>
            {data.athletes
              .filter((a) => a.institution === institution)
              .map((a) => (
                <label className="check" key={a.id}>
                  <input type="checkbox" name="roster" value={a.id} defaultChecked />
                  {a.name} · {a.id}
                </label>
              ))}
          </fieldset>
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button className="button primary">Create campaign</button>
            <button className="button quiet" type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <div className="campaign-grid">
        {data.campaigns.map((campaign) => {
          const stats = summarize(campaign, data.results)
          return (
            <Link className="panel campaign-card" key={campaign.id} to={`/campaigns/${campaign.id}`}>
              <div className="test-top">
                <span className="icon-tile lilac">
                  <CalendarDays size={23} />
                </span>
                <span className="pill synthetic">Demo campaign</span>
              </div>
              <h2>{campaign.name}</h2>
              <p>{campaign.institution}</p>
              <dl>
                <div>
                  <dt>Roster</dt>
                  <dd>{campaign.roster.length} athletes</dd>
                </div>
                <div>
                  <dt>Baseline started</dt>
                  <dd>{stats.participants} athletes</dd>
                </div>
                <div>
                  <dt>Follow-up planned</dt>
                  <dd>{dateLabel(campaign.followup)}</dd>
                </div>
              </dl>
              <span className="card-link">
                Open campaign <ArrowRight size={17} />
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}

export function CampaignDetail({ data, update }: WorkspaceProps) {
  const { id } = useParams()
  const [round, setRound] = useState<Round>('baseline')
  const [athlete, setAthlete] = useState('')
  const [station, setStation] = useState('situps')
  const [addId, setAddId] = useState('')
  const campaign = data.campaigns.find((c) => c.id === id)
  if (!campaign)
    return (
      <div className="panel fallback">
        <h1>Campaign unavailable</h1>
        <Link to="/campaigns">Open campaigns</Link>
      </div>
    )
  const roster = data.athletes.filter((a) => campaign.roster.includes(a.id))
  const available = data.athletes.filter(
    (a) => a.institution === campaign.institution && !campaign.roster.includes(a.id),
  )
  const selected = roster.some((a) => a.id === athlete) ? athlete : roster[0]?.id
  const stats = summarize(campaign, data.results)
  const results = stats[round]
  return (
    <>
      <Link className="back-link" to="/campaigns">
        <ArrowLeft size={16} /> Campaigns
      </Link>
      <PageTitle
        eyebrow="Synthetic campaign"
        title={campaign.name}
        subtitle={`${campaign.institution} · ${roster.length} athletes`}
        action={
          <Link className="button secondary" to={`/impact?campaign=${campaign.id}`}>
            Programme metrics <ArrowRight size={17} />
          </Link>
        }
      />
      <div className="tabs" aria-label="Campaign round">
        <button aria-pressed={round === 'baseline'} onClick={() => setRound('baseline')}>
          Baseline · {dateLabel(campaign.baseline)}
        </button>
        <button aria-pressed={round === 'followup'} onClick={() => setRound('followup')}>
          Follow-up · {dateLabel(campaign.followup)}
        </button>
      </div>
      <section className="panel form-panel">
        <div className="panel-head">
          <div>
            <h2>Run a testing station</h2>
            <p>
              {displayRound(round)} · {results.length} of {roster.length * battery.length} test slots recorded
            </p>
          </div>
          <ClipboardList size={22} />
        </div>
        <div className="form-grid">
          <label className="field">
            Athlete
            <select value={selected} onChange={(event) => setAthlete(event.target.value)}>
              {roster.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.id}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Assessment
            <select value={station} onChange={(event) => setStation(event.target.value)}>
              {battery.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {selected && (
          <Link className="button primary" to={path(selected, station, round, campaign.id)}>
            Open assessment <ArrowRight size={17} />
          </Link>
        )}
      </section>
      <section className="panel roster">
        <div className="panel-head">
          <div>
            <h2>Campaign roster</h2>
            <p>Completion across the ten-test battery</p>
          </div>
          <Users size={21} />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Athlete</th>
                <th>Baseline</th>
                <th>Follow-up</th>
                <th>Review</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    <Link className="athlete-cell" to={`/athletes/${a.id}`}>
                      <span className="avatar">{initials(a.name)}</span>
                      <span>
                        {a.name}
                        <small>{a.id}</small>
                      </span>
                    </Link>
                  </th>
                  <td>{stats.baseline.filter((r) => r.athleteId === a.id).length} / 10</td>
                  <td>{stats.followup.filter((r) => r.athleteId === a.id).length} / 10</td>
                  <td>
                    <Link className="text-link" to={`/athletes/${a.id}`}>
                      Passport <ChevronRight size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {available.length > 0 && (
          <form
            className="add-roster"
            onSubmit={(event) => {
              event.preventDefault()
              if (!available.some((a) => a.id === addId)) return
              update((previous) => ({
                ...previous,
                campaigns: previous.campaigns.map((c) =>
                  c.id === id && !c.roster.includes(addId) ? { ...c, roster: [...c.roster, addId] } : c,
                ),
              }))
              setAddId('')
            }}
          >
            <label className="field">
              Add athlete
              <select required value={addId} onChange={(event) => setAddId(event.target.value)}>
                <option value="">Choose an athlete</option>
                {available.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="button secondary" disabled={!addId}>
              <Plus size={16} /> Add to roster
            </button>
          </form>
        )}
      </section>
    </>
  )
}

export function Passport({ data, update }: WorkspaceProps) {
  const { id } = useParams()
  const athlete = data.athletes.find((a) => a.id === id)
  const campaigns = data.campaigns.filter((c) => c.roster.includes(id ?? ''))
  const [campaignId, setCampaign] = useState(campaigns[0]?.id ?? '')
  const [metric, setMetric] = useState('situps')
  const [review, setReview] = useState<Review>(athlete?.review ?? 'Monitoring')
  const [note, setNote] = useState('')
  const [destination, setDestination] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)
  if (!athlete)
    return (
      <div className="panel fallback">
        <h1>Athlete unavailable</h1>
        <Link to="/athletes">Open coach dashboard</Link>
      </div>
    )
  const all = data.results
    .filter((r) => r.athleteId === id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const comparisons = compare(all, campaignId || undefined)
  const plot = comparisons.find((row) => row.test.id === metric)!
  const values = [plot.baseline?.value ?? 0, plot.followup?.value ?? 0]
  const floor = Math.min(...values, 0)
  const span = Math.max(...values, 0) - floor || 1
  const plotRows = [
    { label: 'Baseline', data: plot.baseline },
    { label: 'Follow-up', data: plot.followup },
  ]

  return (
    <>
      <Link className="back-link" to="/athletes">
        <ArrowLeft size={16} /> Coach dashboard
      </Link>
      <PageTitle
        eyebrow="Athlete performance passport"
        title={athlete.name}
        subtitle={`${athlete.id} · ${athlete.age} · ${athlete.institution}`}
        action={
          <Link className="button primary" to={path(athlete.id, 'situps', 'followup', campaignId)}>
            <Plus size={18} /> New assessment
          </Link>
        }
      />
      <div className="panel athlete-banner">
        <span className="avatar large">{initials(athlete.name)}</span>
        <div>
          <strong>{athlete.sports || 'Sports preference open'}</strong>
          <p>
            Fictional profile{athlete.gender ? ` · ${athlete.gender}` : ''}
            {athlete.height ? ` · ${athlete.height} cm` : ''}
            {athlete.weight ? ` · ${athlete.weight} kg` : ''}
          </p>
        </div>
        <span className={`pill ${athlete.review === 'Monitoring' ? '' : 'good'}`}>
          <Flag size={14} /> {athlete.review}
        </span>
      </div>
      <div className="detail-grid passport-grid">
        <div className="stack">
          <section className="panel comparison">
            <div className="panel-head">
              <div>
                <h2>Baseline vs follow-up</h2>
                <p>Latest saved results per round and test</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field">
                Compare within
                <select value={campaignId} onChange={(event) => setCampaign(event.target.value)}>
                  <option value="">Individual assessments</option>
                  {campaigns.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Chart metric
                <select value={metric} onChange={(event) => setMetric(event.target.value)}>
                  {battery.map((t) => (
                    <option value={t.id} key={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="compare-chart" aria-label={`${plot.test.name} baseline and follow-up chart`}>
              {plotRows.map(({ label, data: entry }, index) => (
                <div className="chart-row" key={label}>
                  <span>{label}</span>
                  <div className="chart-track">
                    <div className="chart-zero" style={{ left: `${(-floor / span) * 100}%` }} />
                    {entry && (
                      <i
                        className={index ? 'following' : ''}
                        style={{
                          left: `${((Math.min(0, entry.value) - floor) / span) * 100}%`,
                          width: `${(Math.abs(entry.value) / span) * 100}%`,
                        }}
                      />
                    )}
                  </div>
                  <strong>{entry ? formatValue(entry.value, metric) : '—'}</strong>
                </div>
              ))}
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Baseline</th>
                    <th>Follow-up</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisons.map(({ test, baseline, followup, delta }) => (
                    <tr key={test.id}>
                      <th scope="row">
                        <span className="test-cell">
                          <TestIcon id={test.id} size={16} />
                          {test.name}
                        </span>
                      </th>
                      <td>
                        {baseline ? (
                          <Link to={`/reports/${baseline.id}`}>{formatValue(baseline.value, test.id)}</Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {followup ? (
                          <Link to={`/reports/${followup.id}`}>{formatValue(followup.value, test.id)}</Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {delta === null ? '—' : `${delta > 0 ? '+' : ''}${formatValue(delta, test.id)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small">
              Changes use coach-checked, same-method pairs. Check equipment, conditions and repeatability
              before interpreting a difference.
            </p>
          </section>
          <section className="panel history">
            <div className="panel-head">
              <div>
                <h2>Assessment history</h2>
                <p>{all.length} entries including practice</p>
              </div>
            </div>
            {all.length ? (
              <div className="table-scroll history-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Date</th>
                      <th>Result</th>
                      <th>Origin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {all.map((r) => (
                      <tr key={r.id}>
                        <th scope="row">
                          <Link to={`/reports/${r.id}`}>{assessmentById[r.testId]?.name}</Link>
                        </th>
                        <td>{dateLabel(r.date)}</td>
                        <td>{formatValue(r.value, r.testId)}</td>
                        <td>{r.origin}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-state">No assessments have been saved for this athlete.</p>
            )}
          </section>
        </div>
        <section className="panel form-panel coach-review">
          <h2>Coach observations</h2>
          <p>Record a follow-up action or referral for review.</p>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              if (!note.trim() || (review === 'Referred' && !destination.trim())) return
              const entry = {
                at: new Date().toISOString(),
                note:
                  review === 'Referred'
                    ? `${note.trim()} · Referral destination: ${destination.trim()}`
                    : note.trim(),
                status: review,
              }
              update((previous) => ({
                ...previous,
                athletes: previous.athletes.map((a) =>
                  a.id === id ? { ...a, review, observations: [entry, ...a.observations] } : a,
                ),
              }))
              setNote('')
              setDestination('')
              setNoteSaved(true)
            }}
          >
            <label className="field">
              Coach decision
              <select
                value={review}
                onChange={(event) => {
                  setReview(event.target.value as Review)
                  setNoteSaved(false)
                }}
              >
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {review === 'Referred' && (
              <label className="field">
                Referral destination
                <input
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                  required
                  maxLength={120}
                  placeholder="E.g. coach-led athletics trial"
                />
              </label>
            )}
            <label className="field">
              Observation or rationale
              <textarea
                required
                value={note}
                onChange={(event) => {
                  setNote(event.target.value)
                  setNoteSaved(false)
                }}
                maxLength={400}
                placeholder="What did you observe and what should happen next?"
              />
            </label>
            <button
              className="button secondary"
              disabled={!note.trim() || (review === 'Referred' && !destination.trim())}
            >
              Save coach decision
            </button>
            {noteSaved && (
              <p className="small" role="status">
                Coach decision saved to this passport.
              </p>
            )}
          </form>
          {athlete.observations.map((entry) => (
            <div className="observation" key={entry.at}>
              <small>
                {dateLabel(entry.at)} · {entry.status}
              </small>
              <p>{entry.note}</p>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}
