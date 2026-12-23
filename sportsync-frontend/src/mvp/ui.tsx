import type { ReactNode } from 'react'
import {
  Activity,
  ArrowUpRight,
  BicepsFlexed,
  Bolt,
  ClipboardCheck,
  Flag,
  Footprints,
  Gauge,
  HeartPulse,
  MoveHorizontal,
  MoveUp,
  Ruler,
  Scale,
  Target,
  Timer,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const icons = {
  height: Ruler,
  weight: Scale,
  reach: MoveHorizontal,
  vertical: MoveUp,
  broad: Footprints,
  throw: Target,
  sprint: Bolt,
  shuttle: Flag,
  situps: Activity,
  endurance: HeartPulse,
  pushups: BicepsFlexed,
  squats: Activity,
  plank: Timer,
  balance: Gauge,
}

export function TestIcon({ id, size = 20 }: { id: string; size?: number }) {
  const Icon = icons[id as keyof typeof icons] ?? ClipboardCheck
  return <Icon size={size} aria-hidden="true" />
}

export function PageTitle({
  title,
  subtitle,
  action,
  eyebrow,
}: {
  title: string
  subtitle: string
  action?: ReactNode
  eyebrow?: string
}) {
  return (
    <header className="page-title">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && <div className="title-action">{action}</div>}
    </header>
  )
}

export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="source-link" href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  )
}

export const demoPath = '/assessments/situps?athlete=KR-001&campaign=school-term&round=followup'
