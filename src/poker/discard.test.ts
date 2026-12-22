// Сброс своей игры (#388, как в Pineapple): пауза выбора после круга K, не выбрал — уходят последние закрытые; при
// ва-банке пауза обязательна, «сколько раз прогнать» — после неё; чужие сброшенные карты не видны никому и никогда
import { describe, expect, it } from 'vitest'
import type { Card } from './cards'
import { PICK_MS, PICK_WAIT } from './cardPick'
import { deckFor } from './game'
import { finishedHand, handFor, type HistoryHand } from './history'
import { ownGameDef, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION, type ClientBody } from './protocol'
import { handle, nextDeadline, onTime, viewFor, type Settings, type TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, raise, stackedDeck, start, type Step } from './testing'
import { DEFAULT_TOURNAMENT } from './tournament'

const PINEAPPLE: OwnGame = {
  id: 'own-p',
  name: 'Pineapple',
  hole: 3,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [3, 1, 1],
  limit: 'nolimit',
  discard: { after: 1, count: 1 },
}
// Сброс после флопа
const CRAZY: OwnGame = { ...PINEAPPLE, id: 'own-c', name: 'Crazy Pineapple', discard: { after: 2, count: 1 } }

const ids = ['p0', 'p1', 'p2']
const phones = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, ...extra })
const drop = (from: string, cards: number[], now = 0): Step => ({ from, msg: { type: 'pickCards', cards }, now })
const send = (s: TableState, from: string, body: ClientBody, now = 0) => handle(s, from, { ...body, v: PROTOCOL_VERSION }, now)

// Руки — с первого после кнопки (p1, p2, p0): у p1 тузы — вторая и третья карты, лишняя — первая
const HOLES: Card[][] = [
  ['2c', 'As', 'Ad'],
  ['Kh', 'Kd', '3c'],
  ['Qh', 'Qd', '4c'],
]
const BOARD: Card[] = ['8s', '9h', 'Jc', '5d', '6c']
const DECK = stackedDeck(HOLES, BOARD)
const go: Step = start('p0', DECK)
const PREFLOP = [call('p0'), call('p1'), check('p2')]
const FLOP = [check('p1'), check('p2'), check('p0')]
const ALLIN = [allin('p0'), call('p1'), call('p2')]
const DROPS = [drop('p1', [0]), drop('p2', [2]), drop('p0', [2])]

