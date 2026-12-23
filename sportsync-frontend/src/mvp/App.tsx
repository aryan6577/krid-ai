import { useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Compass,
  Flag,
  Home,
  Laptop2,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { assessmentById } from './assessments.ts'
import { dateLabel, readWorkspace, storageKey, summarize } from './data.ts'
import type { Workspace } from './data.ts'
import { demoPath } from './ui.tsx'
import { AssessmentPage, Centre, Report, SprintLab } from './AssessmentPages.tsx'
import { Athletes, CampaignDetail, Campaigns, Passport } from './CoachPages.tsx'
import { Impact, Pilot } from './ProgrammePages.tsx'

export type WorkspaceProps = { data: Workspace; update: Dispatch<SetStateAction<Workspace>> }
const menu = [
  { to: '/', label: 'Overview', icon: Home },
  { to: '/assessments', label: 'Assessment centre', icon: ClipboardCheck },
  { to: '/campaigns', label: 'Campaigns', icon: CalendarDays },
  { to: '/athletes', label: 'Coach dashboard', icon: Users },
  { to: '/impact', label: 'Programme impact', icon: BarChart3 },
  { to: '/pilot', label: 'Proposed pilot', icon: Compass },
]

function Overview({ data }: { data: Workspace }) {
  const demo = data.campaigns.find((c) => c.id === 'school-term') ?? data.campaigns[0]
  const stats = demo ? summarize(demo, data.results) : null
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="live-dot" /> Grassroots sports assessment
          </p>
          <h1>
            Find talent.
            <br />
            <em>Build pathways.</em>
          </h1>
          <p className="hero-description">
            Run consistent assessments with a phone and basic field equipment. Give coaches in schools,
            academies and community programmes a record of how each athlete develops.
          </p>
          <div className="actions">
            <Link className="button primary" to={demoPath}>
              <Play size={17} fill="currentColor" /> Launch sit-up demo <ArrowUpRight />
            </Link>
            <Link className="hero-link" to="/assessments">
              Explore the test battery <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <figure className="hero-image">
          <img
            src={`${import.meta.env.BASE_URL}media/assessment-field.webp`}
            alt="Illustration of an adult runner at the start line with a coach holding a stopwatch"
          />
          <figcaption>Illustrative image</figcaption>
        </figure>
      </section>
      <section className="overview-section" aria-labelledby="start-heading">
        <div className="section-head">
          <div>
            <p className="eyebrow">Field workspace</p>
            <h2 id="start-heading">Start with an assessment</h2>
          </div>
          <Link className="text-link" to="/pilot">
            View proposed pilot <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="quick-grid">
          {[
            {
              icon: ClipboardCheck,
              title: 'KHOJ-inspired battery',
              desc: 'Ten tests with field protocols, equipment and coach-entered measurements.',
              to: '/assessments',
              caption: 'Open assessment centre',
              color: 'peach',
            },
            {
              icon: CalendarDays,
              title: 'School & community campaigns',
              desc: 'Set a roster, record a baseline and schedule a comparable follow-up.',
              to: '/campaigns',
              caption: 'Open campaigns',
              color: 'lilac',
            },
            {
              icon: Users,
              title: 'Athlete passports',
              desc: 'Review individual results over time and record the next step as a coach.',
              to: '/athletes',
              caption: 'Open coach dashboard',
              color: 'sage',
            },
          ].map(({ icon: Icon, ...item }) => (
            <Link className="quick-card panel" key={item.to} to={item.to}>
              <span className={`icon-tile ${item.color}`}>
                <Icon size={23} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <span className="card-link">
                {item.caption} <ArrowRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      {demo && stats && (
        <section className="overview-section activity-strip panel">
          <span className="icon-tile lilac">
            <Flag size={22} />
          </span>
          <div>
            <h3>{demo.name}</h3>
            <p>
              {demo.institution} · {stats.participants} of {demo.roster.length} rostered athletes started
              baseline · Follow-up {dateLabel(demo.followup)}
            </p>
          </div>
          <span className="pill">Synthetic data</span>
          <Link className="button secondary" to={`/campaigns/${demo.id}`}>
            View campaign <ArrowRight size={16} />
          </Link>
        </section>
      )}
      <div className="overview-bottom">
        <ShieldCheck size={17} /> On-device video processing <span /> Coach-reviewed results <span />{' '}
        Independent pilot proposal
      </div>
    </>
  )
}

export default function App() {
  const [data, update] = useState(readWorkspace)
  const [storageError, setStorageError] = useState(false)
  const location = useLocation()
  const section =
    menu.find((item) => item.to === `/${location.pathname.split('/')[1]}`)?.label ?? 'Assessment report'
  const context = location.pathname.split('/')[2]
  const detail = context
    ? (assessmentById[context]?.name ??
      data.athletes.find((item) => item.id === context)?.name ??
      data.campaigns.find((item) => item.id === context)?.name)
    : ''
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      setStorageError(true)
    }
  }, [data])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Skip to content
      </a>
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label="Krid.ai overview">
          <div className="brand-icon">
            <Activity size={23} />
          </div>
          <span>
            krid<span className="brand-accent">.ai</span>
            <small>Field assessment</small>
          </span>
        </Link>
        <nav aria-label="Workspace">
          <p className="nav-label">Workspace</p>
          {menu.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <Laptop2 size={19} />
          <div>
            <strong>Local workspace</strong>
            <small>Demo records on this device</small>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Krid.ai</span>
            <ChevronRight size={14} />
            <strong>{section}</strong>
            {detail && (
              <>
                <ChevronRight size={14} />
                <span>{detail}</span>
              </>
            )}
          </div>
          <div className="top-actions">
            <span className="pill synthetic">
              <i /> Synthetic workspace
            </span>
            <Link to="/pilot" className="help" aria-label="About demonstration and pilot">
              <CircleHelp size={20} />
            </Link>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          {storageError && (
            <div className="notice error" role="alert">
              Browser storage is unavailable. Changes will last for this page session only.
            </div>
          )}
          <Routes>
            <Route path="/" element={<Overview data={data} />} />
            <Route path="/assessments" element={<Centre />} />
            <Route path="/assessments/sprint-lab" element={<SprintLab />} />
            <Route
              path="/assessments/:testId"
              element={
                <AssessmentPage key={`${location.pathname}${location.search}`} data={data} update={update} />
              }
            />
            <Route path="/campaigns" element={<Campaigns data={data} update={update} />} />
            <Route path="/campaigns/:id" element={<CampaignDetail data={data} update={update} />} />
            <Route path="/athletes" element={<Athletes data={data} update={update} />} />
            <Route
              path="/athletes/:id"
              element={<Passport key={location.pathname} data={data} update={update} />}
            />
            <Route
              path="/reports/:id"
              element={<Report key={location.pathname} data={data} update={update} />}
            />
            <Route path="/impact" element={<Impact data={data} />} />
            <Route path="/pilot" element={<Pilot />} />
            <Route
              path="*"
              element={
                <div className="panel fallback">
                  <h1>Page unavailable</h1>
                  <Link className="button primary" to="/">
                    Go to overview <ArrowDownRight size={17} />
                  </Link>
                </div>
              }
            />
          </Routes>
        </main>
        <footer className="app-footer">
          Krid.ai · Independent grassroots sports assessment prototype{' '}
          <span>Public demo uses fictional athlete records.</span>
        </footer>
      </div>
    </div>
  )
}
