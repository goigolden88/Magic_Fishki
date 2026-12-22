// Стад (#395, Р-148) на экране: подписи кругов, своя рука, карты у мест, полёт раздачи. Правила — src/poker/stud.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import type { OwnGame } from '../poker/ownGame'
import { viewFor, type Settings, type TableState } from '../poker/table'
import { allin, call, check, fold, newTable, play, start, type Step } from '../poker/testing'
import { dealPlan, tableSnapshot } from './dealAnimation'
import { liveHandView, tableView } from './pokerView'

const SEVEN: OwnGame = { id: 'own-stud7', name: 'Стад семь', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'nolimit', stud: 7 }
const STUD5: OwnGame = { ...SEVEN, id: 'own-stud5', name: 'Стад пять', hole: 5, board: [0, 0, 0], stud: 5 }

const H0: Card[] = ['Ah', 'Ad', '5s', '6c', '8d', 'Js', '9h']
const H1: Card[] = ['2c', '7d', '9s', 'Jc', 'Kc', '4h', '3s']

// Вдвоём, кнопка p0: сначала первые карты по кругу, дальше — по одной; порядок сдачи — p1, p0
const deck = (): Card[] => {
  const top = H0.flatMap((c, i) => [H1[i], c])
  const all = 'shdc'.split('').flatMap((s) => '23456789TJQKA'.split('').map((r) => `${r}${s}` as Card))
  return [...top, ...all.filter((c) => !top.includes(c))]
}
const OPEN = [call('p0'), check('p1')]
const PASS = [check('p1'), check('p0')]
const passed = (k: number): Step[] => (k === 0 ? [] : [...OPEN, ...Array.from({ length: k - 1 }, () => PASS).flat()])
const deal = (game: OwnGame, steps: Step[], extra: Partial<Settings> = {}): TableState =>
  play(newTable(['p0', 'p1'], { cards: 'phones', maxSeats: 7, games: [game], game: game.id, ...extra }), [start('p0', deck()), ...steps], false)
const view = (s: TableState, me = 'p0') => tableView(viewFor(s, me), me, 0)

describe('стад за столом', () => {
  it('круги — по числу карт на руках: «3-я улица»…«7-я улица» и «2-я улица»…«5-я улица»', () => {
    const labels = (game: OwnGame, n: number) => Array.from({ length: n }, (_, k) => view(deal(game, passed(k))).stageLabel)
    expect(labels(SEVEN, 5)).toEqual(['3-я улица', '4-я улица', '5-я улица', '6-я улица', '7-я улица'])
    expect(labels(STUD5, 4)).toEqual(['2-я улица', '3-я улица', '4-я улица', '5-я улица'])
    // «Ход раздачи» — теми же словами
    expect(liveHandView(viewFor(deal(SEVEN, passed(2)), 'p0'))!.streets.map((x) => x.label)).toEqual(['3-я улица', '4-я улица', '5-я улица'])
  })

  it('подпись своей руки — с пяти карт; до этого её нет', () => {
    const hands = (game: OwnGame, n: number) => Array.from({ length: n }, (_, k) => view(deal(game, passed(k))).myHand)
    expect(hands(SEVEN, 5)).toEqual([null, null, 'Пара, тузы', 'Пара, тузы', 'Пара, тузы'])
    expect(hands(STUD5, 4)).toEqual([null, null, null, 'Пара, тузы'])
  })

  it('у соседа — карты в порядке сдачи: рубашки и открытые; мои — все, какие видны всем — по местам карт', () => {
    const v = view(deal(SEVEN, passed(4)))
    expect(v.seats[1].cards).toEqual([null, null, '9s', 'Jc', 'Kc', '4h', null])
    expect(v.myCards).toEqual(H0)
    expect(v.seats[0].cards).toEqual([null, null, '5s', '6c', '8d', 'Js', null])
    expect([v.board, v.boards, v.runs]).toEqual([[], null, null])
    expect(v.stud).toEqual({ cards: 7, first: 3 })
    expect(view(deal(STUD5, [])).stud).toEqual({ cards: 5, first: 2 })
    const { stud: _s, ...dry } = SEVEN
    expect(view(deal(dry, [])).stud).toBeNull()
  })

  it('спасовал — его открытые уходят со стола и после раздачи не возвращаются; показал закрытую — видны', () => {
    const t = newTable(['p0', 'p1', 'p2'], { cards: 'phones', maxSeats: 7, games: [SEVEN], game: SEVEN.id })
    let s = play(t, [start('p0', deck()), call('p0'), fold('p1'), check('p2')], false)
    expect(view(s).seats.map((x) => x.cards?.length ?? null)).toEqual([4, null, 4])
    s = play(s, [fold('p2')], false)
    expect(s.hand).toBeNull()
    // Взявший без вскрытия — свои открытые, спасовавшие — ничего; в записи открытые остались
    expect(view(s).seats.map((x) => x.cards?.filter((c) => c !== null).length ?? null)).toEqual([2, null, null])
    expect(s.lastHand!.record!.shown.p1.filter((c) => c !== null)).toHaveLength(1)
    s = play(s, [{ from: 'p1', msg: { type: 'show', cards: [0] } }], false)
    expect(view(s).seats[1].cards!.map((c) => c !== null)).toEqual([true, false, true])
  })

  it('вскрытие: семь карт лицом, у взявшего — пятёрка из них', () => {
    const v = view(deal(SEVEN, [allin('p0'), call('p1')]))
    expect(v.seats.map((x) => x.cards)).toEqual([H0, H1])
    expect(v.seats[0].best).toHaveLength(5)
    expect(v.seats[0].best!.every((c) => H0.includes(c))).toBe(true)
    expect(v.seats.map((x) => x.handName)).toEqual(['Пара, тузы', 'Старшая карта, король'])
    expect([v.cooler, v.special, v.runout]).toEqual([null, null, null])
  })
})

describe('стад: полёт раздачи', () => {
  const empty = newTable(['p0', 'p1'], { cards: 'phones', maxSeats: 7, games: [SEVEN], game: SEVEN.id })

  it('летят только первые карты; карты следующих улиц — сразу на месте', () => {
    const before = tableSnapshot(view(empty))
    const first = tableSnapshot(view(deal(SEVEN, [])))
    expect(dealPlan(before, first)!.flights.map((f) => f.key)).toEqual(['seat-1:0', 'seat-0:0', 'seat-1:1', 'seat-0:1', 'seat-1:2', 'seat-0:2'])
    let prev = first
    for (const k of [1, 2, 3, 4]) {
      const next = tableSnapshot(view(deal(SEVEN, passed(k))))
      expect(dealPlan(prev, next)).toBeNull()
      prev = next
    }
    // Стол пришёл уже на пятой улице (связь пропадала) и бомб-пот — тоже только первые
    expect(dealPlan(before, prev)!.flights).toHaveLength(6)
    const bomb = tableSnapshot(view(deal(SEVEN, [], { bombPot: { bb: 2, every: 1, boards: 1 } })))
    expect(dealPlan(before, bomb)!.flights).toHaveLength(6)
  })
})
