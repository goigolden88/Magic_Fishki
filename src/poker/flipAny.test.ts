// Открыть по желанию (#341, Р-127): своя игра с flipAny — в свой ход до действия «Показать» открывает всем свои
// закрытые; ход остаётся, срок хода прежний; в чужой ход, в паузу выбора, сбросившему и в игре без поля — отказ
import { describe, expect, it } from 'vitest'
import { PICK_WAIT } from './cardPick'
import { deckFor } from './game'
import { ownGameDef, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION, type ClientBody } from './protocol'
import { FLIP_NOT_TURN, handle, viewFor, type Settings, type TableState } from './table'
import { call, check, fold, MODES, newTable, play, start, type Step } from './testing'

const OWN: OwnGame = {
  id: 'own-f',
  name: 'Холдем с открытием',
  hole: 2,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [3, 1, 1],
  limit: 'nolimit',
  flipAny: true,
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
const flip = (from: string, cards: number[], now = 0): Step => ({ from, msg: { type: 'show', cards }, now })
const send = (s: TableState, from: string, body: ClientBody, now = 0) => handle(s, from, { ...body, v: PROTOCOL_VERSION }, now, DECK)
const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)

describe.each(MODES)('открыть по желанию — %s', (_, rt) => {
  it('в свой ход до действия: карта открыта всем, ход остаётся за мной, в журнал ходов не пишется', () => {
    const before = play(newTable(ids, phones()), [go()], rt)
    const s = play(before, [flip('p0', [1])], rt)
    const cards = s.hand!.cards!
    expect(toAct(s)).toBe('p0')
    expect(cards.open.p0).toEqual([1])
    expect(s.hand!.log).toEqual(before.hand!.log)
    expect(cards.reveals).toEqual([{ street: 'preflop', playerId: 'p0', cards: [1], at: s.hand!.log.length }])
    // Другим видна открытая, закрытая — рубашкой
    expect(viewFor(s, 'p1').hand!.cards!.hole.p0).toEqual([null, cards.hole.p0[1]])
    // Затем — обычный ход
    const next = play(s, [call('p0')], rt)
    expect(toAct(next)).toBe('p1')
  })

  it('необратимо: открытую — повторно нельзя; остальные — можно, и несколько сразу', () => {
    const s = play(newTable(ids, phones()), [go(), flip('p0', [1])], rt)
    expect(send(s, 'p0', { type: 'show', cards: [1] })).toEqual({ ok: false, error: 'Открыть можно только свои закрытые карты' })
    const both = play(newTable(ids, phones()), [go(), flip('p0', [0, 1])], rt)
    expect(both.hand!.cards!.open.p0).toEqual([0, 1])
    expect(send(s, 'p0', { type: 'show', cards: [] })).toEqual({ ok: false, error: 'Выберите, какие карты открыть' })
    expect(send(s, 'p0', { type: 'show', cards: [0, 0] })).toEqual({ ok: false, error: 'Выберите, какие карты открыть' })
    expect(send(s, 'p0', { type: 'show', cards: [5] })).toEqual({ ok: false, error: 'Открыть можно только свои закрытые карты' })
  })

  it('в чужой ход — отказ; сбросивший — отказ', () => {
    const s = play(newTable(ids, phones()), [go()], rt)
    expect(send(s, 'p1', { type: 'show', cards: [0] })).toEqual({ ok: false, error: FLIP_NOT_TURN })
    const folded = play(s, [fold('p0')], rt)
    expect(send(folded, 'p0', { type: 'show', cards: [0] })).toEqual({ ok: false, error: FLIP_NOT_TURN })
  })

  it('в игре без поля — прежний отказ во время раздачи', () => {
    const { flipAny: _, ...plain } = OWN
    const s = play(newTable(ids, phones({}, plain)), [go()], rt)
    expect(send(s, 'p0', { type: 'show', cards: [0] })).toEqual({ ok: false, error: 'Показать карты можно, когда раздача кончится, — до новой' })
  })

  it('срок хода после открытия — прежний, запас не тратится', () => {
    const s = play(newTable(ids, phones({ turnSeconds: 30, timeBank: 15 })), [go(1000)], rt)
    const turn = s.turn
    const banks = { ...s.timeBank }
    const after = play(s, [flip('p0', [0], 9000)], rt)
    expect(after.turn).toEqual(turn)
    expect(after.timeBank).toEqual(banks)
  })

  it('в паузу выбора карт (обязательное открытие) — отказ: хода нет', () => {
    const game: OwnGame = { ...OWN, id: 'own-g', reveal: { after: 1, count: 1 } }
    const s = play(newTable(ids, phones({}, game)), [{ ...start('p0', deckFor(ownGameDef(game))) }, call('p0'), call('p1'), check('p2')], rt)
    expect(s.cardPick).toBeTruthy()
    expect(send(s, 'p1', { type: 'show', cards: [0] })).toEqual({ ok: false, error: PICK_WAIT })
  })

  it('открытие на флопе — в круге, где открыл, с местом среди ходов; в записи раздачи', () => {
    const s = play(newTable(ids, phones()), [go(), call('p0'), call('p1'), check('p2'), flip('p1', [0])], rt)
    expect(s.hand!.stage).toBe('flop')
    const at = s.hand!.log.length
    expect(s.hand!.cards!.reveals).toEqual([{ street: 'flop', playerId: 'p1', cards: [0], at }])
    const end = play(s, [check('p1'), fold('p2'), fold('p0')], rt)
    expect(end.lastHand!.record!.reveals).toEqual([{ street: 'flop', playerId: 'p1', cards: [0], at }])
  })

  it('HUD раздачи с открытием — как без него', () => {
    const moves = [call('p0'), call('p1'), check('p2'), check('p1'), check('p2'), check('p0')]
    const plain = play(newTable(ids, phones()), [go(), ...moves], rt)
    const flipped = play(newTable(ids, phones()), [go(), flip('p0', [0]), ...moves.slice(0, 3), flip('p1', [1]), ...moves.slice(3)], rt)
    expect(flipped.hand?.log).toEqual(plain.hand?.log)
    const end = (s: TableState) => play(s, [check('p1'), check('p2'), check('p0'), check('p1'), check('p2'), check('p0')], rt)
    expect(end(flipped).hud).toEqual(end(plain).hud)
  })
})
