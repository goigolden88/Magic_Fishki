// Вечер против ботов для «Отчёта сессии» в ролике: 24 раздачи по правилам стола (src/poker), как в сценарии
// снимков (scripts/shots.ts, reportEvening): я, Бот Север и Бот Юг; колоды — тасовкой с семенем, в трёх раздачах
// у меня премиум (AA, KK, AKs). Играть столько раздач перед камерой — минуты; правила стола считают их за миг.
// bots — стол с ботами строкой (в память телефона), records — раздачи вечера, как их пишет телефон.
import { join } from 'node:path'
import { runnerImport } from 'vite'

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function botsEvening(): Promise<{ bots: string; records: unknown[] }> {
  const load = async (file: string) => (await runnerImport<Record<string, any>>(join(process.cwd(), file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('src/poker/table.ts')
  const rules = await load('src/poker/game.ts')
  const history = await load('src/poker/history.ts')
  const evenings = await load('src/calc/evenings.ts')
  const { PROTOCOL_VERSION } = await load('src/poker/protocol.ts')
  let now = Date.now() - 3 * 3600_000
  const settings = { sb: 5, bb: 10, startingStack: 5000, maxSeats: 4, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    return r.state
  }
  ;['Бот Север', 'Бот Юг'].forEach((name, i) => (state = send(`bot${i + 1}`, { type: 'sit', name })))
  let seed = 263
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const premium: Record<number, string[]> = { 4: ['Ah', 'Ad'], 11: ['Ks', 'Kh'], 18: ['Ah', 'Kh'] }
  const ids = ['me', 'bot1', 'bot2']
  let past: any[] = []
  const mine = new Map<number, string[]>()
  for (let n = 1; n <= 24; n++) {
    now += 90_000
    let deck: string[] = rules.shuffle(rules.deckFor(rules.HOLDEM_GAME), bytes)
    const want = premium[n]
    if (want) {
      // Порядок сдачи — по кругу от первого после кнопки: кнопку даёт пробный старт; мои карты — в обоих кругах
      const probe = send('me', { type: 'start' }, rules.deckFor(rules.HOLDEM_GAME))
      const seats: { id: string }[] = probe.hand.seats
      const i = seats.findIndex((_, k) => seats[(probe.hand.button + 1 + k) % seats.length].id === 'me')
      deck = deck.filter((c) => !want.includes(c))
      deck.splice(i, 0, want[0])
      deck.splice(seats.length + i, 0, want[1])
    }
    state = send('me', { type: 'start' }, deck)
    mine.set(state.hand.number, state.hand.cards.hole.me)
    const bettor = ids[n % 3]
    for (let k = 0; k < 60 && state.hand; k++) {
      const hand = state.hand
      const seat = hand.seats[hand.toAct]
      const facing = seat.bet < hand.currentBet
      let action: Record<string, unknown> = { type: facing ? 'call' : 'check' }
      if (hand.stage === 'preflop' && seat.id === 'me' && want && hand.currentBet <= 10) action = { type: 'raise', to: 50 }
      else if (hand.stage === 'preflop' && seat.id === 'me' && facing && n % 7 === 3) action = { type: 'fold' }
      else if (hand.stage === 'flop' && hand.currentBet === 0 && seat.id === bettor) action = { type: 'raise', to: 20 * (1 + (n % 4)) }
      else if (hand.stage === 'flop' && facing && seat.id === 'bot2' && n % 5 === 0) action = { type: 'fold' }
      const before = state
      state = send(seat.id, { type: 'act', action })
      past = history.keepHand(past, history.finishedHand(before, state))
    }
    if (state.hand) throw new Error(`раздача ${n} не кончилась`)
  }
  const id = 'promo-otchet'
  const bots = JSON.stringify({ id, table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: past })
  const records = evenings.savedHands(evenings.botsEvening(id, state, 'me'), past.map((h) => history.handFor(h, 'me')), mine)
  return { bots, records }
}
