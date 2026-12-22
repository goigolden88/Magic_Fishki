// Бадуги (#394, Р-146) на экране и в выгрузке: подпись своей руки сразу после раздачи, карты набора у взявшего, название
// руки словами и по-английски в выгрузке. Правила — src/poker/badugi.test.ts
import { describe, expect, it } from 'vitest'
import { bestHand, HOLDEM, type Card } from '../poker/cards'
import { finishedHand, handFor, type HistoryHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import { viewFor, type TableState } from '../poker/table'
import { allin, call, check, fold, newTable, play, stackedDeck, start, type Step } from '../poker/testing'
import { coolerOf } from './cooler'
import { roomEvening, savedHands } from './evenings'
import { formatNumber } from './format'
import { historyHandView, lastHandLine, lastHandRecord, shortHand, tableView, wholeHandName } from './pokerView'

const GAME: OwnGame = {
  id: 'own-b',
  name: 'Бадуги',
  hole: 4,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [0],
  limit: 'nolimit',
  lowball: 'badugi',
  draw: 1,
}
// Руки — с первого после кнопки: p1, p2, p3, p0
const HANDS: Card[][] = [
  ['As', '3h', '5d', '7c'],
  ['2s', '4h', '7d', '7h'],
  ['5h', '9h', 'Kh', 'Ac'],
  ['Ks', 'Js', 'Qs', 'Ts'],
]
const ids = ['p0', 'p1', 'p2', 'p3']
const swap = (from: string, cards: number[]): Step => ({ from, msg: { type: 'pickCards', cards, draw: 1 }, deck: stackedDeck([]) })
const none = ['p1', 'p2', 'p3', 'p0'].map((id) => swap(id, []))
const deal = (steps: Step[]): TableState =>
  play(newTable(ids, { cards: 'phones', games: [GAME], game: GAME.id, maxSeats: 8 }), [start('p0', stackedDeck(HANDS)), ...steps], false)
const ALLIN = [allin('p3'), call('p0'), call('p1'), call('p2'), ...none]
const view = (s: TableState, me: string) => tableView(viewFor(s, me), me, 0)

describe('бадуги за столом', () => {
  it('подпись своей руки — сразу после раздачи, у каждого своя; после паса — нет', () => {
    const s = deal([])
    expect(ids.map((id) => view(s, id).myHand)).toEqual(['Одна карта T', 'Бадуги 7-5-3-A', 'Три карты 7-4-2', 'Две карты 5-A'])
    expect(view(deal([fold('p3')]), 'p3').myHand).toBeNull()
  })

  it('после обмена — по новым картам', () => {
    const s = deal([call('p3'), call('p0'), call('p1'), check('p2'), swap('p1', []), swap('p2', [3])])
    expect(view(s, 'p2').myHand).toBe('Три карты 7-4-2') // пришла 2h: вторая двойка, набор прежний
    expect(view(s, 'p2').myCards).toEqual(['2s', '4h', '7d', '2h'])
  })

  it('у взявшего — только карты набора, у остальных — название; карт стола и шансов нет', () => {
    const v = view(deal(ALLIN), 'p0')
    expect(v.seats.map((x) => x.best)).toEqual([null, ['7c', '5d', '3h', 'As'], null, null])
    expect(v.seats.map((x) => x.handName)).toEqual(['Одна карта T', 'Бадуги 7-5-3-A', 'Три карты 7-4-2', 'Две карты 5-A'])
    expect(v.board).toEqual([])
    const s = viewFor(deal(ALLIN), 'p0')
    expect(lastHandLine(s)).toBe(`Прошлая 1 · P1 +${formatNumber(4000)} · Бадуги 7-5-3-A`)
    expect(lastHandRecord(s)?.odds).toBeNull()
    expect(coolerOf(s.lastHand!)).toBeNull()
  })

  it('взял с тремя картами — в ряду их три', () => {
    const s = deal([allin('p3'), call('p0'), fold('p1'), call('p2'), ...none.filter((x) => x.from !== 'p1')])
    expect(view(s, 'p0').seats[2]).toMatchObject({ best: ['7d', '4h', '2s'], handName: 'Три карты 7-4-2' })
  })

  it('название — целиком, как у лоуболла; коротко — без «старшей карты»', () => {
    for (const name of ['Бадуги 7-5-3-A', 'Три карты 7-4-2', 'Две карты 5-A', 'Одна карта K', 'Лоу 8-6-4-3-2']) expect(wholeHandName(name)).toBe(true)
    for (const name of ['Две пары, тузы и короли', 'Тройка, дамы', 'Старшая карта, король']) expect(wholeHandName(name)).toBe(false)
    expect(shortHand(bestHand({ ...HOLDEM, lowball: 'badugi' }, HANDS[1], []), true)).toBe('три карты 7-4-2')
  })
})

describe('выгрузка', () => {
  it('рука — по-английски: Badugi, 3-card, 2-card, 1-card; в записи — по-русски', () => {
    const before = deal(ALLIN.slice(0, -1))
    const after = play(before, ALLIN.slice(-1), false)
    const hand = handFor(finishedHand(before, after) as HistoryHand, 'p1')
    const h = historyHandView(savedHands(roomEvening('ABCDEF', viewFor(after, 'p1'), 'p1'), [hand], new Map([[1, HANDS[0]]]))[0])
    expect(h.text).toContain('Dealt to P1 [As 3h 5d 7c]')
    expect(h.text).toContain('P1: shows [As 3h 5d 7c] (Badugi 7-5-3-A)')
    expect(h.text).toContain('P2: shows [2s 4h 7d 7h] (3-card 7-4-2)')
    expect(h.text).toContain('P3: shows [5h 9h Kh Ac] (2-card 5-A)')
    expect(h.text).toContain('P0: shows [Ks Js Qs Ts] (1-card T)')
    expect(h.text).toContain('and won (4000) with Badugi 7-5-3-A')
    expect(h.text).toContain('and lost with 3-card 7-4-2')
    expect(h.text).not.toMatch(/карт|Бадуги \d/)
    expect(h.players.map((p) => p.hand)).toEqual(['Одна карта T', 'Бадуги 7-5-3-A', 'Три карты 7-4-2', 'Две карты 5-A'])
  })
})
