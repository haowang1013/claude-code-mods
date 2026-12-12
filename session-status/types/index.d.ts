export type Stats = {
  /** Milliseconds of finished busy turns. */
  total: number
  /** When the running main turn started, or null while idle. */
  since: number | null
  /** The latest tick while a turn runs. */
  now: number
  /** Main-agent turns started. */
  turns: number
  /** Tool calls made, subagents' included. */
  tools: number
  /** Tool calls by tool name. */
  byTool: Record<string, number>
  /** Milliseconds of finished subagent turns, summed; parallel runs overlap. */
  subMs: number
  /** Subagent turns finished. */
  subTurns: number
  /** Uncached input tokens, every turn and subagent turn summed. */
  inputTokens: number
  /** Output tokens, summed. */
  outputTokens: number
  /** Input tokens the prompt cache served, summed. */
  cacheReadTokens: number
  /** Input tokens written to the prompt cache, summed. */
  cacheWriteTokens: number
  /** Context window fill as a whole percentage, or null before the first response. */
  context: number | null
  /** Cost so far in US dollars, or null where the host keeps no ledger. */
  usd: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'session-status': {
      stats: Stats
      /** Whether the band shows the session id and transcript folder; hidden until the button is pressed. */
      isSessionShown: boolean
    }
  }
}
