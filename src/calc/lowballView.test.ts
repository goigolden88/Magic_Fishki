// Лоуболл своей игры на экране (#390): подпись своей руки, вскрытие, итог, история, выгрузка; шансов ва-банка,
// кулера и особых рук нет
import { describe, expect, it } from 'vitest'
import { bestHand, HOLDEM, type Card, type Lowball } from '../poker/cards'
import { finishedHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import type { Settings, TableState } from '../poker/table'
import { allin, call, check, newTable, play, stackedDeck, start, type Step } from '../poker/testing'
import { allInOdds } from './allInOdds'
import { coolerOf } from './cooler'
import type { SavedHand } from './evenings'
import { handText } from './handText'
import { historyHandView, lastHandLine, lastHandRecord, shortHand, tableView } from './pokerView'
import { riverSpecial } from './specialHand'

const LOW27: OwnGame = { id: 'own-27', name: 'Холдем 2-7', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', lowball: '2-7' }
const LOWA5: OwnGame = { ...LOW27, id: 'own-a5', name: 'Холдем A-5', lowball: 'A-5' }

const cards = (text: string): Card[] => text.split(' ')
const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, ...extra })

// Хедз-ап: кнопка p0, сдают с p1; ва-банк префлоп и колл
function headsUp(game: OwnGame, p1: string, p0: string, board: string) {
  const before = play(newTable(['p0', 'p1'], own(game)), [start('p0', stackedDeck([cards(p1), cards(p0)], cards(board)))], false)
  return { before, after: play(before, [allin('p0'), call('p1')], false) }
}

const savedOf = ({ before, after }: { before: TableState; after: TableState }): SavedHand => {
  const hand = finishedHand(before, after)!
  return { evening: 'e', code: null, startedAt: 0, number: hand.number, hand }
}

// У P1 — 8-6-4-3-2, у P0 — короли
const GAME = () => headsUp(LOW27, '3c 6d', 'Kh Ks', '2d 8h 4s Jc Qd')

