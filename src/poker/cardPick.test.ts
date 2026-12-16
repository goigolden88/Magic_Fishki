// Шаг «игрок выбирает свои карты» (#340, Р-127): своя игра с открытием после круга K — пауза между кругами торгов,
// выбор своих закрытых за PICK_MS, не ответил — первые по порядку; затем сдаётся следующий круг
import { describe, expect, it } from 'vitest'
import { cardsText, PICK_MS, PICK_WAIT } from './cardPick'
import { deckFor } from './game'
import { ownGameDef, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION, type ClientBody } from './protocol'
import { handle, nextDeadline, onTime, viewFor, type BombPot, type Settings, type TableState } from './table'
import { DEFAULT_TOURNAMENT } from './tournament'
import { allin, call, check, fold, MODES, newTable, play, raise, start, type Step } from './testing'

const OWN: OwnGame = {
  id: 'own-r',
  name: 'Холдем с открытием',
  hole: 2,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [3, 1, 1],
  limit: 'nolimit',
  reveal: { after: 1, count: 1 },
}
const DECK = deckFor(ownGameDef(OWN))
const ids = ['p0', 'p1', 'p2']
const phones = (extra: Partial<Settings> = {}, game: OwnGame = OWN): Partial<Settings> => ({
  cards: 'phones',
  games: [game],
  game: game.id,
  ...extra,
})
const go = (now = 0): Step => ({ ...start('p0', DECK), now })
const pickStep = (from: string, cards: number[], now = 0): Step => ({ from, msg: { type: 'pickCards', cards }, now })
const send = (s: TableState, from: string, body: ClientBody, now = 0) => handle(s, from, { ...body, v: PROTOCOL_VERSION }, now, DECK)
const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)
// Префлоп втроём: кнопка p0 (UTG) и SB p1 уравнивают, BB p2 — чек: торги первого круга закрыты
const PREFLOP = [call('p0'), call('p1'), check('p2')]

