import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronDown,
  ClipboardCheck,
  Download,
  FileText,
  FlaskConical,
  ListChecks,
  Printer,
  Timer,
} from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { assessments, assessmentById, battery, references, supplemental } from './assessments.ts'
import type { Assessment } from './assessments.ts'
import { dateLabel, displayRound, formatValue, manualMethods } from './data.ts'
import type { Quality, Result, Round } from './data.ts'
import type { WorkspaceProps } from './App.tsx'
import PoseStudio from './PoseStudio.tsx'
import type { PoseReport } from './PoseStudio.tsx'
import { PageTitle, SourceLink, TestIcon } from './ui.tsx'

export function Centre() {
  const [tab, setTab] = useState<'battery' | 'extra' | 'matrix'>('battery')
  return (
    <>
      <PageTitle
        eyebrow="Field testing"
        title="Assessment centre"
        subtitle="Choose a test, review the protocol and capture a result for an athlete passport."
        action={
          <Link to="/assessments/sprint-lab" className="button secondary">
            <FlaskConical size={18} /> Sprint timing lab
          </Link>
        }
      />
      <div className="tabs" aria-label="Assessment categories">
        <button aria-pressed={tab === 'battery'} onClick={() => setTab('battery')}>
          KHOJ-inspired battery <span>10</span>
        </button>
        <button aria-pressed={tab === 'extra'} onClick={() => setTab('extra')}>
          Supplemental tests <span>4</span>
        </button>
        <button aria-pressed={tab === 'matrix'} onClick={() => setTab('matrix')}>
          Feasibility matrix
        </button>
      </div>
      {tab === 'matrix' ? (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Assessment</th>
                <th>Method in this demo</th>
                <th>Validation required</th>
                <th>Known limitation</th>
              </tr>
            </thead>
            <tbody>
              {assessments.map((test) => (
                <tr key={test.id}>
                  <th scope="row">
                    <Link to={`/assessments/${test.id}`}>{test.name}</Link>
                  </th>
                  <td>{test.mode}</td>
                  <td>{test.validation}</td>
                  <td>{test.limits}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">
                  <Link to="/assessments/sprint-lab">Video line crossing</Link>
                </th>
                <td>Experimental clip analysis</td>
                <td>Compare matched events against reference timing gates.</td>
                <td>Needs visible lines, a fixed view and an unoccluded single runner.</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="test-grid">
          {(tab === 'battery' ? battery : supplemental).map((test) => (
            <Link to={`/assessments/${test.id}`} className="panel test-card" key={test.id}>
              <div className="test-top">
                <span className={`icon-tile ${test.exercise ? 'peach' : 'lilac'}`}>
                  <TestIcon id={test.id} />
                </span>
                <span className={`pill ${test.exercise ? 'experimental' : ''}`}>{test.mode}</span>
              </div>
              <p className="eyebrow">{test.group}</p>
              <h2>{test.name}</h2>
              <p>
                {test.measure} · {test.unit}
              </p>
              <span className="card-link">
                Open assessment <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      )}
      <div className="notice reference-note">
        <p>
          Independent KHOJ-inspired battery. The portal preview describes the ten tests and defers final
          protocols and norms to SAI. The SAI Centre and school manuals provide related protocols with
          differences in some events.
        </p>
        <div className="actions">
          <SourceLink href={references.khoj}>KHOJ test preview</SourceLink>
          <SourceLink href={references.sai}>SAI Centre guidance</SourceLink>
          <SourceLink href={references.school}>SAI school manual</SourceLink>
          <SourceLink href={references.fit}>Fit India age protocols</SourceLink>
        </div>
      </div>
    </>
  )
}

function Protocol({ test }: { test: Assessment }) {
  return (
    <aside className="panel protocol">
      <div className="panel-head">
        <div>
          <h2>Test reference</h2>
          <p>
            {test.group} · {test.measure}
          </p>
        </div>
        <TestIcon id={test.id} />
      </div>
      <dl>
        <dt>{battery.includes(test) ? 'Official reference protocol' : 'Reference variant'}</dt>
        <dd>{test.protocol}</dd>
        <dt>Krid.ai measurement</dt>
        <dd>{test.method}</dd>
        <dt>Required equipment</dt>
        <dd>{test.equipment}</dd>
        <dt>Validation required</dt>
        <dd>{test.validation}</dd>
        <dt>Known limitations</dt>
        <dd>{test.limits}</dd>
      </dl>
      <div className="protocol-links">
        <SourceLink href={battery.includes(test) ? references.khoj : references.school}>
          {battery.includes(test) ? 'KHOJ test preview' : 'SAI school manual'}
        </SourceLink>
        {battery.includes(test) && <SourceLink href={references.sai}>SAI Centre guidance</SourceLink>}
      </div>
    </aside>
  )
}

export function AssessmentPage({ data, update }: WorkspaceProps) {
  const { testId } = useParams()
  const test = testId ? assessmentById[testId] : undefined
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryAthlete = data.athletes.find((a) => a.id === params.get('athlete'))
  const queryCampaign = data.campaigns.find(
    (c) => c.id === params.get('campaign') && queryAthlete && c.roster.includes(queryAthlete.id),
  )
  const [athleteId, setAthlete] = useState(queryAthlete?.id ?? data.athletes[0]?.id ?? '')
  const [campaignId, setCampaign] = useState(queryCampaign?.id ?? '')
  const [round, setRound] = useState<Round>(params.get('round') === 'followup' ? 'followup' : 'baseline')
  const [mode, setMode] = useState<'pose' | 'manual'>(
    test?.exercise && params.get('mode') !== 'manual' ? 'pose' : 'manual',
  )
  const [measurement, setMeasurement] = useState('')
  const [notes, setNotes] = useState('')
  const [manualQuality, setManualQuality] = useState<Quality>('Coach checked')
  const [method, setMethod] = useState(manualMethods(test?.id ?? '')[0])
  const [poseReport, setPoseReport] = useState<PoseReport | null>(null)
  const [error, setError] = useState('')
  const campaigns = data.campaigns.filter((c) => c.roster.includes(athleteId))

  if (!test)
    return (
      <div className="panel fallback">
        <h1>Assessment unavailable</h1>
        <Link to="/assessments">Return to assessment centre</Link>
      </div>
    )

  function submit(event: FormEvent, selected: Assessment, pose?: PoseReport) {
    event.preventDefault()
    if (!data.athletes.some((a) => a.id === athleteId)) {
      setError('Select a fictional athlete before saving.')
      return
    }
    const numeric = pose
      ? selected.exercise === 'plank'
        ? pose.snapshot.hold
        : pose.snapshot.reps
      : Number(measurement)
    if (
      !Number.isFinite(numeric) ||
      (!pose && (!measurement.trim() || numeric < selected.min || numeric > selected.max))
    ) {
      setError(`Enter a value between ${selected.min} and ${selected.max} ${selected.unit}.`)
      return
    }
    const id = crypto.randomUUID()
    const share = pose ? pose.snapshot.tracked / Math.max(1, pose.snapshot.sampled) : 0
    const practice = pose?.practice === true
    const result: Result = {
      id,
      athleteId,
      testId: selected.id,
      campaignId: !practice && campaignId ? campaignId : undefined,
      round,
      date: new Date().toISOString(),
      value: numeric,
      method: pose ? `Experimental MediaPipe (${pose.source === 'camera' ? 'camera' : 'video'})` : method,
      origin: practice ? 'Practice clip' : 'Local demo',
      quality: pose ? (share >= 0.75 ? 'Tracked' : 'Review needed') : manualQuality,
      notes: notes.trim(),
      duration: pose?.seconds,
      sampled: pose?.snapshot.sampled,
      tracked: pose?.snapshot.tracked,
      inferenceMs: pose?.inferenceMs,
      observations: pose?.observations,
      angles:
        pose && pose.snapshot.minAngle !== null
          ? `${pose.snapshot.angleLabel} ${pose.snapshot.minAngle}°–${pose.snapshot.maxAngle}°`
          : undefined,
    }
    update((previous) => ({ ...previous, results: [...previous.results, result] }))
    navigate(`/reports/${id}`)
  }

  return (
    <>
      <Link className="back-link" to={queryCampaign ? `/campaigns/${queryCampaign.id}` : '/assessments'}>
        <ArrowLeft size={16} /> {queryCampaign ? 'Back to campaign' : 'Assessment centre'}
      </Link>
      <PageTitle
        eyebrow={battery.includes(test) ? 'KHOJ-inspired assessment' : 'Supplemental assessment'}
        title={test.name}
        subtitle={test.measure}
        action={
          test.id === 'sprint' ? (
            <Link className="button secondary" to="/assessments/sprint-lab">
              <FlaskConical size={18} /> Open sprint lab
            </Link>
          ) : undefined
        }
      />
      <div className="panel assignment">
        <label className="field">
          Demo athlete
          <select
            value={athleteId}
            onChange={(event) => {
              setAthlete(event.target.value)
              if (!data.campaigns.some((c) => c.id === campaignId && c.roster.includes(event.target.value)))
                setCampaign('')
            }}
          >
            {data.athletes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.id}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Campaign
          <select value={campaignId} onChange={(event) => setCampaign(event.target.value)}>
            <option value="">Individual assessment</option>
            {campaigns.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Assessment round
          <select value={round} onChange={(event) => setRound(event.target.value as Round)}>
            <option value="baseline">Baseline</option>
            <option value="followup">Follow-up</option>
          </select>
        </label>
      </div>
      {test.exercise && (
        <div className="tabs mode-tabs" aria-label="Measurement method">
          <button
            aria-pressed={mode === 'pose'}
            onClick={() => {
              setMode('pose')
              setError('')
            }}
          >
            <Camera size={17} /> Camera & video
          </button>
          <button
            aria-pressed={mode === 'manual'}
            onClick={() => {
              setMode('manual')
              setPoseReport(null)
              setError('')
            }}
          >
            <ListChecks size={17} /> Manual reference
          </button>
        </div>
      )}
      <div className="detail-grid">
        <div className="stack">
          {mode === 'pose' ? (
            <>
              <details className="panel setup" open>
                <summary>
                  Setup & instructions <ChevronDown size={17} />
                </summary>
                <p>{test.camera}</p>
                <p>{test.instructions}</p>
              </details>
              <PoseStudio test={test} onResult={setPoseReport} onClear={() => setPoseReport(null)} />
              {poseReport && (
                <form className="panel form-panel" onSubmit={(event) => submit(event, test, poseReport)}>
                  <h2>{poseReport.practice ? 'Practice measurement ready' : 'Review this measurement'}</h2>
                  <p>
                    {poseReport.seconds.toFixed(1)} seconds analysed · {poseReport.snapshot.tracked} of{' '}
                    {poseReport.snapshot.sampled} sampled frames tracked.{' '}
                    {poseReport.practice
                      ? 'Practice attempts appear separately in the passport and are excluded from campaign metrics.'
                      : 'Review phase and coverage before use.'}
                  </p>
                  <div className="big-measure">
                    {formatValue(
                      test.exercise === 'plank' ? poseReport.snapshot.hold : poseReport.snapshot.reps,
                      test.id,
                    )}
                  </div>
                  <label className="field">
                    Coach notes
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      maxLength={400}
                      placeholder="Framing, range or observations"
                    />
                  </label>
                  {error && (
                    <p className="notice error" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="button primary">
                    <FileText size={17} /> Save and open report
                  </button>
                </form>
              )}
            </>
          ) : (
            <form className="panel form-panel" onSubmit={(event) => submit(event, test)}>
              <div className="panel-head">
                <div>
                  <h2>Record a reference measurement</h2>
                  <p>Use the field equipment and enter the observed result.</p>
                </div>
                <span className="pill">Manual</span>
              </div>
              <div className="form-grid">
                <label className="field">
                  Result ({test.unit})
                  <input
                    required
                    type="number"
                    value={measurement}
                    onChange={(event) => setMeasurement(event.target.value)}
                    step={test.step}
                    min={test.min}
                    max={test.max}
                    placeholder={`Enter ${test.unit}`}
                  />
                </label>
                <label className="field">
                  Reference method
                  <select value={method} onChange={(event) => setMethod(event.target.value)}>
                    {manualMethods(test.id).map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Measurement quality
                  <select
                    value={manualQuality}
                    onChange={(event) => setManualQuality(event.target.value as Quality)}
                  >
                    <option>Coach checked</option>
                    <option>Review needed</option>
                  </select>
                </label>
              </div>
              <label className="field">
                Coach notes
                <textarea
                  maxLength={400}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Equipment, attempts, conditions or retest reason"
                />
              </label>
              {error && (
                <p className="notice error" role="alert">
                  {error}
                </p>
              )}
              <button className="button primary">
                <ClipboardCheck size={17} /> Save and open report
              </button>
            </form>
          )}
        </div>
        <Protocol test={test} />
      </div>
    </>
  )
}

export function SprintLab() {
  return (
    <>
      <Link className="back-link" to="/assessments">
        <ArrowLeft size={16} /> Assessment centre
      </Link>
      <PageTitle
        eyebrow="Experimental measurement"
        title="Sprint timing lab"
        subtitle="Find when a tracked torso crosses a visible line in recorded video."
        action={
          <Link className="button secondary" to="/assessments/sprint?mode=manual">
            <Timer size={18} /> Record reference time
          </Link>
        }
      />
      <div className="detail-grid">
        <PoseStudio />
        <aside className="panel protocol">
          <div className="panel-head">
            <div>
              <h2>What this measures</h2>
              <p>Image-plane crossing</p>
            </div>
            <FlaskConical size={20} />
          </div>
          <dl>
            <dt>Setup</dt>
            <dd>
              Use a fixed side-on shot with one runner. Position the overlays on visible physical markers, or
              use the sliders to align them. The vertical overlay approximates a plane only in a suitable
              view.
            </dd>
            <dt>Timing method</dt>
            <dd>
              Interpolate a torso crossing between consecutive pose observations using media timestamps. A
              finish-only view gives a finish timestamp. Two visible crossings give transit time between the
              lines.
            </dd>
            <dt>Frame rate and latency</dt>
            <dd>
              Frame presentation, decoder drops, missing pose, exposure and inference latency limit
              observations. Mean model runtime is reported separately from the media-time bracket.
            </dd>
            <dt>Field reference</dt>
            <dd>
              Use timing gates or a documented stopwatch procedure. A starting cue is a different event from
              torso crossing. Browser playback timestamps do not expose native sensor clock metadata.
            </dd>
            <dt>Multiple cameras</dt>
            <dd>
              Separate recordings require a shared start event or measured clock offset and drift. A native
              Android study could expose capture timestamps; gates remain the comparison reference.
            </dd>
          </dl>
        </aside>
      </div>
    </>
  )
}

export function Report({ data, update }: WorkspaceProps) {
  const { id } = useParams()
  const result = data.results.find((item) => item.id === id)
  const athlete = data.athletes.find((a) => a.id === result?.athleteId)
  const test = result ? assessmentById[result.testId] : undefined
  const [coachNotes, setNotes] = useState(result?.notes ?? '')
  const [quality, setQuality] = useState<Quality>(result?.quality ?? 'Review needed')
  const [saved, setSaved] = useState(false)
  if (!result || !athlete || !test)
    return (
      <div className="panel fallback">
        <h1>Report unavailable</h1>
        <Link to="/athletes">Open the coach dashboard</Link>
      </div>
    )

  function download() {
    if (!test) return
    const file = new Blob(
      [
        JSON.stringify(
          { ...result, assessment: test.name, unit: test.unit, limitations: test.limits },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `${athlete?.id}-${test.id}-report.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <Link className="back-link" to={`/athletes/${athlete.id}`}>
        <ArrowLeft size={16} /> Athlete passport
      </Link>
      <PageTitle
        eyebrow="Assessment report"
        title={test.name}
        subtitle={`${athlete.name} · ${athlete.id} · ${dateLabel(result.date)}`}
        action={
          <div className="actions">
            <button className="button secondary" onClick={download}>
              <Download size={17} /> Download JSON
            </button>
            <button className="button secondary" onClick={() => window.print()}>
              <Printer size={17} /> Print report
            </button>
          </div>
        }
      />
      <div className="detail-grid">
        <div className="stack">
          <section className="panel report">
            <div className="panel-head">
              <div>
                <h2>Recorded result</h2>
                <p>{new Date(result.date).toLocaleString('en-IN')}</p>
              </div>
              <span className="pill synthetic">{result.origin}</span>
            </div>
            <div className="big-measure">{formatValue(result.value, result.testId)}</div>
            <dl className="report-facts">
              <dt>Method</dt>
              <dd>{result.method}</dd>
              <dt>Round</dt>
              <dd>{result.origin === 'Practice clip' ? 'Practice attempt' : displayRound(result.round)}</dd>
              <dt>Quality</dt>
              <dd>{result.quality}</dd>
              {result.duration !== undefined && (
                <>
                  <dt>Analysed window</dt>
                  <dd>{result.duration.toFixed(1)} s</dd>
                  <dt>Tracked sample coverage</dt>
                  <dd>
                    {result.tracked ?? 0} / {result.sampled ?? 0}
                  </dd>
                  <dt>Mean inference time</dt>
                  <dd>{result.inferenceMs?.toFixed(0)} ms</dd>
                </>
              )}
              {result.angles && (
                <>
                  <dt>Movement observations</dt>
                  <dd>{result.angles}</dd>
                </>
              )}
              {result.observations && (
                <>
                  <dt>Attempt status</dt>
                  <dd>{result.observations}</dd>
                </>
              )}
              <dt>Coach notes</dt>
              <dd>{result.notes || '—'}</dd>
              <dt>Limitations</dt>
              <dd>{test.limits}</dd>
            </dl>
          </section>
          <form
            className="panel form-panel no-print"
            onSubmit={(event) => {
              event.preventDefault()
              update((previous) => ({
                ...previous,
                results: previous.results.map((item) =>
                  item.id === id ? { ...item, quality, notes: coachNotes.trim() } : item,
                ),
              }))
              setSaved(true)
            }}
          >
            <h2>Coach review</h2>
            <label className="field">
              Quality label
              <select
                value={quality}
                onChange={(event) => {
                  setQuality(event.target.value as Quality)
                  setSaved(false)
                }}
              >
                <option>Coach checked</option>
                <option>Review needed</option>
                {result.method.startsWith('Experimental') && <option>Tracked</option>}
              </select>
            </label>
            <label className="field">
              Observation
              <textarea
                maxLength={400}
                value={coachNotes}
                onChange={(event) => {
                  setNotes(event.target.value)
                  setSaved(false)
                }}
              />
            </label>
            <div className="actions">
              <button className="button primary">Save review</button>
              {saved && (
                <span className="small" role="status">
                  Review saved
                </span>
              )}
            </div>
          </form>
        </div>
        <Protocol test={test} />
      </div>
    </>
  )
}