describe.each(MODES)('сброс — %s', (_, rt) => {
  it('после префлопа: пауза на общем шаге, затем у каждого две карты; сброшенное — списком раздачи, не в журнале', () => {
    const s = play(newTable(ids, phones(PINEAPPLE, { turnSeconds: 30 })), [go, ...PREFLOP], rt)
    expect(s.cardPick).toEqual({ hand: 1, kind: 'discard', count: 1, deadline: PICK_MS, players: ['p1', 'p2', 'p0'], answers: {} })
    expect(s.hand?.cards?.board).toEqual([])
    expect(s.hand?.cards?.discards).toBeUndefined()
    expect(s.turn).toBeNull()
    expect(nextDeadline(s)).toBe(PICK_MS)
    const moves = s.hand!.log.length
    const flop = play(s, DROPS, rt)
    expect(flop.cardPick ?? null).toBeNull()
    expect(flop.hand).toMatchObject({ stage: 'flop', toAct: 1 })
    expect(flop.hand!.log).toHaveLength(moves)
    expect(flop.hand!.cards).toMatchObject({
      board: ['8s', '9h', 'Jc'],
      hole: { p1: ['As', 'Ad'], p2: ['Kh', 'Kd'], p0: ['Qh', 'Qd'] },
      discards: [
        { street: 'preflop', playerId: 'p1', count: 1, cards: ['2c'] },
        { street: 'preflop', playerId: 'p2', count: 1, cards: ['3c'] },
        { street: 'preflop', playerId: 'p0', count: 1, cards: ['4c'] },
      ],
    })
    // Соседу видно, что рубашек стало две
    expect(viewFor(flop, 'p0').hand!.cards!.hole.p1).toEqual([null, null])
  })

  it.each([
    [1, 'preflop', 0, 'flop'],
    [2, 'flop', 3, 'turn'],
    [3, 'turn', 4, 'river'],
  ] as const)('сброс после круга %i: пауза на своём месте, дальше — следующий круг', (after, street, board, next) => {
    const game: OwnGame = { ...PINEAPPLE, discard: { after, count: 1 } }
    const steps = [go, ...PREFLOP, ...Array.from({ length: after - 1 }, () => FLOP).flat()]
    const s = play(newTable(ids, phones(game)), steps, rt)
    expect(s.cardPick?.kind).toBe('discard')
    expect(s.hand).toMatchObject({ stage: street, toAct: -1 })
    expect(s.hand!.cards!.board).toHaveLength(board)
    const done = play(s, DROPS, rt)
    expect(done.hand?.stage).toBe(next)
    expect(done.hand!.cards!.discards!.map((d) => d.street)).toEqual([street, street, street])
  })

  it('не ответил до срока — уходят последние закрытые по порядку сдачи', () => {
    const two: OwnGame = { ...PINEAPPLE, hole: 4, discard: { after: 1, count: 2 } }
    const s = play(newTable(ids, phones(two)), [start('p0', deckFor(ownGameDef(two))), ...PREFLOP, drop('p1', [0, 2])], rt)
    const hole = s.hand!.cards!.hole
    expect(onTime(s, PICK_MS - 1)).toBeNull()
    const next = onTime(s, PICK_MS)!
    expect(next.cardPick).toBeNull()
    expect(next.hand?.stage).toBe('flop')
    expect(next.hand!.cards!.hole).toEqual({ p1: [hole.p1[1], hole.p1[3]], p2: hole.p2.slice(0, 2), p0: hole.p0.slice(0, 2) })
  })

  it('ответ — один раз и ровно своими закрытыми; ходов в паузу нет', () => {
    const s = play(newTable(ids, phones(PINEAPPLE)), [go, ...PREFLOP, drop('p1', [0])], rt)
    expect(send(s, 'p1', { type: 'pickCards', cards: [1] })).toEqual({ ok: false, error: 'Вы уже ответили' })
    expect(send(s, 'p2', { type: 'pickCards', cards: [0, 1] })).toEqual({ ok: false, error: 'Выберите 1 карту' })
    expect(send(s, 'p2', { type: 'pickCards', cards: [3] })).toEqual({ ok: false, error: 'Выбрать можно только свои закрытые карты' })
    expect(send(s, 'p2', { type: 'act', action: { type: 'check' } })).toEqual({ ok: false, error: PICK_WAIT })
    expect(send(s, 'p0', { type: 'skip' })).toEqual({ ok: false, error: PICK_WAIT })
  })

  it('спасовавший не выбирает; остался один — раздача кончается без сброса, докрутка в запись сброса не пишет', () => {
    const s = play(newTable(ids, phones(PINEAPPLE)), [go, fold('p0'), call('p1'), check('p2')], rt)
    expect(s.cardPick?.players).toEqual(['p1', 'p2'])
    const end = play(newTable(ids, phones(PINEAPPLE)), [go, fold('p0'), fold('p1')], rt)
    expect(end.hand).toBeNull()
    expect(end.cardPick ?? null).toBeNull()
    expect(end.lastHand?.runout).toHaveLength(5)
    expect(end.lastHand?.record?.discards).toBeUndefined()
    expect(end.lastHand?.record?.hidden).toMatchObject({ p2: ['Kh', 'Kd', '3c'] })
  })

  // #389: у открытия (reveal) вне сети не ждут — cardPick.test.ts
  it('вне сети — ждём те же 10 секунд: вернулся — выбирает сам, нет — за него последняя', () => {
    const s = play(newTable(ids, phones(PINEAPPLE)), [go, ...PREFLOP, { from: 'p1', online: false }, drop('p2', [0]), drop('p0', [0])], rt)
    expect(s.hand?.stage).toBe('preflop')
    expect(nextDeadline(s)).toBe(PICK_MS)
    expect(onTime(s, PICK_MS - 1)).toBeNull()
    const gone = onTime(s, PICK_MS)!
    expect(gone.hand?.stage).toBe('flop')
    expect(gone.hand!.cards!.hole.p1).toEqual(['2c', 'As'])
    const back = play(s, [{ from: 'p1', online: true }, drop('p1', [0], PICK_MS - 1)], rt)
    expect(back.hand?.stage).toBe('flop')
    expect(back.hand!.cards!.hole.p1).toEqual(['As', 'Ad'])
  })

  it('вне сети при ва-банке — ждём так же', () => {
    const s = play(newTable(ids, phones(CRAZY)), [go, ...ALLIN, { from: 'p1', online: false }, ...DROPS.slice(1)], rt)
    expect(s.lastHand).toBeNull()
    expect(s.cardPick?.answers).toEqual({ p2: [2], p0: [2] })
    expect(onTime(s, PICK_MS)!.lastHand!.record!.shown.p1).toEqual(['2c', 'As'])
  })

  it('турнир: отошедший — не ждём, за него последняя', () => {
    const settings = phones(PINEAPPLE, { format: 'tournament', tournament: DEFAULT_TOURNAMENT })
    const away: Step = { from: 'p1', msg: { type: 'sitOut', sittingOut: true } }
    const s = play(newTable(ids, settings), [go, call('p0'), call('p1'), away, check('p2'), drop('p2', [2]), drop('p0', [2])], rt)
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand!.cards!.hole.p1).toEqual(['2c', 'As'])
  })

  it('открытые по описанию карты: сбросить нельзя, номера после сброса пересчитаны, соседи видят их же', () => {
    const game: OwnGame = { ...PINEAPPLE, hole: 4, up: 1 }
    const s = play(newTable(ids, phones(game)), [start('p0', deckFor(ownGameDef(game))), ...PREFLOP], rt)
    const up = s.hand!.cards!.hole.p1[3]
    expect(s.hand!.cards!.open.p1).toEqual([3])
    expect(send(s, 'p1', { type: 'pickCards', cards: [3] })).toEqual({ ok: false, error: 'Выбрать можно только свои закрытые карты' })
    const done = play(s, [drop('p1', [1]), drop('p2', [0]), drop('p0', [2])], rt)
    expect(done.hand!.cards!.open).toEqual({ p0: [2], p1: [2], p2: [2] })
    expect(viewFor(done, 'p0').hand!.cards!.hole.p1).toEqual([null, null, up])
    const end = play(done, [fold('p1'), fold('p2')], rt)
    expect(end.lastHand!.record!.shown.p1).toEqual([null, null, up])
  })

  it('«Мак сам» после сброса: в закрытых записи и в «Показать» — оставшиеся', () => {
    const rest = [...FLOP, ...FLOP, ...FLOP]
    const s = play(newTable(ids, phones(PINEAPPLE, { muck: 'auto' })), [go, ...PREFLOP, ...DROPS, ...rest], rt)
    const record = s.lastHand!.record!
    // Первым вскрывается p1 с тузами — остальным показывать незачем
    expect(record.mucked).toEqual(['p0', 'p2'])
    expect(record.shown).toEqual({ p1: ['As', 'Ad'] })
    expect(record.hidden).toEqual({ p0: ['Qh', 'Qd'], p2: ['Kh', 'Kd'] })
    expect(send(s, 'p2', { type: 'show', cards: [2] })).toEqual({ ok: false, error: 'Выберите, какие карты показать' })
  })
})

