// Пятый круг торгов и игра без общих карт (#391, Р-128) на экране: подписи кругов, своя рука, «Ход раздачи», история,
// отбор, выгрузка; HUD. Правила — src/poker/noBoard.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import { HOLDEM_GAME } from '../poker/game'
import { ALL_STREETS } from '../poker/hand'
import type { HistoryHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import { viewFor, type Settings, type TableState } from '../poker/table'
import { allin, call, check, fold, newTable, play, raise, stackedDeck, start, type Step } from '../poker/testing'
import { roomEvening, savedHands, type SavedHand } from './evenings'
import { handText } from './handText'
import { historyRows, NO_PICK, pickHistory, pickOptions } from './historyFilter'
import { historyHandView, lastHandRecord, liveHandView, tableView } from './pokerView'
import { coolerOf } from './cooler'
import { trainerHashOf } from './trainerFromHand'

const FIVE: OwnGame = { id: 'own-five', name: 'Пять кругов', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 0, 1], limit: 'nolimit' }
const DRY: OwnGame = { ...FIVE, id: 'own-dry', name: 'Без стола', hole: 5, board: [0, 0, 0, 0] }

// Хедз-ап: кнопка p0, сдача — сначала p1
const P1: Card[] = ['2c', '7d', '9h', 'Js', 'Kc']
const P0: Card[] = ['Ah', 'Ad', '5s', '6c', '8d']
const BOARD: Card[] = ['7s', '8s', '9d', 'Td', 'Jh']
const dryDeck = () => stackedDeck([P1, P0])
const fiveDeck = () => stackedDeck([['2c', '3d'], ['Ah', 'Ad']], BOARD)
const OPEN = [call('p0'), check('p1')]
const PASS = [check('p1'), check('p0')]
const ALL = [...OPEN, ...PASS, ...PASS, ...PASS, ...PASS]
const FOUR = ['Первый круг', 'Второй круг', 'Третий круг', 'Четвёртый круг']

const deal = (game: OwnGame, steps: Step[], extra: Partial<Settings> = {}, deck = game.board.some((n) => n > 0) ? fiveDeck() : dryDeck()): TableState =>
  play(newTable(['p0', 'p1'], { cards: 'phones', games: [game], game: game.id, ...extra }), [start('p0', deck), ...steps], false)
const view = (s: TableState, me = 'p0') => tableView(viewFor(s, me), me, 0)
const saved = (s: TableState, me = 'p0'): SavedHand => {
  const seen = viewFor(s, me)
  return savedHands(roomEvening('KQ7MZP', seen, me), [seen.lastHand as HistoryHand])[0]
}
const streetOf = (s: TableState) => historyRows([saved(s)])[0].street