describe('лоуболл: руки на экране', () => {
  it('подпись своей руки за столом: «Лоу …», а с парой — «Пара, …»', () => {
    const flop = play(GAME().before, [call('p0'), check('p1')], false)
    expect(tableView(flop, 'p1', 0).myHand).toBe('Лоу 8-6-4-3-2')
    expect(tableView(flop, 'p0', 0).myHand).toBe('Пара, короли')
    const wheel = play(headsUp(LOWA5, 'Ac 3c', 'Ah As', '2d 5h 4s Jc Qd').before, [call('p0'), check('p1')], false)
    expect(tableView(wheel, 'p1', 0).myHand).toBe('Лоу 5-4-3-2-A')
    expect(tableView(wheel, 'p0', 0).myHand).toBe('Пара, тузы')
  })

  it('до сброса — лучшая по шкале из тех, что останутся', () => {
    const game: OwnGame = { ...LOW27, hole: 3, discard: { after: 2, count: 1 } }
    // Лишний король уйдёт: 8-6-4-3-2, а не «Лоу K-…»
    const s = play(newTable(['p0', 'p1'], own(game)), [start('p0', stackedDeck([cards('Kc 3c 6d'), cards('Qh Qs 9h')], cards('2d 8h 4s Jc Qd'))), call('p0'), check('p1')], false)
    expect(tableView(s, 'p1', 0).myHand).toBe('Лоу 8-6-4-3-2')
    const drop: Step = { from: 'p1', msg: { type: 'pickCards', cards: [1] } }
    const paused = play(s, [check('p1'), check('p0'), drop], false)
    expect(tableView(paused, 'p1', 0).myHand).toBe('Лоу K-8-6-4-2')
  })

  it('коротко, по бордам: «лоу 8-6»; остальные руки — как у старшей', () => {
    const name = (low: Lowball, hole: string, board: string) => shortHand(bestHand({ ...HOLDEM, lowball: low }, cards(hole), cards(board)), true)
    expect(name('2-7', '8c 6d', '4h 3s 2c')).toBe('лоу 8-6')
    expect(name('2-7', 'Ac 5d', '4h 3s 2c')).toBe('лоу A-5')
    expect(name('A-5', 'Ac Td', '4h 3s 2c')).toBe('лоу 10-4')
    expect(name('A-5', 'Ac Ad', '4h 3s 2c')).toBe('пара A')
    expect(name('2-7', '7c 7d', '7h 3s 2c')).toBe('тройка 7')
    expect(name('2-7', '6c 5d', '4h 3s 2c')).toBe('стрит')
    expect(name('2-7', 'Ah Kh', 'Qh Jh Th')).toBe('роял-флеш')
    // Флоп на каждый борд: 2d 8h 4s и 3h 3s 9d
    const s = play(newTable(['p0', 'p1'], own({ ...LOW27, boards: 2 })), [start('p0', stackedDeck([cards('3c 6d'), cards('Kh Ks')], cards('2d 8h 4s 3h 3s 9d'))), call('p0'), check('p1')], false)
    expect(tableView(s, 'p1', 0).myHand).toBe('Б1: лоу 8-6 · Б2: тройка 3')
  })

  it('вскрытие и итог: названия у мест, строка «Прошлая …», подсветка — пятёрка победителя', () => {
    const { after } = GAME()
    const v = tableView(after, 'p0', 0)
    expect(v.seats.map((x) => x.handName)).toEqual(['Лоу Q-J-8-4-2', 'Лоу 8-6-4-3-2'])
    expect(v.seats.map((x) => x.best)).toEqual([null, ['8h', '6d', '4s', '3c', '2d']])
    expect(v.boardWin).toEqual(['2d', '8h', '4s'])
    expect(lastHandLine(after)).toMatch(/^Прошлая 1 · P1 \+2.000 · Лоу 8-6-4-3-2$/)
    const last = lastHandRecord(after)!
    expect(last.players.map((p) => p.hand)).toEqual(['Лоу Q-J-8-4-2', 'Лоу 8-6-4-3-2'])
    expect(last.split).toBeUndefined()
  })

  it('история и выгрузка — то же название в скобках, имя игры — своё', () => {
    const saved = savedOf(GAME())
    const h = historyHandView(saved)
    expect(h.players.map((p) => p.hand)).toEqual(['Лоу Q-J-8-4-2', 'Лоу 8-6-4-3-2'])
    expect(h.players[1].best).toEqual(['8h', '6d', '4s', '3c', '2d'])
    const text = handText(saved)
    expect(text).toContain('P1: shows [3c 6d] (Лоу 8-6-4-3-2)')
    expect(text).toContain('and won (2000) with Лоу 8-6-4-3-2')
    expect(text.split('\n')[0]).toContain('Холдем 2-7 No Limit')
  })
})

describe('лоуболл: чего нет', () => {
  it('шансов ва-банка: у той же игры со старшей рукой они есть', () => {
    const { after } = GAME()
    expect(allInOdds(after.lastHand!.record!)).toBeNull()
    expect(lastHandRecord(after)!.odds).toBeNull()
    expect(historyHandView(savedOf(GAME())).odds).toBeNull()
    const { lowball: _l, ...high } = LOW27
    expect(lastHandRecord(headsUp(high, '3c 6d', 'Kh Ks', '2d 8h 4s Jc Qd').after)!.odds).toMatch(/^Шансы на ва-банке/)
  })

  it('кулера и особой руки: роял-флеш против фулл-хауса на весь стек — без праздника', () => {
    for (const game of [LOW27, LOWA5]) {
      const { after } = headsUp(game, 'Ah Kh', 'Qs Qd', 'Qh Jh Th Jd Ts')
      expect(coolerOf(after.lastHand!)).toBeNull()
      expect(riverSpecial(after.lastHand, 'p1')).toBeNull()
      expect(tableView(after, 'p1', 0)).toMatchObject({ cooler: null, special: null })
    }
  })
})