describe.each(MODES)('сброс при ва-банке — %s', (_, rt) => {
  it('на префлопе, сброс после флопа: флоп лежит, пауза — у всех, вскрытия нет ни по сообщению, ни по будильнику раньше срока', () => {
    const s = play(newTable(ids, phones(CRAZY)), [go, ...ALLIN], rt)
    expect(s.hand?.stage).toBe('showdown')
    expect(s.hand!.cards!.board).toEqual(['8s', '9h', 'Jc'])
    expect(s.cardPick).toMatchObject({ kind: 'discard', count: 1, players: ['p1', 'p2', 'p0'], answers: {} })
    expect(viewFor(s, 'p0').hand!.cards!.hole.p1).toEqual([null, null, null])
    expect(send(s, 'p0', { type: 'skip' })).toEqual({ ok: false, error: PICK_WAIT })
    expect(send(s, 'p0', { type: 'act', action: { type: 'fold' } })).toEqual({ ok: false, error: PICK_WAIT })
    expect(onTime(s, PICK_MS - 1)).toBeNull()
    // Чужое сообщение и ответы не всех — раздача ждёт
    const wait = play(s, [{ from: 'p0', msg: { type: 'pause', paused: true } }, drop('p1', [0]), drop('p2', [2])], rt)
    expect(wait.hand!.cards!.board).toHaveLength(3)
    expect(wait.lastHand).toBeNull()
    const end = play(wait, [drop('p0', [2])], rt)
    expect(end.hand).toBeNull()
    expect(end.cardPick ?? null).toBeNull()
    // Туз не выброшен: тузы p1 берут банк
    expect(end.lastHand!.payouts).toEqual({ p1: 3000 })
    expect(end.lastHand!.record!.board).toEqual(BOARD)
    expect(end.lastHand!.record!.shown).toEqual({ p1: ['As', 'Ad'], p2: ['Kh', 'Kd'], p0: ['Qh', 'Qd'] })
    expect(end.lastHand!.record!.discards!.map((d) => [d.street, d.playerId, d.count, d.cards])).toEqual([
      ['flop', 'p1', 1, ['2c']],
      ['flop', 'p2', 1, ['3c']],
      ['flop', 'p0', 1, ['4c']],
    ])
  })

  it('на флопе, сброс сразу после него — та же пауза, тёрн не сдан', () => {
    const s = play(newTable(ids, phones(CRAZY)), [go, ...PREFLOP, allin('p1'), call('p2'), call('p0')], rt)
    expect(s.cardPick?.players).toEqual(['p1', 'p2', 'p0'])
    expect(s.hand!.cards!.board).toHaveLength(3)
    expect(play(s, DROPS, rt).lastHand!.payouts).toEqual({ p1: 3000 })
  })

  it('на префлопе, сброс после тёрна: до паузы сдан и тёрн', () => {
    const late: OwnGame = { ...PINEAPPLE, discard: { after: 3, count: 1 } }
    const s = play(newTable(ids, phones(late)), [go, ...ALLIN], rt)
    expect(s.hand!.cards!.board).toHaveLength(4)
    expect(play(s, DROPS, rt).lastHand!.record!.board).toEqual(BOARD)
  })

  it('трое с побочным банком: выбирает и тот, у кого остались фишки; банки — по оставшимся картам', () => {
    const s = play(newTable(ids, phones(CRAZY), { p1: 300, p2: 600 }), [go, raise('p0', 700), call('p1'), call('p2')], rt)
    expect(s.cardPick?.players).toEqual(['p1', 'p2', 'p0'])
    expect(s.hand?.pots.map((p) => p.amount)).toEqual([900, 600])
    const end = play(s, DROPS, rt)
    expect(end.lastHand!.payouts).toEqual({ p1: 900, p2: 600 })
    expect(end.players.map((p) => p.chips)).toEqual([400, 900, 600])
  })

  it('срок вышел — уходят последние, раздача кончается этим же будильником и взводит следующую', () => {
    const s = play(newTable(ids, phones(CRAZY, { autoStart: 'fast' }), { p1: 300, p2: 300 }), [go, raise('p0', 300), call('p1'), call('p2'), drop('p1', [0])], rt)
    const end = onTime(s, PICK_MS)!
    expect(end.hand).toBeNull()
    expect(end.lastHand!.record!.shown).toEqual({ p1: ['As', 'Ad'], p2: ['Kh', 'Kd'], p0: ['Qh', 'Qd'] })
    // Флоп лежал ещё до паузы — докрутка только тёрна и ривера: 6 с и две улицы
    expect(end.nextHandAt).toBe(PICK_MS + 6000 + 2000)
  })

  it('«прогнать» спрашивают после сброса; прогоны — от карт, оставшихся после него', () => {
    const s = play(newTable(ids, phones(CRAZY, { maxRuns: 2 })), [go, ...ALLIN], rt)
    expect(s.runVote ?? null).toBeNull()
    const vote = play(s, DROPS, rt)
    expect(vote.cardPick ?? null).toBeNull()
    expect(vote.runVote).toMatchObject({ max: 2, players: ['p0', 'p1', 'p2'] })
    expect(vote.hand!.cards!.board).toEqual(['8s', '9h', 'Jc'])
    const end = play(vote, ids.map((from): Step => ({ from, msg: { type: 'runChoice', times: 2 } })), rt)
    const runs = end.lastHand!.record!.runs!
    expect(runs).toHaveLength(2)
    expect(runs[0].board).toEqual(BOARD)
    expect(runs[1].board.slice(0, 3)).toEqual(['8s', '9h', 'Jc'])
    expect(new Set(runs.flatMap((r) => r.board.slice(3))).size).toBe(4)
    expect(end.lastHand!.record!.discards).toHaveLength(3)
  })

  it('борды игры: до сброса лежат флопы всех бордов, сброс — один на все', () => {
    const two: OwnGame = { ...CRAZY, boards: 2 }
    const s = play(newTable(ids, phones(two, { maxRuns: 2 })), [start('p0', deckFor(ownGameDef(two))), ...ALLIN], rt)
    expect(s.hand!.cards!.boards!.map((b) => b.length)).toEqual([3, 3])
    const end = play(s, DROPS, rt)
    expect(end.runVote ?? null).toBeNull()
    expect(end.lastHand!.record!.runs!.map((r) => r.board.length)).toEqual([5, 5])
    expect(end.lastHand!.record!.discards).toHaveLength(3)
  })

  it('бомб-пот: сброс после первого круга — и с торгами на флопе, и когда взнос — ва-банк', () => {
    const settings = phones(PINEAPPLE, { bombPot: { bb: 2, every: 1, boards: 1 } })
    const s = play(newTable(ids, settings), [go], rt)
    expect(s.hand).toMatchObject({ bomb: 20, stage: 'preflop' })
    expect(s.cardPick).toMatchObject({ kind: 'discard', players: ['p1', 'p2', 'p0'] })
    expect(play(s, DROPS, rt).hand).toMatchObject({ stage: 'flop', toAct: 1 })
    const all = play(newTable(ids, settings, { p0: 20, p1: 20, p2: 20 }), [go], rt)
    expect(all.hand?.stage).toBe('showdown')
    expect(all.cardPick?.kind).toBe('discard')
    expect(play(all, DROPS, rt).lastHand!.payouts).toEqual({ p1: 60 })
  })

  it('открытие своих (reveal) при ва-банке — как раньше, без паузы', () => {
    const { discard: _, ...rest } = PINEAPPLE
    const s = play(newTable(ids, phones({ ...rest, reveal: { after: 2, count: 1 } })), [go, ...ALLIN], rt)
    expect(s.hand).toBeNull()
    expect(s.lastHand!.record!.reveals!.map((r) => r.cards)).toEqual([[0], [0], [0]])
  })
})