describe.each(MODES)('шаг выбора карт — %s', (_, rt) => {
  it('пауза после круга K: торги закрыты, следующий круг не сдан, ход ничей; выбирают по кругу от первого после баттона', () => {
    const s = play(newTable(ids, phones({ turnSeconds: 30 })), [go(), ...PREFLOP.map((x) => ({ ...x, now: 1000 }))], rt)
    const hand = s.hand!
    expect(hand.stage).toBe('preflop')
    expect(hand.toAct).toBe(-1)
    expect(hand.cards?.board).toEqual([])
    expect(hand.cards?.dealt).toBe(1)
    expect(s.cardPick).toEqual({ hand: 1, kind: 'reveal', count: 1, deadline: 1000 + PICK_MS, players: ['p1', 'p2', 'p0'], answers: {} })
    // Таймер хода не идёт; срок паузы — в будильнике
    expect(s.turn).toBeNull()
    expect(nextDeadline(s)).toBe(1000 + PICK_MS)
  })

  it('выбор — один раз: повторный ответ — отказ; чужие и не свои карты — отказ', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP, pickStep('p1', [1])], rt)
    expect(s.cardPick?.answers).toEqual({ p1: [1] })
    expect(send(s, 'p1', { type: 'pickCards', cards: [0] })).toEqual({ ok: false, error: 'Вы уже ответили' })
    expect(send(s, 'p2', { type: 'pickCards', cards: [0, 1] })).toEqual({ ok: false, error: `Выберите ${cardsText(1)}` })
    expect(send(s, 'p2', { type: 'pickCards', cards: [2] })).toEqual({ ok: false, error: 'Выбрать можно только свои закрытые карты' })
    expect(send(s, 'p2', { type: 'pickCards', cards: [] })).toEqual({ ok: false, error: 'Выберите 1 карту' })
    // Пока ждём остальных — круг не сдан
    expect(s.hand?.cards?.board).toEqual([])
  })

  it('ответили все — сразу дальше: открыты выбранные, а не первые; сдан следующий круг, ход — первому после баттона', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP, pickStep('p1', [1]), pickStep('p2', [0]), pickStep('p0', [1])], rt)
    expect(s.cardPick ?? null).toBeNull()
    const cards = s.hand!.cards!
    expect(s.hand?.stage).toBe('flop')
    expect(cards.board).toHaveLength(3)
    expect(cards.open).toEqual({ p0: [1], p1: [1], p2: [0] })
    expect(cards.reveals).toEqual([
      { street: 'preflop', playerId: 'p1', cards: [1] },
      { street: 'preflop', playerId: 'p2', cards: [0] },
      { street: 'preflop', playerId: 'p0', cards: [1] },
    ])
    // Журнал ходов не тронут: открытия — своим списком
    expect(s.hand?.log.map((e) => e.type)).not.toContain('flip')
    expect(toAct(s)).toBe('p1')
    // Открытые видны всем, закрытые — нет
    const seen = viewFor(s, 'p2').hand!.cards!.hole
    expect(seen.p1).toEqual([null, cards.hole.p1[1]])
    expect(seen.p0).toEqual([null, cards.hole.p0[1]])
  })

  it('не ответил до срока — открываются первые закрытые по порядку', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP, pickStep('p1', [1], 3000)], rt)
    expect(onTime(s, PICK_MS - 1)).toBeNull()
    const next = onTime(s, PICK_MS)!
    expect(next.cardPick).toBeNull()
    expect(next.hand?.stage).toBe('flop')
    expect(next.hand?.cards?.open).toEqual({ p0: [0], p1: [1], p2: [0] })
  })

  it('ответ после срока — отказ, стол не меняется', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP], rt)
    expect(send(s, 'p1', { type: 'pickCards', cards: [0] }, PICK_MS)).toEqual({ ok: false, error: 'Время выбора вышло' })
  })

  it('выбирает только выбирающий: сбросивший не выбирает, сторонний — отказ', () => {
    const s = play(newTable(['p0', 'p1', 'p2', 'p3'], phones()), [go(), call('p3'), fold('p0'), call('p1'), check('p2')], rt)
    expect(s.cardPick?.players).toEqual(['p1', 'p2', 'p3'])
    expect(send(s, 'p0', { type: 'pickCards', cards: [0] })).toEqual({ ok: false, error: 'Карты выбирают те, кто в раздаче' })
    const done = play(s, [pickStep('p1', [0]), pickStep('p2', [0]), pickStep('p3', [1])], rt)
    expect(done.hand?.cards?.open.p0).toEqual([])
    expect(done.hand?.stage).toBe('flop')
  })

  it('в паузу ходов нет: ход и «Пропустить» ведущего — отказ', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP], rt)
    expect(send(s, 'p0', { type: 'skip' })).toEqual({ ok: false, error: PICK_WAIT })
    expect(send(s, 'p1', { type: 'act', action: { type: 'fold' } })).toEqual({ ok: false, error: PICK_WAIT })
    expect(send(s, 'p1', { type: 'act', action: { type: 'check' } })).toEqual({ ok: false, error: PICK_WAIT })
  })

  it('торгов дальше нет (все в олл-ине) — паузы нет: открываются первые по порядку, в записи — список открытий', () => {
    const s = play(newTable(ids, phones()), [go(), allin('p0'), call('p1'), call('p2')], rt)
    expect(s.hand).toBeNull()
    expect(s.cardPick ?? null).toBeNull()
    const record = s.lastHand!.record!
    expect(record.reveals).toEqual(['p1', 'p2', 'p0'].map((playerId) => ({ street: 'preflop', playerId, cards: [0] })))
    expect(record.board).toHaveLength(5)
  })

  it('ставить может только один (остальные в олл-ине) — паузы нет', () => {
    const s = play(newTable(ids, phones(), { p1: 300, p2: 300 }), [go(), raise('p0', 300), call('p1'), call('p2')], rt)
    expect(s.players.find((p) => p.id === 'p0')?.chips).toBeGreaterThan(0)
    expect(s.hand).toBeNull()
    expect(s.cardPick ?? null).toBeNull()
    expect(s.lastHand?.record?.reveals).toHaveLength(3)
  })

  it('остался один — раздача кончается без открытия', () => {
    const s = play(newTable(ids, phones()), [go(), fold('p0'), fold('p1')], rt)
    expect(s.hand).toBeNull()
    expect(s.cardPick ?? null).toBeNull()
    expect(s.lastHand?.record?.reveals).toBeUndefined()
  })

  it('чужой выбор до конца паузы не виден (viewFor): только свой ответ; пауза и срок — в виде телефона', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP, pickStep('p1', [1]), pickStep('p2', [0])], rt)
    expect(viewFor(s, 'p0').cardPick).toMatchObject({ deadline: PICK_MS, players: ['p1', 'p2', 'p0'], answers: {} })
    expect(viewFor(s, 'p1').cardPick?.answers).toEqual({ p1: [1] })
    expect(viewFor(s, null).cardPick?.answers).toEqual({})
    // Стол на сервере — со всеми ответами
    expect(s.cardPick?.answers).toEqual({ p1: [1], p2: [0] })
  })

  it('вне сети — не ждём: за него первые по порядку', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP, { from: 'p0', online: false }, pickStep('p1', [1]), pickStep('p2', [1])], rt)
    expect(s.cardPick ?? null).toBeNull()
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand?.cards?.open.p0).toEqual([0])
  })

  it('турнир: отошедший — не ждём, после паузы его ход — сразу за него', () => {
    const settings = phones({ format: 'tournament', tournament: DEFAULT_TOURNAMENT })
    const away: Step = { from: 'p1', msg: { type: 'sitOut', sittingOut: true } }
    const s = play(newTable(ids, settings), [go(), call('p0'), call('p1'), away, check('p2'), pickStep('p2', [1]), pickStep('p0', [1])], rt)
    expect(s.cardPick ?? null).toBeNull()
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand?.cards?.open.p1).toEqual([0])
    // Первый на флопе — отошедший p1: за него чек, ход — p2
    expect(s.hand?.log.at(-1)).toMatchObject({ street: 'flop', playerId: 'p1', type: 'check' })
    expect(toAct(s)).toBe('p2')
  })

  it('после паузы у первого хода — полный срок; запас не тратится', () => {
    const settings = phones({ turnSeconds: 30, timeBank: 15 })
    const s = play(newTable(ids, settings), [go(), ...PREFLOP.map((x) => ({ ...x, now: 1000 }))], rt)
    const banks = { ...s.timeBank }
    const done = play(s, [pickStep('p1', [0], 4000), pickStep('p2', [0], 5000), pickStep('p0', [0], 7000)], rt)
    expect(done.turn).toEqual({ hand: 1, move: done.hand!.log.length, deadline: 7000 + 30_000 })
    expect(done.timeBank).toEqual(banks)
  })

  it('«Перерыв» срок паузы не останавливает', () => {
    const s = play(newTable(ids, phones()), [go(), ...PREFLOP, { from: 'p0', msg: { type: 'pause', paused: true } }], rt)
    expect(s.paused).toBe(true)
    const next = onTime(s, PICK_MS)!
    expect(next.cardPick).toBeNull()
    expect(next.hand?.stage).toBe('flop')
    // Перерыв: ход без таймера
    expect(next.turn).toBeNull()
  })

  it('список открытий — в записи раздачи; открытые карты — в shown', () => {
    const steps = [go(), ...PREFLOP, pickStep('p1', [1]), pickStep('p2', [0]), pickStep('p0', [1])]
    const s = play(newTable(ids, phones()), steps, rt)
    const hole = s.hand!.cards!.hole
    const end = play(s, [fold('p1'), fold('p2')], rt)
    const record = end.lastHand!.record!
    expect(record.reveals).toEqual([
      { street: 'preflop', playerId: 'p1', cards: [1] },
      { street: 'preflop', playerId: 'p2', cards: [0] },
      { street: 'preflop', playerId: 'p0', cards: [1] },
    ])
    expect(record.shown.p1).toEqual([null, hole.p1[1]])
    expect(record.shown.p2).toEqual([hole.p2[0], null])
  })

  it('открытие после второго круга: пауза — после флопа, до тёрна', () => {
    const game: OwnGame = { ...OWN, id: 'own-t', reveal: { after: 2, count: 2 } }
    const s = play(newTable(ids, phones({}, game)), [{ ...start('p0', deckFor(ownGameDef(game))) }, ...PREFLOP], rt)
    expect(s.cardPick ?? null).toBeNull()
    expect(s.hand?.stage).toBe('flop')
    const flop = play(s, [check('p1'), check('p2'), check('p0')], rt)
    expect(flop.hand?.stage).toBe('flop')
    expect(flop.cardPick).toMatchObject({ count: 2, players: ['p1', 'p2', 'p0'] })
    const turn = play(flop, [pickStep('p1', [1, 0]), pickStep('p2', [0, 1]), pickStep('p0', [0, 1])], rt)
    expect(turn.hand?.stage).toBe('turn')
    expect(turn.hand?.cards?.board).toHaveLength(4)
    expect(turn.hand?.cards?.reveals?.[0]).toEqual({ street: 'flop', playerId: 'p1', cards: [1, 0] })
  })

  it('бомб-пот: первый круг торгов пропущен, пауза выбора — сразу, до флопа', () => {
    const bombPot: BombPot = { bb: 2, every: 0, boards: 1 }
    const s = play(newTable(ids, phones({ bombPot })), [{ from: 'p0', msg: { type: 'bombNext', on: true } }, go()], rt)
    expect(s.hand?.bomb).toBe(20)
    expect(s.hand?.stage).toBe('preflop')
    expect(s.hand?.toAct).toBe(-1)
    expect(s.hand?.cards?.board).toEqual([])
    expect(s.cardPick).toMatchObject({ players: ['p1', 'p2', 'p0'], answers: {} })
    const flop = play(s, [pickStep('p1', [1]), pickStep('p2', [1]), pickStep('p0', [1])], rt)
    expect(flop.hand?.stage).toBe('flop')
    expect(flop.hand?.cards?.board).toHaveLength(3)
    expect(toAct(flop)).toBe('p1')
  })
})

describe('слова', () => {
  it('сколько карт', () => {
    expect([1, 2, 5, 11, 21, 22].map(cardsText)).toEqual(['1 карту', '2 карты', '5 карт', '11 карт', '21 карту', '22 карты'])
  })
})