describe('пятый круг у игры с общими картами', () => {
  it('за столом — «Пятый круг», без новых карт — с припиской, как у прочих кругов', () => {
    const labels = (game: OwnGame) => [0, 1, 2, 3, 4].map((k) => view(deal(game, k === 0 ? [] : [...OPEN, ...Array.from({ length: k - 1 }, () => PASS).flat()])).stageLabel)
    expect(labels(FIVE)).toEqual(['Префлоп', 'Флоп', 'Тёрн', 'Ривер — торги без карт', 'Пятый круг'])
    expect(labels({ ...FIVE, board: [3, 1, 1, 0] })).toEqual(['Префлоп', 'Флоп', 'Тёрн', 'Ривер', 'Пятый круг — торги без карт'])
  })

  it('«Ход раздачи», прошлая раздача и история — пятый круг со своими ходами, картами и банком', () => {
    const live = liveHandView(viewFor(deal(FIVE, [...OPEN, ...PASS, ...PASS, ...PASS, raise('p1', 40)]), 'p0'))
    expect(live?.streets.at(-1)).toEqual({ label: 'Пятый круг', board: BOARD, pot: 20, moves: ['P1: рейз до 40'] })
    const end = deal(FIVE, ALL)
    expect(lastHandRecord(end)?.rounds.map((r) => r.label)).toEqual(['Префлоп', 'Флоп', 'Тёрн', 'Ривер', 'Пятый круг'])
    const h = historyHandView(saved(end))
    expect(h.streets.map((x) => [x.label, x.board.length, x.moves.length])).toEqual([
      ['Префлоп', 0, 2],
      ['Флоп', 3, 2],
      ['Тёрн', 4, 2],
      ['Ривер — без новых карт', 4, 2],
      ['Пятый круг', 5, 2],
    ])
    // Ва-банк на флопе: у пятого круга — итоговый банк, шансы — по столу флопа
    const shove = historyHandView(saved(deal(FIVE, [...OPEN, allin('p1'), call('p0')])))
    expect(shove.streets.at(-1)).toMatchObject({ label: 'Пятый круг', pot: 2000, moves: [] })
    expect(shove.odds).toMatch(/^Шансы на ва-банке \(флоп\): /)
  })

  it('выгрузка: «*** FIFTH ROUND ***», в итоге — «folded on the Fifth Round»; без новых карт — без пустых скобок', () => {
    const end = deal(FIVE, [...OPEN, ...PASS, ...PASS, ...PASS, raise('p1', 20), fold('p0')])
    const text = handText(saved(end))
    expect(text).toContain('*** RIVER *** [7s 8s 9d Td]\nP1: checks\nP0: checks\n*** FIFTH ROUND *** [7s 8s 9d Td] [Jh]\nP1: bets 20\nP0: folds')
    expect(text).toContain('Seat 1: P0 (button) (small blind) folded on the Fifth Round')
    const last = handText(saved(deal({ ...FIVE, board: [3, 1, 1, 0] }, [...OPEN, allin('p1'), call('p0')])))
    expect(last).toContain('*** FIFTH ROUND *** [7s 8s 9d Td Jh]\n*** SHOW DOWN ***')
    expect(last).not.toContain('[]')
  })

  it('несколько бордов: у пятого круга — строка каждого', () => {
    const deck = stackedDeck([['2c', '3d'], ['Ah', 'Ad']])
    const text = handText(saved(deal({ ...FIVE, boards: 2 }, ALL, {}, deck)))
    expect(text).toMatch(/\*\*\* FIRST FIFTH ROUND \*\*\* \[.+\] \[.+\]\n\*\*\* SECOND FIFTH ROUND \*\*\* \[.+\] \[.+\]/)
  })

  it('отбор «Дошла до улицы»: пятый круг есть, когда до него доходили; старые раздачи — как раньше', () => {
    const fifth = saved(deal(FIVE, ALL))
    const river = { ...saved(deal(FIVE, [...OPEN, ...PASS, ...PASS, raise('p1', 20), fold('p0')])), number: 2 }
    river.hand = { ...river.hand, number: 2 }
    const rows = historyRows([fifth, river])
    expect(rows.map((r) => r.street)).toEqual(['river', 'fifth'])
    expect(pickOptions(rows).fifth).toBe(true)
    expect(pickHistory(rows, { ...NO_PICK, street: 'fifth' }).rows.map((r) => r.number)).toEqual([1])
    expect(pickHistory(rows, { ...NO_PICK, street: 'river' }).rows.map((r) => r.number)).toEqual([2])
    expect(pickOptions(historyRows([river]))).not.toHaveProperty('fifth')
  })
})

