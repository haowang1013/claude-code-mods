import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Stats } from '../types'

const EMPTY: Stats = {
  total: 0,
  since: null,
  now: 0,
  turns: 0,
  tools: 0,
  byTool: {},
  subMs: 0,
  subTurns: 0,
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  context: null,
  usd: null,
}

const stats = atom({ plugin: 'session-status', key: 'stats' } as const, EMPTY)
const isSessionShown = atom({ plugin: 'session-status', key: 'isSessionShown' } as const, false)

// State kept across a reload may predate a field, so fill gaps from EMPTY.
const patch = (s: Stats, change: Partial<Stats>): Stats => ({ ...EMPTY, ...s, ...change })

const SHOWN = 3

const format = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  const h = Math.floor(seconds / 3600)
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')
  const s = String(seconds % 60).padStart(2, '0')

  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`
}

const compact = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n)

const label = (tool: string) => (tool.startsWith('mcp__') ? tool.split('__').pop() ?? tool : tool)

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const busy = (s: Stats) => s.total + (s.since === null ? 0 : s.now - s.since)

const join = (parts: (string | null)[]) => parts.filter(Boolean).join(' · ')

const summary = (s: Stats) =>
  join([
    `Busy ${format(busy(s))}`,
    plural(s.turns, 'turn'),
    plural(s.tools, 'tool call'),
    s.subTurns > 0 ? `Subagents ${format(s.subMs)} (${s.subTurns})` : null,
  ])

const byTool = (s: Stats) => {
  const ranked = Object.entries(s.byTool).sort((a, b) => b[1] - a[1])
  const shown = ranked.slice(0, SHOWN).map(([tool, n]) => `${label(tool)} ${n}`)
  const rest = ranked.slice(SHOWN).reduce((sum, [, n]) => sum + n, 0)

  return rest > 0 ? [...shown, `other ${rest}`] : shown
}

const tokens = (s: Stats) => {
  const input = s.inputTokens + s.cacheReadTokens + s.cacheWriteTokens

  if (input + s.outputTokens === 0) {
    return null
  }

  const cached = input === 0 ? 0 : Math.round((s.cacheReadTokens / input) * 100)

  return `${compact(input)} in (${cached}% cached) ${compact(s.outputTokens)} out`
}

// The transcript's folder: the transcript itself is `<id>.jsonl` there, and subagents' sit in `<id>/subagents/`.
const folder = (path: string) => path.replace(/[\\/][^\\/]*$/, '')

const where = async ($: EngineInterface) => {
  const [id, { transcriptPath }] = await Promise.all([$.session.id(), $.session.info()])

  return { id, folder: transcriptPath === '' ? 'not stored on this machine' : folder(transcriptPath) }
}

// Row one: time and counts on the left, context and tokens on the right. Row two: tools on the left, cost on the right.
const rows = (s: Stats) => ({
  left: summary(s),
  right: join([s.context === null ? null : `Context ${s.context}%`, tokens(s)]),
  tools: byTool(s).join(' · '),
  usd: s.usd === null ? '' : `$${s.usd.toFixed(2)}`,
})

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    $.clock.every(1000, async () => {
      const current = patch(await read($, stats), {})

      if (current.since === null) {
        return
      }

      const now = await $.clock.now()
      await update($, stats, s => patch(s, { now }))
      $.ui.status(summary({ ...current, now }))
    })

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const now = await $.clock.now()
      await update($, stats, s => patch(s, { since: s.since ?? now, now, turns: s.turns + 1 }))
    }

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    await update($, stats, s => {
      const counts = patch(s, {}).byTool

      return patch(s, { tools: s.tools + 1, byTool: { ...counts, [e.tool]: (counts[e.tool] ?? 0) + 1 } })
    })

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const now = await $.clock.now()
    const usage = e.usage

    if (usage !== undefined) {
      await update($, stats, s => {
        const current = patch(s, {})

        return patch(s, {
          inputTokens: current.inputTokens + usage.input_tokens,
          outputTokens: current.outputTokens + usage.output_tokens,
          cacheReadTokens: current.cacheReadTokens + usage.cache_read_input_tokens,
          cacheWriteTokens: current.cacheWriteTokens + usage.cache_creation_input_tokens,
        })
      })
    }

    if (e.agentId === undefined) {
      await update($, stats, s =>
        patch(s, {
          total: s.since === null ? s.total : s.total + now - s.since,
          since: null,
          now,
        }),
      )
      $.ui.status(undefined)
    } else {
      await update($, stats, s =>
        patch(s, { subMs: (s.subMs ?? 0) + e.durationMs, subTurns: (s.subTurns ?? 0) + 1 }),
      )
    }

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, stats, s =>
      patch(s, { context: e.context.percent ?? s.context, usd: e.cost?.usd ?? s.usd }),
    )

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const { left, right, tools, usd } = rows(patch(await read($, stats), {}))
    const isShown = (await read($, isSessionShown)) === true
    // Read at each draw: a /clear or a resume moves the session to a new id and file.
    const session = isShown ? await where($) : null

    // A fixed label column, so a long value wraps under itself and not under the label.
    const field = (name: string, value: string) => (
      <Box key={name}>
        <Box width={9} flexShrink={0}>
          <Text dimColor>{name}</Text>
        </Box>
        <Box flexGrow={1} flexShrink={1}>
          <Text dimColor mono>
            {value}
          </Text>
        </Box>
      </Box>
    )

    return (
      <Box flexDirection="column">
        <Box justifyContent="space-between">
          <Text dimColor>{left}</Text>
          <Text dimColor>{right}</Text>
        </Box>
        <Box justifyContent="space-between">
          <Text dimColor>{tools}</Text>
          <Box columnGap={2} alignItems="center">
            <Text dimColor>{usd}</Text>
            <Button
              key="session"
              plain
              dimColor
              label={isShown ? 'Hide session' : 'Show session'}
              onPress={() => update($, isSessionShown, shown => !shown)}
            />
          </Box>
        </Box>
        {session === null ? null : (
          <Box flexDirection="column" marginTop={1}>
            {field('Session', session.id)}
            {field('Folder', session.folder)}
          </Box>
        )}
      </Box>
    )
  })
}
