import { atom, read, update } from 'claude-code'
import type { Register, SessionUsage, SessionMeasureInput } from 'claude-code'

import type { Limit, Snapshot } from '../types'

const usage = atom({ plugin: 'usage-band', key: 'usage' } as const, null)

const LABELS: Record<string, string> = {
  five_hour: '5h',
  seven_day: 'Week',
  spend_limit: 'Spend',
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function snapshot(u: SessionUsage | SessionMeasureInput): Snapshot {
  return {
    contextPercent: u.context.percent,
    contextTokens: u.context.tokens,
    window: u.context.window,
    limits: u.rateLimits.map(l => ({ kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt })),
    usd: u.cost?.usd,
  }
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

// A clock time never goes stale between redraws, unlike "in 2h 10m".
// The weekly limit always names the day; others name it once the reset isn't today.
function resetText(iso: string | undefined, now: number, kind?: string): string {
  if (!iso) return ''
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return ''
  const d = new Date(at)
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const sameDay = d.toDateString() === new Date(now).toDateString()
  return kind !== 'seven_day' && sameDay ? ` until ${time}` : ` until ${DAYS[d.getDay()]} ${time}`
}

// Each figure's own color; a figure near its limit turns amber, then red.
const ACCENT: Record<string, string> = {
  context: '#4FC3F7',
  five_hour: '#C792EA',
  seven_day: '#7FD88F',
  spend_limit: '#F78C6C',
  cost: '#FFCB6B',
}
const WARN = '#FFB300'
const DANGER = '#FF5370'

function colorFor(key: string, percent: number | undefined): string {
  if (percent !== undefined && percent >= 90) return DANGER
  if (percent !== undefined && percent >= 75) return WARN
  return ACCENT[key] ?? '#82AAFF'
}

const BAR = 10

function bar(percent: number): { full: string; empty: string } {
  const n = Math.max(0, Math.min(BAR, Math.round((percent / 100) * BAR)))
  return { full: '█'.repeat(n), empty: '░'.repeat(BAR - n) }
}

function kTokens(n: number): string {
  return n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const u = await $.session.usage()
    await update($, usage, () => snapshot(u))
    return result
  })

  on('session.measure', async ($, e, next) => {
    await update($, usage, () => snapshot(e))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const s = await read($, usage)
    if (e.props.hasSurvey || s === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const now = await $.clock.now()

    // One rounded box per figure: label in its color, the value, a fill bar,
    // and a dim note (tokens or reset time) under it.
    const card = (key: string, label: string, percent: number | undefined, value: string, note: string) => {
      const color = colorFor(key, percent)
      const b = percent === undefined ? null : bar(percent)
      return (
        <Box key={key} flexDirection="column" alignItems="center" borderStyle="round" borderColor={color} paddingX={1}>
          <Text tabular>
            <Text color={color} weight="bold">
              {label}
            </Text>{' '}
            <Text weight="bold">{value}</Text>
            {b ? ' ' : ''}
            {b ? <Text color={color}>{b.full}</Text> : null}
            {b ? <Text dimColor>{b.empty}</Text> : null}
          </Text>
          {note ? <Text dimColor>{note}</Text> : null}
        </Box>
      )
    }

    const cards = [
      card(
        'context',
        'Context',
        s.contextPercent,
        s.contextPercent === undefined ? '–' : `${s.contextPercent}%`,
        s.contextTokens !== undefined ? `${kTokens(s.contextTokens)} / ${kTokens(s.window)} tokens` : '',
      ),
      ...s.limits.map((l: Limit) =>
        card(l.kind, LABELS[l.kind] ?? l.kind, l.percentUsed, `${l.percentUsed}%`, resetText(l.resetsAt, now, l.kind).trim()),
      ),
    ]

    // On a subscription the cost figure is no charge, so it's shown only
    // without rate-limit windows (API key billing), labelled as an estimate.
    if (s.limits.length === 0 && s.usd !== undefined) {
      cards.push(card('cost', 'Cost', undefined, `~$${s.usd.toFixed(2)}`, 'estimate'))
    }

    return (
      <Box flexDirection="row" justifyContent="center" flexWrap="wrap" gap={1} width="100%">
        {cards}
      </Box>
    )
  })
}