describe('игра без общих карт: стол', () => {
  it('круги — по номерам, без приписки; стола нет; своя рука видна сразу', () => {
    for (let k = 0; k < 5; k++) {
      const v = view(deal(DRY, k === 0 ? [] : [...OPEN, ...Array.from({ length: k - 1 }, () => PASS).flat()]))
      expect(v.stageLabel).toBe([...FOUR, 'Пятый круг'][k])
      expect([v.board, v.boards, v.runs]).toEqual([[], null, null])
      expect(v.myHand).toBe('Пара, тузы')
    }
    expect(view(deal(DRY, []), 'p1').myHand).toBe('Старшая карта, король')
    const end = view(deal(DRY, ALL))
    expect(end.seats.map((x) => x.handName)).toEqual(['Пара, тузы', 'Старшая карта, король'])
    expect(end.seats[0].best).toEqual(['Ah', 'Ad', '8d', '6c', '5s'])
    expect([end.board, end.runs, end.runout]).toEqual([[], null, null])
  })

  it('сброс впереди: рука — из тех пяти, что останутся; «После второго круга сбросили»', () => {
    const drop: OwnGame = { ...DRY, hole: 6, discard: { after: 2, count: 1 } }
    const holes: Card[][] = [[...P1, '3h'], ['Ah', 'Ad', '5s', '5c', '8d', '8h']]
    const pick = (from: string, cards: number[]): Step => ({ from, msg: { type: 'pickCards', cards } })
    const s = deal(drop, [...OPEN, ...PASS], { maxSeats: 6 }, stackedDeck(holes))
    expect(view(s).myHand).toBe('Две пары, тузы и восьмёрки')
    const next = play(s, [pick('p1', [5]), pick('p0', [2])], false)
    const streets = liveHandView(viewFor(next, 'p0'))!.streets
    expect(streets.map((x) => x.label)).toEqual(FOUR.slice(0, 3))
    expect(streets[1].moves.at(-1)).toBe('После второго круга сбросили: P1 1 карту, вы — 5♠')
    // Ва-банк на первом круге: пока ждём сброса, раздача дошла до второго круга, а не до последнего
    const wait = deal(drop, [allin('p0'), call('p1')], { maxSeats: 6 }, stackedDeck(holes))
    expect(wait.cardPick).not.toBeNull()
    expect(liveHandView(viewFor(wait, 'p0'))!.streets.map((x) => x.label)).toEqual(FOUR.slice(0, 2))
  })
})

describe('игра без общих карт: история и выгрузка', () => {
  it('до вскрытия: пять кругов со своими ходами, карт у улиц нет, строка борда пуста', () => {
    const one = saved(deal(DRY, ALL))
    const h = historyHandView(one)
    expect(h.streets.map((x) => [x.label, x.board.length, x.moves.length])).toEqual([...FOUR, 'Пятый круг'].map((label) => [label, 0, 2]))
    expect([h.board, h.runs, h.odds]).toEqual([[], undefined, null])
    expect(historyRows([one])[0]).toMatchObject({ board: [], street: 'fifth', showdown: true })
    const text = handText(one)
    expect(text.split('\n')[0]).toContain(': Без стола No Limit (5/10) - ')
    expect(text).toContain('*** HOLE CARDS ***\nDealt to P0 [Ah Ad 5s 6c 8d]\n*** FIRST ROUND ***\nP0: calls 5\nP1: checks\n*** SECOND ROUND ***\nP1: checks')
    expect(text).toContain('*** THIRD ROUND ***')
    expect(text).toContain('*** FOURTH ROUND ***')
    expect(text).toContain('*** FIFTH ROUND ***\nP1: checks\nP0: checks\n*** SHOW DOWN ***')
    expect(text).not.toMatch(/FLOP|TURN|RIVER|Board|\[\]/)
  })

  it('пас на первом круге — остальных кругов нет', () => {
    const s = deal(DRY, [raise('p0', 30), fold('p1')])
    expect(historyHandView(saved(s)).streets.map((x) => x.label)).toEqual(['Первый круг'])
    expect(liveHandView(viewFor(s, 'p0'))?.streets.map((x) => x.label)).toEqual(['Первый круг'])
    expect(streetOf(s)).toBe('preflop')
    const text = handText(saved(s))
    expect(text).toContain('*** FIRST ROUND ***\nP0: raises 20 to 30\nP1: folds\nUncalled bet (20) returned to P0')
    expect(text).not.toContain('SECOND ROUND')
    expect(text).toContain('P1 (big blind) folded on the First Round')
    // Пас на третьем — третий круг есть, четвёртого нет
    const third = deal(DRY, [...OPEN, ...PASS, raise('p1', 20), fold('p0')])
    expect(historyHandView(saved(third)).streets.map((x) => x.label)).toEqual(FOUR.slice(0, 3))
    expect(streetOf(third)).toBe('turn')
    expect(handText(saved(third))).toContain('folded on the Third Round')
  })

  it('ва-банк на первом круге — вскрытие: все круги пройдены, без ходов; шансов нет', () => {
    const s = deal(DRY, [allin('p0'), call('p1')], { maxRuns: 3 })
    const h = historyHandView(saved(s))
    expect(h.streets.map((x) => [x.label, x.moves.length])).toEqual([['Первый круг', 2], ...[...FOUR.slice(1), 'Пятый круг'].map((label) => [label, 0])])
    expect(h.odds).toBeNull()
    expect(streetOf(s)).toBe('fifth')
    expect(handText(saved(s))).toContain('*** FOURTH ROUND ***\n*** FIFTH ROUND ***\n*** SHOW DOWN ***')
    expect(handText(saved(s))).not.toContain('Hand was run')
  })

  it('хай/лоу — названием игры и «Hi/Lo», а не «Hold\'em»; со столом — как было', () => {
    expect(handText(saved(deal({ ...DRY, hiLo: true }, ALL))).split('\n')[0]).toContain(': Без стола Hi/Lo No Limit (5/10) - ')
    expect(handText(saved(deal({ ...FIVE, hiLo: true }, ALL))).split('\n')[0]).toContain(": Hold'em Hi/Lo No Limit (5/10) - ")
  })

  it('бомб-пот: круг взноса — «Взнос», торги — со второго; плашка — без бордов', () => {
    const bombPot = { bb: 2, every: 1, boards: 2 }
    const s = deal(DRY, [], { bombPot })
    expect(view(s)).toMatchObject({ bomb: 'Бомб-пот · все по 2 ББ', boards: null, stageLabel: 'Второй круг' })
    expect(liveHandView(viewFor(s, 'p0'))?.streets.map((x) => x.label)).toEqual(['Взнос', 'Второй круг'])
    const end = play(s, [...PASS, ...PASS, ...PASS, ...PASS], false)
    const h = historyHandView(saved(end))
    expect(h.streets.map((x) => x.label)).toEqual(['Взнос', ...FOUR.slice(1), 'Пятый круг'])
    expect(h.rounds[0].label).toBe('Взнос')
    expect(lastHandRecord(end)?.rounds[0].label).toBe('Взнос')
    const text = handText(saved(end))
    expect(text).toContain('Dealt to P0 [Ah Ad 5s 6c 8d]\n*** SECOND ROUND ***\nP1: checks')
    expect(text).not.toContain('FIRST')
  })

  it('кулера и «В калькулятор» у таких игр нет', () => {
    for (const s of [deal(DRY, [allin('p0'), call('p1')]), deal(FIVE, [allin('p0'), call('p1')])]) {
      expect(coolerOf(s.lastHand!)).toBeNull()
      expect(trainerHashOf(saved(s))).toBeNull()
    }
  })
})