// Утечка: в JSON телефона нет ни одной чужой сброшенной (и просто закрытой) карты, своя сброшенная — есть
describe('чужие сброшенные карты не уходят никому', () => {
  const VIEWERS = ['p0', 'p1', 'p2', 'watcher', null]
  const GONE: Record<string, Card> = { p1: '2c', p2: '3c', p0: '4c' }
  const sees = (json: string, card: Card) => json.includes(`"${card}"`)
  const none = (view: (id: string | null) => unknown) => {
    for (const me of VIEWERS) {
      const json = JSON.stringify(view(me))
      for (const [id, card] of Object.entries(GONE)) expect([me, card, sees(json, card)]).toEqual([me, card, id === me])
    }
  }
  const counts = [1, 1, 1]
  const table = (game: OwnGame, extra: Partial<Settings> = {}) => newTable(ids, phones(game, extra))

  it('во время паузы и после неё', () => {
    const wait = play(table(PINEAPPLE), [go, ...PREFLOP, drop('p1', [0])], false)
    none((me) => viewFor(wait, me))
    expect(viewFor(wait, 'p2').cardPick!.answers).toEqual({})
    const flop = play(wait, [drop('p2', [2]), drop('p0', [2])], false)
    none((me) => viewFor(flop, me))
    // Сколько — видят все
    for (const me of VIEWERS) expect(viewFor(flop, me).hand!.cards!.discards!.map((d) => d.count)).toEqual(counts)
  })

  it('после вскрытия, где показали все: прошлая раздача и история', () => {
    // publicHud — вид стола отдаётся как есть, если скрывать нечего
    const before = play(table(CRAZY, { publicHud: true }), [go, ...ALLIN, ...DROPS.slice(0, 2)], false)
    const after = play(before, DROPS.slice(2), false)
    expect(after.lastHand!.record!.hidden).toEqual({})
    none((me) => viewFor(after, me))
    const hand = finishedHand(before, after) as HistoryHand
    none((me) => handFor(hand, me))
    for (const me of VIEWERS) expect(handFor(hand, me).record!.discards!.map((d) => d.count)).toEqual(counts)
  })

  it('взял без вскрытия и показал руку: сброшенное не открывается', () => {
    const before = play(table(PINEAPPLE, { publicHud: true }), [go, ...PREFLOP, ...DROPS, fold('p1'), fold('p2')], false)
    none((me) => viewFor(before, me))
    const after = play(before, [...ids].map((from): Step => ({ from, msg: { type: 'show', cards: [0, 1] } })), false)
    expect(after.lastHand!.record!.hidden).toEqual({})
    none((me) => viewFor(after, me))
    none((me) => handFor(finishedHand(before, after) as HistoryHand, me))
  })
})