describe('прежнее не изменилось', () => {
  it('старая запись с четырьмя кругами: подписи, отбор и выгрузка', () => {
    const t = newTable(['p0', 'p1'], { cards: 'phones' })
    const s = play(t, [start('p0', fiveDeck()), ...OPEN, ...PASS, ...PASS, ...PASS], false)
    expect(s.lastHand?.record?.game).toEqual(HOLDEM_GAME)
    const one = JSON.parse(JSON.stringify(saved(s))) as SavedHand
    expect(historyHandView(one).streets.map((x) => x.label)).toEqual(['Префлоп', 'Флоп', 'Тёрн', 'Ривер'])
    expect(historyRows([one])[0].street).toBe('river')
    expect(pickOptions(historyRows([one]))).not.toHaveProperty('fifth')
    const text = handText(one)
    expect(text).toContain('*** FLOP *** [7s 8s 9d]\nP1: checks\nP0: checks\n*** TURN *** [7s 8s 9d] [Td]\nP1: checks\nP0: checks\n*** RIVER *** [7s 8s 9d Td] [Jh]')
    expect(text).not.toContain('ROUND')
  })

  it('имена кругов в записях — прежние, пятый — в конце', () => {
    expect(ALL_STREETS).toEqual(['preflop', 'flop', 'turn', 'river', 'fifth'])
  })

  it('HUD: VPIP и конт-бет — по первым двум кругам, ставка на пятом — только в агрессию', () => {
    const quiet = deal(DRY, ALL).hud!
    const late = deal(DRY, [...OPEN, ...PASS, ...PASS, ...PASS, raise('p1', 20), call('p0')]).hud!
    for (const id of ['p0', 'p1']) {
      const { raises: _r, calls: _c, net: _n, ...rest } = late[id]
      expect(quiet[id]).toMatchObject(rest)
    }
    expect([late.p1.raises, late.p1.vpip, late.p1.cbChances, late.p1.cbs]).toEqual([1, 0, 0, 0])
  })
})
